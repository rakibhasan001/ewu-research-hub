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

$fullName = isset($payload->full_name) && is_string($payload->full_name)
    ? trim($payload->full_name)
    : '';
$email = isset($payload->email) && is_string($payload->email)
    ? strtolower(trim($payload->email))
    : '';
$studentNumber = isset($payload->student_no) && is_string($payload->student_no)
    ? trim($payload->student_no)
    : '';
$department = isset($payload->department) && is_string($payload->department)
    ? trim($payload->department)
    : '';
$password = isset($payload->password) && is_string($payload->password)
    ? $payload->password
    : '';
$passwordConfirmation = isset($payload->password_confirmation)
    && is_string($payload->password_confirmation)
    ? $payload->password_confirmation
    : '';

$fullNameLength = preg_match_all('/./us', $fullName, $fullNameCharacters);
$studentNumberLength = preg_match_all('/./us', $studentNumber, $studentNumberCharacters);
$departmentLength = preg_match_all('/./us', $department, $departmentCharacters);
$passwordLength = preg_match_all('/./us', $password, $passwordCharacters);

if (
    $fullName === ''
    || $fullNameLength === false
    || $fullNameLength > 150
    || $email === ''
    || strlen($email) > 255
    || filter_var($email, FILTER_VALIDATE_EMAIL) === false
    || $studentNumber === ''
    || $studentNumberLength === false
    || $studentNumberLength > 30
    || $department === ''
    || $departmentLength === false
    || $departmentLength > 100
    || $passwordLength === false
    || $passwordLength < 8
    || strlen($password) > 4096
    || !hash_equals($password, $passwordConfirmation)
) {
    sendAuthJson(422, [
        'message' => 'Check the required fields and password confirmation.',
    ]);
    exit;
}

try {
    require __DIR__ . '/../../config/db_connect.php';
    $pdo->beginTransaction();

    $userStatement = $pdo->prepare(
        'INSERT INTO users (email, password_hash, role, is_active)
         VALUES (:email, :password_hash, :role, 1)'
    );
    $userStatement->execute([
        'email' => $email,
        'password_hash' => password_hash($password, PASSWORD_DEFAULT),
        'role' => 'STUDENT',
    ]);

    $userId = $pdo->lastInsertId();
    $studentStatement = $pdo->prepare(
        'INSERT INTO students (user_id, student_no, full_name, department)
         VALUES (:user_id, :student_no, :full_name, :department)'
    );
    $studentStatement->execute([
        'user_id' => $userId,
        'student_no' => $studentNumber,
        'full_name' => $fullName,
        'department' => $department,
    ]);

    $pdo->commit();

    sendAuthJson(201, [
        'registered' => true,
        'message' => 'Student account created. You can now log in.',
    ]);
} catch (PDOException $exception) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    $driverCode = isset($exception->errorInfo[1])
        ? (int) $exception->errorInfo[1]
        : 0;
    if ($exception->getCode() === '23000' && $driverCode === 1062) {
        sendAuthJson(409, [
            'message' => 'That email address or student ID is already registered.',
        ]);
        exit;
    }

    error_log('EWU ResearchHub student registration failed: ' . $exception->getMessage());
    sendAuthJson(500, ['message' => 'Unable to complete registration right now.']);
} catch (RuntimeException $exception) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }

    error_log('EWU ResearchHub registration service failed: ' . $exception->getMessage());
    sendAuthJson(503, ['message' => 'Registration service is unavailable.']);
}
