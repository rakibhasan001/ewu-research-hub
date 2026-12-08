<?php

require __DIR__ . '/../../config/auth_helpers.php';

configureAuthCors(['GET']);
requireAuthMethod('GET');

try {
    startAuthSession();

    $authUser = $_SESSION['auth_user'] ?? null;
    if (!is_array($authUser) || !isset($authUser['user_id'], $authUser['role'])) {
        sendAuthJson(401, [
            'authenticated' => false,
            'user' => null,
        ]);
        exit;
    }

    require __DIR__ . '/../../config/db_connect.php';
    $statement = $pdo->prepare(
        'SELECT role, is_active
         FROM users
         WHERE user_id = :user_id
         LIMIT 1'
    );
    $statement->execute(['user_id' => $authUser['user_id']]);
    $currentUser = $statement->fetch();

    $currentRole = $currentUser
        ? strtoupper((string) $currentUser['role'])
        : '';
    if (
        !$currentUser
        || (int) $currentUser['is_active'] !== 1
        || !in_array($currentRole, allowedUserRoles(), true)
        || $currentRole !== $authUser['role']
    ) {
        destroyAuthSession();
        sendAuthJson(401, [
            'authenticated' => false,
            'user' => null,
        ]);
        exit;
    }

    sendAuthJson(200, [
        'authenticated' => true,
        'user' => $authUser,
    ]);
} catch (PDOException $exception) {
    error_log('EWU ResearchHub session check failed: ' . $exception->getMessage());
    sendAuthJson(503, [
        'authenticated' => false,
        'message' => 'Authentication service is unavailable.',
    ]);
} catch (RuntimeException $exception) {
    error_log('EWU ResearchHub session service failed: ' . $exception->getMessage());
    sendAuthJson(503, [
        'authenticated' => false,
        'message' => 'Authentication service is unavailable.',
    ]);
}
