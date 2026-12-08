<?php

$dbConfig = require __DIR__ . '/db_settings.php';

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

try {
    $mysqli = new mysqli(
        $dbConfig['host'],
        $dbConfig['username'],
        $dbConfig['password'],
        $dbConfig['database'],
        $dbConfig['port']
    );
    $mysqli->set_charset('utf8mb4');
} catch (mysqli_sql_exception $exception) {
    error_log('EWU ResearchHub MySQLi connection failed: ' . $exception->getMessage());
    throw new RuntimeException('Database connection failed. Check local server configuration.');
}
