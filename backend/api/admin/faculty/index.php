<?php

require __DIR__ . '/../_common.php';

configureAuthCors(['GET', 'POST']);

$method = $_SERVER['REQUEST_METHOD'] ?? '';
if (!in_array($method, ['GET', 'POST'], true)) {
    header('Allow: GET, POST, OPTIONS');
    sendAuthJson(405, ['message' => 'GET or POST is required.']);
    exit;
}

$transactionStarted = false;

try {
    require __DIR__ . '/../../../config/db_connect_mysqli.php';
    $actor = authenticateAdminUser($mysqli);

    if ($method === 'GET') {
        sendAuthJson(200, [
            'faculties' => fetchAdminFaculty($mysqli),
            'lookups' => fetchAdminFacultyLookups($mysqli),
        ]);
        exit;
    }

    $validation = validateFacultyPayload(readAdminJson(), true);
    if (isset($validation['errors'])) {
        sendAuthJson(422, [
            'message' => 'Please correct the faculty details.',
            'errors' => $validation['errors'],
        ]);
        exit;
    }
    $faculty = $validation['data'];
    $passwordHash = password_hash($faculty['initial_password'], PASSWORD_DEFAULT);
    if (!is_string($passwordHash)) {
        throw new RuntimeException('Unable to hash the initial faculty password.');
    }

    $mysqli->begin_transaction();
    $transactionStarted = true;
    if (!lockActiveFacultyDomain($mysqli, $faculty['domain_id'])) {
        $mysqli->rollback();
        $transactionStarted = false;
        sendAuthJson(422, ['message' => 'Choose an active research domain.']);
        exit;
    }

    $userStatement = $mysqli->prepare(
        'INSERT INTO users (email, password_hash, role, is_active)
         VALUES (?, ?, \'FACULTY\', ?)'
    );
    $userStatement->bind_param(
        'ssi',
        $faculty['email'],
        $passwordHash,
        $faculty['is_active']
    );
    $userStatement->execute();
    $userId = (int) $mysqli->insert_id;
    $userStatement->close();

    $profileStatement = $mysqli->prepare(
        'INSERT INTO faculty
            (user_id, faculty_no, full_name, department, designation)
         VALUES (?, ?, ?, ?, ?)'
    );
    $profileStatement->bind_param(
        'issss',
        $userId,
        $faculty['faculty_id'],
        $faculty['name'],
        $faculty['department'],
        $faculty['designation']
    );
    $profileStatement->execute();
    $facultyId = (int) $mysqli->insert_id;
    $profileStatement->close();

    $domainStatement = $mysqli->prepare(
        'INSERT INTO faculty_domains (faculty_id, domain_id) VALUES (?, ?)'
    );
    $domainStatement->bind_param('ii', $facultyId, $faculty['domain_id']);
    $domainStatement->execute();
    $domainStatement->close();

    writeAdminAuditLog(
        $mysqli,
        $actor['user_id'],
        'CREATE',
        'faculty',
        $facultyId,
        [
            'label' => $faculty['name'],
            'domain_id' => $faculty['domain_id'],
        ]
    );
    $mysqli->commit();
    $transactionStarted = false;

    $records = fetchAdminFaculty($mysqli, $facultyId);
    sendAuthJson(201, ['faculty' => $records[0]]);
} catch (mysqli_sql_exception $exception) {
    if ($transactionStarted) {
        $mysqli->rollback();
    }

    if (adminDuplicateError($exception)) {
        sendAuthJson(409, [
            'message' => 'That email address or faculty ID is already in use.',
        ]);
        exit;
    }

    error_log('EWU ResearchHub faculty management failed: ' . $exception->getMessage());
    sendAuthJson(500, ['message' => 'Unable to save faculty details.']);
} catch (RuntimeException $exception) {
    if ($transactionStarted) {
        $mysqli->rollback();
    }
    error_log('EWU ResearchHub faculty service failed: ' . $exception->getMessage());
    sendAuthJson(503, ['message' => 'Faculty management is unavailable.']);
}
