<?php

require __DIR__ . '/../_common.php';

configureAuthCors(['GET', 'PUT', 'DELETE']);

$method = $_SERVER['REQUEST_METHOD'] ?? '';
if (!in_array($method, ['GET', 'PUT', 'DELETE'], true)) {
    header('Allow: GET, PUT, DELETE, OPTIONS');
    sendAuthJson(405, ['message' => 'GET, PUT, or DELETE is required.']);
    exit;
}

$projectId = adminRecordId();
$transactionStarted = false;

try {
    require __DIR__ . '/../../../config/db_connect_mysqli.php';
    $actor = authenticateAdminUser($mysqli);

    $currentRecords = fetchAdminProjects($mysqli, $projectId);
    if ($currentRecords === []) {
        sendAuthJson(404, ['message' => 'Research project was not found.']);
        exit;
    }
    $currentProject = $currentRecords[0];

    if ($method === 'GET') {
        sendAuthJson(200, ['project' => $currentProject]);
        exit;
    }

    if ($method === 'DELETE') {
        if ($currentProject['status'] === 'Active') {
            $mysqli->begin_transaction();
            $transactionStarted = true;
            $statement = $mysqli->prepare(
                'UPDATE research_projects SET is_active = 0 WHERE project_id = ?'
            );
            $statement->bind_param('i', $projectId);
            $statement->execute();
            $statement->close();
            writeAdminAuditLog(
                $mysqli,
                $actor['user_id'],
                'DEACTIVATE',
                'research_project',
                $projectId,
                ['label' => $currentProject['title']]
            );
            $mysqli->commit();
            $transactionStarted = false;
        }

        sendAuthJson(200, ['deactivated' => true, 'project_id' => $projectId]);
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
        'UPDATE research_projects
         SET faculty_id = ?, title = ?, description = ?,
             team_capacity = ?, is_active = ?
         WHERE project_id = ?'
    );
    $statement->bind_param(
        'issiii',
        $project['faculty_id'],
        $project['title'],
        $project['description'],
        $project['team_capacity'],
        $project['is_active'],
        $projectId
    );
    $statement->execute();
    $statement->close();

    $deleteDomains = $mysqli->prepare(
        'DELETE FROM project_domains WHERE project_id = ?'
    );
    $deleteDomains->bind_param('i', $projectId);
    $deleteDomains->execute();
    $deleteDomains->close();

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
        'UPDATE',
        'research_project',
        $projectId,
        ['label' => $project['title']]
    );
    $mysqli->commit();
    $transactionStarted = false;

    $records = fetchAdminProjects($mysqli, $projectId);
    sendAuthJson(200, ['project' => $records[0]]);
} catch (mysqli_sql_exception $exception) {
    if ($transactionStarted) {
        $mysqli->rollback();
    }

    error_log('EWU ResearchHub project update failed: ' . $exception->getMessage());
    sendAuthJson(500, ['message' => 'Unable to process project details.']);
} catch (RuntimeException $exception) {
    if ($transactionStarted) {
        $mysqli->rollback();
    }
    error_log('EWU ResearchHub project service failed: ' . $exception->getMessage());
    sendAuthJson(503, ['message' => 'Project management is unavailable.']);
}
