<?php

require __DIR__ . '/../_common.php';

configureAuthCors(['GET', 'PUT', 'DELETE']);

$method = $_SERVER['REQUEST_METHOD'] ?? '';
if (!in_array($method, ['GET', 'PUT', 'DELETE'], true)) {
    header('Allow: GET, PUT, DELETE, OPTIONS');
    sendAuthJson(405, ['message' => 'GET, PUT, or DELETE is required.']);
    exit;
}

$facultyId = adminRecordId();
$transactionStarted = false;

try {
    require __DIR__ . '/../../../config/db_connect_mysqli.php';
    $actor = authenticateAdminUser($mysqli);

    $lookupStatement = $mysqli->prepare(
        'SELECT f.user_id, f.full_name, u.is_active
         FROM faculty f
         JOIN users u ON u.user_id = f.user_id
         WHERE f.faculty_id = ?
         LIMIT 1'
    );
    $lookupStatement->bind_param('i', $facultyId);
    $lookupStatement->execute();
    $facultyRow = $lookupStatement->get_result()->fetch_assoc();
    $lookupStatement->close();

    if (!$facultyRow) {
        sendAuthJson(404, ['message' => 'Faculty member was not found.']);
        exit;
    }

    if ($method === 'GET') {
        $records = fetchAdminFaculty($mysqli, $facultyId);
        sendAuthJson(200, ['faculty' => $records[0]]);
        exit;
    }

    $userId = (int) $facultyRow['user_id'];
    if ($method === 'DELETE') {
        if ((int) $facultyRow['is_active'] === 1) {
            $mysqli->begin_transaction();
            $transactionStarted = true;
            $statement = $mysqli->prepare(
                'UPDATE users SET is_active = 0
                 WHERE user_id = ? AND role = \'FACULTY\''
            );
            $statement->bind_param('i', $userId);
            $statement->execute();
            $statement->close();
            writeAdminAuditLog(
                $mysqli,
                $actor['user_id'],
                'DEACTIVATE',
                'faculty',
                $facultyId,
                ['label' => $facultyRow['full_name']]
            );
            $mysqli->commit();
            $transactionStarted = false;
        }

        sendAuthJson(200, [
            'deactivated' => true,
            'faculty_id' => $facultyId,
        ]);
        exit;
    }

    $validation = validateFacultyPayload(readAdminJson(), false);
    if (isset($validation['errors'])) {
        sendAuthJson(422, [
            'message' => 'Please correct the faculty details.',
            'errors' => $validation['errors'],
        ]);
        exit;
    }
    $faculty = $validation['data'];

    $mysqli->begin_transaction();
    $transactionStarted = true;
    if (!lockActiveFacultyDomain($mysqli, $faculty['domain_id'])) {
        $mysqli->rollback();
        $transactionStarted = false;
        sendAuthJson(422, ['message' => 'Choose an active research domain.']);
        exit;
    }

    $userStatement = $mysqli->prepare(
        'UPDATE users SET email = ?, is_active = ? WHERE user_id = ?'
    );
    $userStatement->bind_param(
        'sii',
        $faculty['email'],
        $faculty['is_active'],
        $userId
    );
    $userStatement->execute();
    $userStatement->close();

    $profileStatement = $mysqli->prepare(
        'UPDATE faculty
         SET faculty_no = ?, full_name = ?, department = ?, designation = ?
         WHERE faculty_id = ?'
    );
    $profileStatement->bind_param(
        'ssssi',
        $faculty['faculty_id'],
        $faculty['name'],
        $faculty['department'],
        $faculty['designation'],
        $facultyId
    );
    $profileStatement->execute();
    $profileStatement->close();

    $deleteDomainStatement = $mysqli->prepare(
        'DELETE FROM faculty_domains WHERE faculty_id = ?'
    );
    $deleteDomainStatement->bind_param('i', $facultyId);
    $deleteDomainStatement->execute();
    $deleteDomainStatement->close();

    $domainStatement = $mysqli->prepare(
        'INSERT INTO faculty_domains (faculty_id, domain_id) VALUES (?, ?)'
    );
    $domainStatement->bind_param('ii', $facultyId, $faculty['domain_id']);
    $domainStatement->execute();
    $domainStatement->close();

    writeAdminAuditLog(
        $mysqli,
        $actor['user_id'],
        'UPDATE',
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
    sendAuthJson(200, ['faculty' => $records[0]]);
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

    error_log('EWU ResearchHub faculty update failed: ' . $exception->getMessage());
    sendAuthJson(500, ['message' => 'Unable to process faculty details.']);
} catch (RuntimeException $exception) {
    if ($transactionStarted) {
        $mysqli->rollback();
    }
    error_log('EWU ResearchHub faculty service failed: ' . $exception->getMessage());
    sendAuthJson(503, ['message' => 'Faculty management is unavailable.']);
}
