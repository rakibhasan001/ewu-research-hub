<?php

require __DIR__ . '/../_common.php';

configureAuthCors(['GET', 'PUT', 'DELETE']);

$method = $_SERVER['REQUEST_METHOD'] ?? '';
if (!in_array($method, ['GET', 'PUT', 'DELETE'], true)) {
    header('Allow: GET, PUT, DELETE, OPTIONS');
    sendAuthJson(405, ['message' => 'GET, PUT, or DELETE is required.']);
    exit;
}

$domainId = adminRecordId();
$transactionStarted = false;

try {
    require __DIR__ . '/../../../config/db_connect_mysqli.php';
    $actor = authenticateAdminUser($mysqli);

    if ($method === 'GET') {
        $records = fetchAdminDomains($mysqli, $domainId);
        if ($records === []) {
            sendAuthJson(404, ['message' => 'Research domain was not found.']);
            exit;
        }
        sendAuthJson(200, ['domain' => $records[0]]);
        exit;
    }

    $lookupStatement = $mysqli->prepare(
        'SELECT domain_id FROM research_domains WHERE domain_id = ? LIMIT 1'
    );
    $lookupStatement->bind_param('i', $domainId);
    $lookupStatement->execute();
    $domainRow = $lookupStatement->get_result()->fetch_assoc();
    $lookupStatement->close();

    if (!$domainRow) {
        sendAuthJson(404, ['message' => 'Research domain was not found.']);
        exit;
    }

    if ($method === 'DELETE') {
        $mysqli->begin_transaction();
        $transactionStarted = true;
        $statement = $mysqli->prepare(
            'UPDATE research_domains SET is_active = 0 WHERE domain_id = ?'
        );
        $statement->bind_param('i', $domainId);
        $statement->execute();
        $statement->close();
        writeAdminAuditLog(
            $mysqli,
            $actor['user_id'],
            'DEACTIVATE',
            'research_domain',
            $domainId
        );
        $mysqli->commit();
        $transactionStarted = false;

        sendAuthJson(200, [
            'deactivated' => true,
            'domain_id' => $domainId,
        ]);
        exit;
    }

    $validation = validateDomainPayload(readAdminJson());
    if (isset($validation['errors'])) {
        sendAuthJson(422, [
            'message' => 'Please correct the research-domain details.',
            'errors' => $validation['errors'],
        ]);
        exit;
    }
    $domain = $validation['data'];

    $mysqli->begin_transaction();
    $transactionStarted = true;
    $statement = $mysqli->prepare(
        'UPDATE research_domains
         SET domain_name = ?, description = ?, is_active = ?
         WHERE domain_id = ?'
    );
    $statement->bind_param(
        'ssii',
        $domain['name'],
        $domain['description'],
        $domain['is_active'],
        $domainId
    );
    $statement->execute();
    $statement->close();
    writeAdminAuditLog(
        $mysqli,
        $actor['user_id'],
        'UPDATE',
        'research_domain',
        $domainId,
        ['label' => $domain['name']]
    );
    $mysqli->commit();
    $transactionStarted = false;

    $records = fetchAdminDomains($mysqli, $domainId);
    sendAuthJson(200, ['domain' => $records[0]]);
} catch (mysqli_sql_exception $exception) {
    if ($transactionStarted) {
        $mysqli->rollback();
    }

    if (adminDuplicateError($exception)) {
        sendAuthJson(409, ['message' => 'A research domain with that name already exists.']);
        exit;
    }

    error_log('EWU ResearchHub domain update failed: ' . $exception->getMessage());
    sendAuthJson(500, ['message' => 'Unable to process research-domain details.']);
} catch (RuntimeException $exception) {
    if ($transactionStarted) {
        $mysqli->rollback();
    }
    error_log('EWU ResearchHub domain service failed: ' . $exception->getMessage());
    sendAuthJson(503, ['message' => 'Research-domain management is unavailable.']);
}
