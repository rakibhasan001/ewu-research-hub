<?php

require __DIR__ . '/../../config/auth_helpers.php';

configureAuthCors(['POST']);
requireAuthMethod('POST');

$contentType = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]));
if ($contentType !== 'application/json') {
    sendAuthJson(415, ['message' => 'Content-Type must be application/json.']);
    exit;
}

$requestBody = file_get_contents('php://input');
try {
    $payload = json_decode($requestBody, false, 512, JSON_THROW_ON_ERROR);
} catch (JsonException $exception) {
    sendAuthJson(400, ['message' => 'Request body must contain valid JSON.']);
    exit;
}

if (!$payload instanceof stdClass) {
    sendAuthJson(400, ['message' => 'Request body must be a JSON object.']);
    exit;
}

$email = isset($payload->email) && is_string($payload->email)
    ? trim($payload->email)
    : '';
$password = isset($payload->password) && is_string($payload->password)
    ? $payload->password
    : '';
$rememberMe = isset($payload->remember) && $payload->remember === true;

if (
    $email === ''
    || strlen($email) > 255
    || filter_var($email, FILTER_VALIDATE_EMAIL) === false
    || $password === ''
    || strlen($password) > 4096
) {
    sendAuthJson(422, ['message' => 'Enter a valid email address and password.']);
    exit;
}

try {
    startAuthSession($rememberMe);
    require __DIR__ . '/../../config/db_connect.php';

    $userStatement = $pdo->prepare(
        'SELECT user_id, email, password_hash, role, is_active
         FROM users
         WHERE email = :email
         LIMIT 1'
    );
    $userStatement->execute(['email' => $email]);
    $user = $userStatement->fetch();

    if (
        !$user
        || (int) $user['is_active'] !== 1
        || !password_verify($password, $user['password_hash'])
    ) {
        sendAuthJson(401, ['message' => 'Invalid email or password.']);
        exit;
    }

    $role = strtoupper((string) $user['role']);
    if (!in_array($role, allowedUserRoles(), true)) {
        sendAuthJson(403, ['message' => 'This account role is not permitted.']);
        exit;
    }

    $profile = null;
    if ($role === 'STUDENT') {
        $profileStatement = $pdo->prepare(
            'SELECT student_id, student_no, full_name, department, batch
             FROM students
             WHERE user_id = :user_id
             LIMIT 1'
        );
        $profileStatement->execute(['user_id' => $user['user_id']]);
        $profile = $profileStatement->fetch();
    } elseif ($role === 'FACULTY') {
        $profileStatement = $pdo->prepare(
            'SELECT faculty_id, faculty_no, full_name, department, designation
             FROM faculty
             WHERE user_id = :user_id
             LIMIT 1'
        );
        $profileStatement->execute(['user_id' => $user['user_id']]);
        $profile = $profileStatement->fetch();
    }

    if (in_array($role, ['STUDENT', 'FACULTY'], true) && !$profile) {
        sendAuthJson(403, ['message' => 'The account profile is incomplete.']);
        exit;
    }

    $authUser = [
        'user_id' => (int) $user['user_id'],
        'email' => $user['email'],
        'role' => $role,
        'name' => $profile['full_name'] ?? null,
        'department' => $profile['department'] ?? null,
        'profile' => null,
    ];

    if ($role === 'STUDENT') {
        $authUser['profile'] = [
            'student_id' => (int) $profile['student_id'],
            'student_no' => $profile['student_no'],
            'batch' => $profile['batch'],
        ];
    } elseif ($role === 'FACULTY') {
        $authUser['profile'] = [
            'faculty_id' => (int) $profile['faculty_id'],
            'faculty_no' => $profile['faculty_no'],
            'designation' => $profile['designation'],
        ];
    }

    $_SESSION = [];
    if (!session_regenerate_id(true)) {
        throw new RuntimeException('Unable to renew the authentication session.');
    }

    $_SESSION['auth_user'] = $authUser;
    $_SESSION['remember_me'] = $rememberMe;

    sendAuthJson(200, [
        'authenticated' => true,
        'user' => $authUser,
    ]);
} catch (PDOException $exception) {
    error_log('EWU ResearchHub login query failed: ' . $exception->getMessage());
    sendAuthJson(500, ['message' => 'Unable to process login right now.']);
} catch (RuntimeException $exception) {
    error_log('EWU ResearchHub login service failed: ' . $exception->getMessage());
    sendAuthJson(503, ['message' => 'Authentication service is unavailable.']);
}
