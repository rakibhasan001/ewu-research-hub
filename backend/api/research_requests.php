<?php

require __DIR__ . '/../config/auth_helpers.php';

configureAuthCors(['GET', 'POST', 'PATCH', 'DELETE']);

$method = $_SERVER['REQUEST_METHOD'] ?? '';
if (!in_array($method, ['GET', 'POST', 'PATCH', 'DELETE'], true)) {
    header('Allow: GET, POST, PATCH, DELETE, OPTIONS');
    sendAuthJson(405, ['message' => 'This request method is not supported.']);
    exit;
}

function authenticateResearchRequestUser(mysqli $mysqli): array
{
    startAuthSession();
    $sessionUser = $_SESSION['auth_user'] ?? null;
    if (
        !is_array($sessionUser)
        || !isset($sessionUser['user_id'], $sessionUser['role'])
        || !is_numeric($sessionUser['user_id'])
    ) {
        sendAuthJson(401, ['message' => 'Authentication is required.']);
        exit;
    }

    $userId = (int) $sessionUser['user_id'];
    $statement = $mysqli->prepare(
        'SELECT u.role, u.is_active, s.student_id, f.faculty_id
         FROM users u
         LEFT JOIN students s ON s.user_id = u.user_id
         LEFT JOIN faculty f ON f.user_id = u.user_id
         WHERE u.user_id = ?
         LIMIT 1'
    );
    $statement->bind_param('i', $userId);
    $statement->execute();
    $user = $statement->get_result()->fetch_assoc();
    $statement->close();

    $role = $user ? strtoupper((string) $user['role']) : '';
    if (
        !$user
        || (int) $user['is_active'] !== 1
        || !in_array($role, ['STUDENT', 'FACULTY'], true)
        || $role !== strtoupper((string) $sessionUser['role'])
    ) {
        destroyAuthSession();
        sendAuthJson(401, ['message' => 'Your session is no longer valid.']);
        exit;
    }

    $profileId = $role === 'STUDENT'
        ? $user['student_id']
        : $user['faculty_id'];
    if ($profileId === null) {
        sendAuthJson(403, ['message' => 'A matching account profile is required.']);
        exit;
    }

    return [
        'user_id' => $userId,
        'role' => $role,
        'profile_id' => (int) $profileId,
    ];
}

function readResearchRequestPayload(): stdClass
{
    $contentType = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]));
    if ($contentType !== 'application/json') {
        sendAuthJson(415, ['message' => 'Content-Type must be application/json.']);
        exit;
    }

    $body = file_get_contents('php://input', false, null, 0, 8193);
    if ($body === false) {
        sendAuthJson(400, ['message' => 'Unable to read the request body.']);
        exit;
    }
    if (strlen($body) > 8192) {
        sendAuthJson(413, ['message' => 'The request body is too large.']);
        exit;
    }

    try {
        $payload = json_decode($body, false, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException $exception) {
        sendAuthJson(400, ['message' => 'Request body must contain valid JSON.']);
        exit;
    }

    if (!$payload instanceof stdClass) {
        sendAuthJson(400, ['message' => 'Request body must be a JSON object.']);
        exit;
    }

    return $payload;
}

function researchRequestId(stdClass $payload, string $field): ?int
{
    $value = $payload->{$field} ?? null;
    if (!is_int($value) && !is_string($value)) {
        return null;
    }

    $id = filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    return $id === false ? null : $id;
}

function runResearchRequestProcedure(
    mysqli $mysqli,
    string $procedure,
    string $types,
    array $values
): void {
    $statement = $mysqli->prepare($procedure);
    $parameters = [$types];
    foreach ($values as &$value) {
        $parameters[] = &$value;
    }
    unset($value);
    call_user_func_array([$statement, 'bind_param'], $parameters);
    $statement->execute();
    do {
        if ($result = $statement->get_result()) {
            $result->free();
        }
    } while ($statement->more_results() && $statement->next_result());
    $statement->close();
}

