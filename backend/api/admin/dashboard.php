<?php

require __DIR__ . '/_common.php';

configureAuthCors(['GET']);
requireAuthMethod('GET');

try {
    require __DIR__ . '/../../config/db_connect_mysqli.php';
    authenticateAdminUser($mysqli);
    sendAuthJson(200, fetchAdminDashboardData($mysqli));
} catch (mysqli_sql_exception $exception) {
    error_log('EWU ResearchHub dashboard query failed: ' . $exception->getMessage());
    sendAuthJson(500, ['message' => 'Unable to load dashboard metrics.']);
} catch (RuntimeException $exception) {
    error_log('EWU ResearchHub dashboard service failed: ' . $exception->getMessage());
    sendAuthJson(503, ['message' => 'Dashboard service is unavailable.']);
}
