<?php

require __DIR__ . '/../../config/auth_helpers.php';

configureAuthCors(['POST']);
requireAuthMethod('POST');

try {
    startAuthSession();
    destroyAuthSession();

    sendAuthJson(200, [
        'authenticated' => false,
        'message' => 'Logged out.',
    ]);
} catch (RuntimeException $exception) {
    error_log('EWU ResearchHub logout service failed: ' . $exception->getMessage());
    sendAuthJson(503, ['message' => 'Authentication service is unavailable.']);
}
