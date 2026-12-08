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
            'projects' => fetchAdminProjects($mysqli),
            'lookups' => fetchAdminProjectLookups($mysqli),
        ]);
        exit;
    }

    $validation = validateProjectPayload(readAdminJson());
    if (isset($validation['errors'])) {
        sendAuthJson(422, [
            'message' => 'Please correct the project details.',
            'errors' => $validation['errors'],
        ]);
        exit;
    }
    $project = $validation['data'];

    $facultyCheck = $mysqli->prepare(
        'SELECT faculty_id FROM faculty WHERE faculty_id = ? LIMIT 1'
    );
    $facultyCheck->bind_param('i', $project['faculty_id']);
    $facultyCheck->execute();
    $facultyExists = $facultyCheck->get_result()->fetch_assoc();
    $facultyCheck->close();
    if (!$facultyExists) {
        sendAuthJson(422, ['message' => 'The selected faculty member does not exist.']);
        exit;
    }

    $domainCheck = $mysqli->prepare(
        'SELECT domain_id FROM research_domains WHERE domain_id = ? LIMIT 1'
    );
    foreach ($project['domain_ids'] as $domainId) {
        $domainCheck->bind_param('i', $domainId);
        $domainCheck->execute();
        if (!$domainCheck->get_result()->fetch_assoc()) {
            $domainCheck->close();
            sendAuthJson(422, ['message' => 'One or more selected domains do not exist.']);
            exit;
        }
    }
    $domainCheck->close();

    $mysqli->begin_transaction();
    $transactionStarted = true;
    $statement = $mysqli->prepare(
        'INSERT INTO research_projects
            (faculty_id, title, description, team_capacity, is_active)
         VALUES (?, ?, ?, ?, ?)'
    );
    $statement->bind_param(
        'issii',
        $project['faculty_id'],
        $project['title'],
        $project['description'],
        $project['team_capacity'],
        $project['is_active']
    );
    $statement->execute();
    $projectId = (int) $mysqli->insert_id;
    $statement->close();

    $domainInsert = $mysqli->prepare(
        'INSERT INTO project_domains (project_id, domain_id) VALUES (?, ?)'
    );
    foreach ($project['domain_ids'] as $domainId) {
        $domainInsert->bind_param('ii', $projectId, $domainId);
        $domainInsert->execute();
    }
    $domainInsert->close();
    writeAdminAuditLog(
        $mysqli,
        $actor['user_id'],
        'CREATE',
        'research_project',
        $projectId,
        ['label' => $project['title']]
    );
    $mysqli->commit();
    $transactionStarted = false;

    $records = fetchAdminProjects($mysqli, $projectId);
    sendAuthJson(201, ['project' => $records[0]]);
} catch (mysqli_sql_exception $exception) {
    if ($transactionStarted) {
        $mysqli->rollback();
    }

    error_log('EWU ResearchHub project creation failed: ' . $exception->getMessage());
    sendAuthJson(500, ['message' => 'Unable to save project details.']);
} catch (RuntimeException $exception) {
    if ($transactionStarted) {
        $mysqli->rollback();
    }
    error_log('EWU ResearchHub project service failed: ' . $exception->getMessage());
    sendAuthJson(503, ['message' => 'Project management is unavailable.']);
}
