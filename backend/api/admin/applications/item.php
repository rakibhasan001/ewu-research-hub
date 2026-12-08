<?php

require __DIR__ . '/../_common.php';

configureAuthCors(['GET', 'PUT', 'DELETE']);

$method = $_SERVER['REQUEST_METHOD'] ?? '';
if (!in_array($method, ['GET', 'PUT', 'DELETE'], true)) {
    header('Allow: GET, PUT, DELETE, OPTIONS');
    sendAuthJson(405, ['message' => 'GET, PUT, or DELETE is required.']);
    exit;
}

$applicationId = adminRecordId();
$transactionStarted = false;

try {
    require __DIR__ . '/../../../config/db_connect_mysqli.php';
    $actor = authenticateAdminUser($mysqli);

    if ($method === 'GET') {
        $records = fetchAdminApplications($mysqli, $applicationId);
        if ($records === []) {
            sendAuthJson(404, ['message' => 'Application was not found.']);
            exit;
        }
        sendAuthJson(200, ['application' => $records[0]]);
        exit;
    }

    $validation = null;
    if ($method === 'PUT') {
        $validation = validateApplicationPayload(readAdminJson(), false);
        if (isset($validation['errors'])) {
            sendAuthJson(422, [
                'message' => 'Please correct the application details.',
                'errors' => $validation['errors'],
            ]);
            exit;
        }
    }

    $mysqli->begin_transaction();
    $transactionStarted = true;
    $lookupStatement = $mysqli->prepare(
        'SELECT status FROM applications
         WHERE application_id = ? LIMIT 1 FOR UPDATE'
    );
    $lookupStatement->bind_param('i', $applicationId);
    $lookupStatement->execute();
    $applicationRow = $lookupStatement->get_result()->fetch_assoc();
    $lookupStatement->close();

    if (!$applicationRow) {
        $mysqli->rollback();
        $transactionStarted = false;
        sendAuthJson(404, ['message' => 'Application was not found.']);
        exit;
    }

    $currentStatus = $applicationRow['status'];
    if (in_array($currentStatus, ['ACCEPTED', 'REJECTED'], true)) {
        $mysqli->rollback();
        $transactionStarted = false;
        sendAuthJson(403, [
            'message' => 'Only the project-owning faculty member can change a reviewed application.',
        ]);
        exit;
    }

    if ($method === 'DELETE') {
        if ($currentStatus === 'PENDING') {
            $statement = $mysqli->prepare(
                'UPDATE applications SET status = \'WITHDRAWN\'
                 WHERE application_id = ? AND status = \'PENDING\''
            );
            $statement->bind_param('i', $applicationId);
            $statement->execute();
            $statement->close();
            writeAdminAuditLog(
                $mysqli,
                $actor['user_id'],
                'WITHDRAW',
                'application',
                $applicationId
            );
        }

        $mysqli->commit();
        $transactionStarted = false;
        sendAuthJson(200, [
            'withdrawn' => true,
            'application_id' => $applicationId,
        ]);
        exit;
    }

    $application = $validation['data'];
    if ($currentStatus !== 'PENDING') {
        $mysqli->rollback();
        $transactionStarted = false;
        sendAuthJson(409, ['message' => 'Only pending applications can be edited.']);
        exit;
    }

    $newStatus = $application['status'] === 'Withdrawn'
        ? 'WITHDRAWN'
        : 'PENDING';
    $statement = $mysqli->prepare(
        'UPDATE applications
         SET student_message = ?, status = ?
         WHERE application_id = ? AND status = \'PENDING\''
    );
    $statement->bind_param(
        'ssi',
        $application['student_message'],
        $newStatus,
        $applicationId
    );
    $statement->execute();
    $statement->close();
    writeAdminAuditLog(
        $mysqli,
        $actor['user_id'],
        $newStatus === 'WITHDRAWN' ? 'WITHDRAW' : 'UPDATE',
        'application',
        $applicationId
    );
    $mysqli->commit();
    $transactionStarted = false;

    $records = fetchAdminApplications($mysqli, $applicationId);
    sendAuthJson(200, ['application' => $records[0]]);
} catch (mysqli_sql_exception $exception) {
    if ($transactionStarted) {
        $mysqli->rollback();
    }

    error_log('EWU ResearchHub application update failed: ' . $exception->getMessage());
    sendAuthJson(500, ['message' => 'Unable to process application details.']);
} catch (RuntimeException $exception) {
    if ($transactionStarted) {
        $mysqli->rollback();
    }
    error_log('EWU ResearchHub application service failed: ' . $exception->getMessage());
    sendAuthJson(503, ['message' => 'Application management is unavailable.']);
}