function researchRequestList(mysqli $mysqli, array $actor): array
{
    if ($actor['role'] === 'STUDENT') {
        $facultyStatement = $mysqli->prepare(
            'SELECT f.faculty_id, f.full_name AS faculty_name, f.department,
                    d.domain_id, d.domain_name
             FROM faculty f
             JOIN users u ON u.user_id = f.user_id
             JOIN faculty_domains fd ON fd.faculty_id = f.faculty_id
             JOIN research_domains d ON d.domain_id = fd.domain_id
             WHERE u.role = \'FACULTY\'
               AND u.is_active = 1
               AND d.is_active = 1
             ORDER BY f.full_name, d.domain_name'
        );
        $facultyStatement->execute();
        $facultyOptions = $facultyStatement->get_result()->fetch_all(MYSQLI_ASSOC);
        $facultyStatement->close();
        foreach ($facultyOptions as &$option) {
            $option['faculty_id'] = (int) $option['faculty_id'];
            $option['domain_id'] = (int) $option['domain_id'];
        }
        unset($option);

        $statement = $mysqli->prepare(
            'SELECT r.request_id, r.status, r.requested_at, r.responded_at,
                    f.faculty_id, f.full_name AS faculty_name, f.department,
                    d.domain_id, d.domain_name
             FROM research_requests r
             JOIN faculty f ON f.faculty_id = r.faculty_id
             JOIN research_domains d ON d.domain_id = r.domain_id
             WHERE r.student_id = ? AND r.status <> \'ACCEPTED\'
             ORDER BY r.requested_at DESC
             LIMIT 100'
        );
        $statement->bind_param('i', $actor['profile_id']);
    } else {
        $facultyOptions = [];
        $statement = $mysqli->prepare(
            'SELECT r.request_id, r.status, r.requested_at, r.responded_at,
                    s.student_id, s.full_name AS student_name, s.student_no,
                    s.department, d.domain_id, d.domain_name
             FROM research_requests r
             JOIN students s ON s.student_id = r.student_id
             JOIN research_domains d ON d.domain_id = r.domain_id
             WHERE r.faculty_id = ? AND r.status <> \'ACCEPTED\'
             ORDER BY (r.status = \'PENDING\') DESC, r.requested_at DESC
             LIMIT 100'
        );
        $statement->bind_param('i', $actor['profile_id']);
    }

    $statement->execute();
    $requests = $statement->get_result()->fetch_all(MYSQLI_ASSOC);
    $statement->close();
    foreach ($requests as &$request) {
        $request['request_id'] = (int) $request['request_id'];
        $request['domain_id'] = (int) $request['domain_id'];
        if (isset($request['faculty_id'])) {
            $request['faculty_id'] = (int) $request['faculty_id'];
        }
        if (isset($request['student_id'])) {
            $request['student_id'] = (int) $request['student_id'];
        }
    }
    unset($request);

    $teamSql = $actor['role'] === 'STUDENT'
        ? 'SELECT r.request_id, r.faculty_id, r.domain_id,
                  s.full_name AS student_name, f.full_name AS faculty_name,
                  d.domain_name, r.responded_at
           FROM research_requests r
           JOIN students s ON s.student_id = r.student_id
           JOIN faculty f ON f.faculty_id = r.faculty_id
           JOIN research_domains d ON d.domain_id = r.domain_id
           WHERE r.student_id = ? AND r.status = \'ACCEPTED\'
           ORDER BY r.responded_at DESC, r.requested_at DESC'
        : 'SELECT r.request_id, r.faculty_id, r.domain_id,
                  s.full_name AS student_name, f.full_name AS faculty_name,
                  d.domain_name, r.responded_at
           FROM research_requests r
           JOIN students s ON s.student_id = r.student_id
           JOIN faculty f ON f.faculty_id = r.faculty_id
           JOIN research_domains d ON d.domain_id = r.domain_id
           WHERE r.faculty_id = ? AND r.status = \'ACCEPTED\'
           ORDER BY r.responded_at DESC, r.requested_at DESC';
    $teamStatement = $mysqli->prepare($teamSql);
    $teamStatement->bind_param('i', $actor['profile_id']);
    $teamStatement->execute();
    $team = $teamStatement->get_result()->fetch_all(MYSQLI_ASSOC);
    $teamStatement->close();
    foreach ($team as &$member) {
        $member['request_id'] = (int) $member['request_id'];
        $member['faculty_id'] = (int) $member['faculty_id'];
        $member['domain_id'] = (int) $member['domain_id'];
    }
    unset($member);

    return [
        'facultyOptions' => $facultyOptions,
        'requests' => $requests,
        'team' => $team,
    ];
}

try {
    require __DIR__ . '/../config/db_connect_mysqli.php';
    $actor = authenticateResearchRequestUser($mysqli);

    if ($method === 'GET') {
        sendAuthJson(200, researchRequestList($mysqli, $actor));
        exit;
    }

    if (empty($_SERVER['HTTP_ORIGIN'])) {
        sendAuthJson(403, ['message' => 'A trusted request origin is required.']);
        exit;
    }

    $payload = readResearchRequestPayload();
    if ($method === 'POST') {
        if ($actor['role'] !== 'STUDENT') {
            sendAuthJson(403, ['message' => 'Only students can send research requests.']);
            exit;
        }

        $facultyId = researchRequestId($payload, 'faculty_id');
        $domainId = researchRequestId($payload, 'domain_id');
        if ($facultyId === null || $domainId === null) {
            sendAuthJson(422, ['message' => 'Select a valid faculty member and domain.']);
            exit;
        }

        runResearchRequestProcedure(
            $mysqli,
            'CALL sp_create_research_request(?, ?, ?)',
            'iii',
            [$actor['user_id'], $facultyId, $domainId]
        );
        sendAuthJson(201, ['message' => 'Research request sent.']);
        exit;
    }

    $requestId = researchRequestId($payload, 'request_id');
    if ($requestId === null) {
        sendAuthJson(422, ['message' => 'A valid research request is required.']);
        exit;
    }

    if ($method === 'PATCH') {
        if ($actor['role'] !== 'FACULTY') {
            sendAuthJson(403, ['message' => 'Only faculty members can decide requests.']);
            exit;
        }

        $decision = $payload->decision ?? null;
        if (!is_string($decision) || !in_array($decision, ['ACCEPTED', 'REJECTED'], true)) {
            sendAuthJson(422, ['message' => 'Choose ACCEPTED or REJECTED.']);
            exit;
        }

        runResearchRequestProcedure(
            $mysqli,
            'CALL sp_review_research_request(?, ?, ?)',
            'iis',
            [$requestId, $actor['user_id'], $decision]
        );
        sendAuthJson(200, ['message' => 'Research request updated.']);
        exit;
    }

    if ($actor['role'] !== 'STUDENT') {
        sendAuthJson(403, ['message' => 'Only students can withdraw their requests.']);
        exit;
    }

    runResearchRequestProcedure(
        $mysqli,
        'CALL sp_withdraw_research_request(?, ?)',
        'ii',
        [$requestId, $actor['user_id']]
    );
    sendAuthJson(200, ['message' => 'Research request withdrawn.']);
} catch (mysqli_sql_exception $exception) {
    if ((int) $exception->getCode() === 1062) {
        sendAuthJson(409, ['message' => 'An active request for this faculty domain already exists.']);
        exit;
    }

    if ((int) $exception->getCode() === 1644) {
        sendAuthJson(409, ['message' => 'The request is no longer available for this action.']);
        exit;
    }

    error_log('EWU ResearchHub research request failed: ' . $exception->getMessage());
    sendAuthJson(500, ['message' => 'Unable to process the research request.']);
} catch (RuntimeException $exception) {
    error_log('EWU ResearchHub research request service failed: ' . $exception->getMessage());
    sendAuthJson(503, ['message' => 'Research request service is unavailable.']);
}
