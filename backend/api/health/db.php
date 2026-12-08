<?php

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respondWithJson(array $payload, int $statusCode): void
{
    http_response_code($statusCode);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
}

$remoteAddress = $_SERVER['REMOTE_ADDR'] ?? '';
if (!in_array($remoteAddress, ['127.0.0.1', '::1', '::ffff:127.0.0.1'], true)) {
    respondWithJson([
        'status' => 'error',
        'message' => 'This health check is available only from the local machine.',
    ], 403);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    header('Allow: GET');
    respondWithJson([
        'status' => 'error',
        'message' => 'GET is required.',
    ], 405);
    exit;
}

try {
    require __DIR__ . '/../../config/db_connect.php';
    $pdo->query('SELECT 1')->fetchColumn();

    respondWithJson([
        'status' => 'ok',
        'message' => 'Database connection successful.',
    ], 200);
} catch (RuntimeException $exception) {
    error_log('EWU ResearchHub database health check failed: ' . $exception->getMessage());
    respondWithJson([
        'status' => 'error',
        'message' => 'Database connection unavailable. Check the backend server log.',
    ], 503);
} catch (PDOException $exception) {
    error_log('EWU ResearchHub database health check query failed: ' . $exception->getMessage());
    respondWithJson([
        'status' => 'error',
        'message' => 'Database connection unavailable. Check the backend server log.',
    ], 503);
}
