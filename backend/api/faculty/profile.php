<?php

require __DIR__ . '/../../config/auth_helpers.php';

configureAuthCors(['GET']);
requireAuthMethod('GET');

try {
    startAuthSession();

    $authUser = $_SESSION['auth_user'] ?? null;
    if (
        !is_array($authUser)
        || !isset($authUser['user_id'], $authUser['role'])
    ) {
        sendAuthJson(401, ['message' => 'Authentication is required.']);
        exit;
    }

    if ($authUser['role'] !== 'FACULTY') {
        sendAuthJson(403, ['message' => 'A faculty account is required.']);
        exit;
    }

    require __DIR__ . '/../../config/db_connect.php';
    $statement = $pdo->prepare(
        'SELECT f.faculty_id, f.faculty_no, f.full_name, f.department,
                f.designation, u.email
         FROM faculty f
         INNER JOIN users u ON u.user_id = f.user_id
         WHERE u.user_id = :user_id
           AND u.role = :role
           AND u.is_active = 1
         LIMIT 1'
    );
    $statement->execute([
        'user_id' => $authUser['user_id'],
        'role' => 'FACULTY',
    ]);
    $profile = $statement->fetch();

    if (!$profile) {
        sendAuthJson(404, ['message' => 'Faculty profile was not found.']);
        exit;
    }

    sendAuthJson(200, ['profile' => $profile]);
} catch (PDOException $exception) {
    error_log('EWU ResearchHub faculty profile lookup failed: ' . $exception->getMessage());
    sendAuthJson(500, ['message' => 'Unable to load the faculty profile right now.']);
} catch (RuntimeException $exception) {
    error_log('EWU ResearchHub faculty profile service failed: ' . $exception->getMessage());
    sendAuthJson(503, ['message' => 'Faculty profile service is unavailable.']);
}
