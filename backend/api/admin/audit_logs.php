<?php

require __DIR__ . '/_common.php';

configureAuthCors(['GET']);
requireAuthMethod('GET');

try {
    require __DIR__ . '/../../config/db_connect_mysqli.php';
    authenticateAdminUser($mysqli);
    sendAuthJson(200, ['auditLogs' => fetchAdminAuditLogs($mysqli)]);
} catch (mysqli_sql_exception $exception) {
    error_log('EWU ResearchHub audit-log lookup failed: ' . $exception->getMessage());
    sendAuthJson(500, ['message' => 'Unable to load audit logs.']);
} catch (RuntimeException $exception) {
    error_log('EWU ResearchHub audit-log service failed: ' . $exception->getMessage());
    sendAuthJson(503, ['message' => 'Audit-log service is unavailable.']);
}
