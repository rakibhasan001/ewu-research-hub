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
            'applications' => fetchAdminApplications($mysqli),
            'lookups' => fetchAdminApplicationLookups($mysqli),
        ]);
        exit;
    }

    $validation = validateApplicationPayload(readAdminJson(), true);
    if (isset($validation['errors'])) {
        sendAuthJson(422, [
            'message' => 'Please correct the application details.',
            'errors' => $validation['errors'],
        ]);
        exit;
    }
    $application = $validation['data'];

    $studentCheck = $mysqli->prepare(
        'SELECT s.student_id
         FROM students s
         JOIN users u ON u.user_id = s.user_id
         WHERE s.student_id = ? AND u.is_active = 1
         LIMIT 1'
    );
    $studentCheck->bind_param('i', $application['student_id']);
    $studentCheck->execute();
    $studentExists = $studentCheck->get_result()->fetch_assoc();
    $studentCheck->close();
    if (!$studentExists) {
        sendAuthJson(422, ['message' => 'Choose an active student.']);
        exit;
    }

    $projectCheck = $mysqli->prepare(
        'SELECT p.project_id
         FROM research_projects p
         JOIN faculty f ON f.faculty_id = p.faculty_id
         JOIN users u ON u.user_id = f.user_id
         WHERE p.project_id = ? AND p.is_active = 1 AND u.is_active = 1
         LIMIT 1'
    );
    $projectCheck->bind_param('i', $application['project_id']);
    $projectCheck->execute();
    $projectExists = $projectCheck->get_result()->fetch_assoc();
    $projectCheck->close();
    if (!$projectExists) {
        sendAuthJson(422, ['message' => 'Choose an active project with an active faculty lead.']);
        exit;
    }

    $mysqli->begin_transaction();
    $transactionStarted = true;
    $statement = $mysqli->prepare(
        'INSERT INTO applications (student_id, project_id, student_message)
         VALUES (?, ?, ?)'
    );
    $statement->bind_param(
        'iis',
        $application['student_id'],
        $application['project_id'],
        $application['student_message']
    );
    $statement->execute();
    $applicationId = (int) $mysqli->insert_id;
    $statement->close();
    writeAdminAuditLog(
        $mysqli,
        $actor['user_id'],
        'CREATE',
        'application',
        $applicationId
    );
    $mysqli->commit();
    $transactionStarted = false;

    $records = fetchAdminApplications($mysqli, $applicationId);
    sendAuthJson(201, ['application' => $records[0]]);
} catch (mysqli_sql_exception $exception) {
    if ($transactionStarted) {
        $mysqli->rollback();
    }

    if (adminDuplicateError($exception)) {
        sendAuthJson(409, ['message' => 'This student has already applied to that project.']);
        exit;
    }

    error_log('EWU ResearchHub application creation failed: ' . $exception->getMessage());
    sendAuthJson(500, ['message' => 'Unable to save application details.']);
} catch (RuntimeException $exception) {
    if ($transactionStarted) {
        $mysqli->rollback();
    }
    error_log('EWU ResearchHub application service failed: ' . $exception->getMessage());
    sendAuthJson(503, ['message' => 'Application management is unavailable.']);
}
