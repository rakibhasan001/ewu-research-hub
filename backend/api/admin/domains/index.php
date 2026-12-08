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
        sendAuthJson(200, ['domains' => fetchAdminDomains($mysqli)]);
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
        'INSERT INTO research_domains
            (domain_name, description, created_by_user_id, is_active)
         VALUES (?, ?, ?, ?)'
    );
    $statement->bind_param(
        'ssii',
        $domain['name'],
        $domain['description'],
        $actor['user_id'],
        $domain['is_active']
    );
    $statement->execute();
    $domainId = (int) $mysqli->insert_id;
    $statement->close();
    writeAdminAuditLog(
        $mysqli,
        $actor['user_id'],
        'CREATE',
        'research_domain',
        $domainId,
        ['label' => $domain['name']]
    );
    $mysqli->commit();
    $transactionStarted = false;

    $records = fetchAdminDomains($mysqli, $domainId);
    sendAuthJson(201, ['domain' => $records[0]]);
} catch (mysqli_sql_exception $exception) {
    if ($transactionStarted) {
        $mysqli->rollback();
    }

    if (adminDuplicateError($exception)) {
        sendAuthJson(409, ['message' => 'A research domain with that name already exists.']);
        exit;
    }

    error_log('EWU ResearchHub domain creation failed: ' . $exception->getMessage());
    sendAuthJson(500, ['message' => 'Unable to save research-domain details.']);
} catch (RuntimeException $exception) {
    if ($transactionStarted) {
        $mysqli->rollback();
    }
    error_log('EWU ResearchHub domain service failed: ' . $exception->getMessage());
    sendAuthJson(503, ['message' => 'Research-domain management is unavailable.']);
}
