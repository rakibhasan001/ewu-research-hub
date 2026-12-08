<?php

require_once __DIR__ . '/../../config/auth_helpers.php';

function authenticateAdminUser(mysqli $mysqli): array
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
        'SELECT role, is_active FROM users WHERE user_id = ? LIMIT 1'
    );
    $statement->bind_param('i', $userId);
    $statement->execute();
    $currentUser = $statement->get_result()->fetch_assoc();
    $statement->close();

    $sessionRole = strtoupper((string) $sessionUser['role']);
    $currentRole = $currentUser
        ? strtoupper((string) $currentUser['role'])
        : '';
    if (
        !$currentUser
        || (int) $currentUser['is_active'] !== 1
        || !in_array($currentRole, allowedUserRoles(), true)
        || $currentRole !== $sessionRole
    ) {
        destroyAuthSession();
        sendAuthJson(401, ['message' => 'Your session is no longer valid.']);
        exit;
    }

    if ($currentRole !== 'ADMIN') {
        sendAuthJson(403, ['message' => 'Administrator access is required.']);
        exit;
    }

    return ['user_id' => $userId, 'role' => $currentRole];
}

function readAdminJson(): stdClass
{
    $contentType = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]));
    if ($contentType !== 'application/json') {
        sendAuthJson(415, ['message' => 'Content-Type must be application/json.']);
        exit;
    }

    $requestBody = file_get_contents('php://input');
    if ($requestBody === false) {
        sendAuthJson(400, ['message' => 'Unable to read the request body.']);
        exit;
    }
    if (strlen($requestBody) > 32768) {
        sendAuthJson(413, ['message' => 'Request body is too large.']);
        exit;
    }

    try {
        $payload = json_decode($requestBody, false, 512, JSON_THROW_ON_ERROR);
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

function adminCharacterLength(string $value): ?int
{
    $length = preg_match_all('/./us', $value, $matches);
    return $length === false ? null : $length;
}

function requiredAdminText(
    stdClass $payload,
    string $field,
    string $label,
    int $maxLength,
    array &$errors
): string {
    $value = isset($payload->{$field}) && is_string($payload->{$field})
        ? trim($payload->{$field})
        : '';
    $length = adminCharacterLength($value);
    if ($value === '' || $length === null || $length > $maxLength) {
        $errors[$field] = $label . ' is required and must be at most '
            . $maxLength . ' characters.';
    }

    return $value;
}

function optionalAdminText(
    stdClass $payload,
    string $field,
    string $label,
    int $maxLength,
    array &$errors
): ?string {
    if (!property_exists($payload, $field) || $payload->{$field} === null) {
        return null;
    }
    if (!is_string($payload->{$field})) {
        $errors[$field] = $label . ' must be text.';
        return null;
    }

    $value = trim($payload->{$field});
    if ($value === '') {
        return null;
    }

    $length = adminCharacterLength($value);
    if ($length === null || $length > $maxLength) {
        $errors[$field] = $label . ' must be at most '
            . $maxLength . ' characters.';
        return null;
    }

    return $value;
}

function validateAdminStatus(stdClass $payload, array &$errors): int
{
    $status = isset($payload->status) && is_string($payload->status)
        ? $payload->status
        : '';
    if (!in_array($status, ['Active', 'Inactive'], true)) {
        $errors['status'] = 'Choose Active or Inactive.';
    }

    return $status === 'Active' ? 1 : 0;
}

function validateFacultyPayload(stdClass $payload, bool $isCreate): array
{
    $errors = [];
    $name = requiredAdminText($payload, 'name', 'Full name', 150, $errors);
    $email = isset($payload->email) && is_string($payload->email)
        ? strtolower(trim($payload->email))
        : '';
    if (
        $email === ''
        || strlen($email) > 255
        || filter_var($email, FILTER_VALIDATE_EMAIL) === false
    ) {
        $errors['email'] = 'Enter a valid email address of up to 255 characters.';
    }

    $facultyNumber = requiredAdminText(
        $payload,
        'facultyId',
        'Faculty ID',
        30,
        $errors
    );
    $department = requiredAdminText(
        $payload,
        'department',
        'Department',
        100,
        $errors
    );
    $designation = optionalAdminText(
        $payload,
        'position',
        'Position',
        100,
        $errors
    );
    $domainId = positiveAdminId($payload->domainId ?? null);
    if ($domainId === null) {
        $errors['domainId'] = 'Choose an existing research domain.';
    }
    $isActive = validateAdminStatus($payload, $errors);

    $initialPassword = null;
    if ($isCreate) {
        $initialPassword = isset($payload->initialPassword)
            && is_string($payload->initialPassword)
            ? $payload->initialPassword
            : '';
        $passwordLength = adminCharacterLength($initialPassword);
        if (
            $passwordLength === null
            || $passwordLength < 8
            || strlen($initialPassword) > 72
        ) {
            $errors['initialPassword'] =
                'Enter an initial password of at least 8 characters and at most 72 bytes.';
        }
    }

    if ($errors !== []) {
        return ['errors' => $errors];
    }

    return [
        'data' => [
            'name' => $name,
            'email' => $email,
            'faculty_id' => $facultyNumber,
            'department' => $department,
            'designation' => $designation,
            'domain_id' => $domainId,
            'is_active' => $isActive,
            'initial_password' => $initialPassword,
        ],
    ];
}

function validateDomainPayload(stdClass $payload): array
{
    $errors = [];
    $name = requiredAdminText($payload, 'name', 'Domain name', 150, $errors);
    $description = optionalAdminText(
        $payload,
        'description',
        'Description',
        10000,
        $errors
    );
    $isActive = validateAdminStatus($payload, $errors);

    if ($errors !== []) {
        return ['errors' => $errors];
    }

    return [
        'data' => [
            'name' => $name,
            'description' => $description,
            'is_active' => $isActive,
        ],
    ];
}

function validateStudentPayload(stdClass $payload, bool $isCreate): array
{
    $errors = [];
    $name = requiredAdminText($payload, 'name', 'Full name', 150, $errors);
    $email = isset($payload->email) && is_string($payload->email)
        ? strtolower(trim($payload->email))
        : '';
    if (
        $email === ''
        || strlen($email) > 255
        || filter_var($email, FILTER_VALIDATE_EMAIL) === false
    ) {
        $errors['email'] = 'Enter a valid email address of up to 255 characters.';
    }

    $studentNumber = requiredAdminText(
        $payload,
        'studentId',
        'Student ID',
        30,
        $errors
    );
    $department = requiredAdminText(
        $payload,
        'department',
        'Department',
        100,
        $errors
    );
    $batch = optionalAdminText($payload, 'batch', 'Batch', 30, $errors);
    $isActive = validateAdminStatus($payload, $errors);

    $initialPassword = null;
    if ($isCreate) {
        $initialPassword = isset($payload->initialPassword)
            && is_string($payload->initialPassword)
            ? $payload->initialPassword
            : '';
        $passwordLength = adminCharacterLength($initialPassword);
        if (
            $passwordLength === null
            || $passwordLength < 8
            || strlen($initialPassword) > 72
        ) {
            $errors['initialPassword'] =
                'Enter an initial password of at least 8 characters and at most 72 bytes.';
        }
    }

    if ($errors !== []) {
        return ['errors' => $errors];
    }

    return [
        'data' => [
            'name' => $name,
            'email' => $email,
            'student_id' => $studentNumber,
            'department' => $department,
            'batch' => $batch,
            'is_active' => $isActive,
            'initial_password' => $initialPassword,
        ],
    ];
}

function positiveAdminId($value): ?int
{
    $id = filter_var(
        $value,
        FILTER_VALIDATE_INT,
        ['options' => ['min_range' => 1]]
    );

    return $id === false ? null : (int) $id;
}

function validateProjectPayload(stdClass $payload): array
{
    $errors = [];
    $title = requiredAdminText($payload, 'title', 'Project title', 200, $errors);
    $description = optionalAdminText(
        $payload,
        'description',
        'Description',
        10000,
        $errors
    );
    $facultyId = positiveAdminId($payload->facultyId ?? null);
    if ($facultyId === null) {
        $errors['facultyId'] = 'Choose a faculty project lead.';
    }

    $teamSize = positiveAdminId($payload->teamSize ?? null);
    if ($teamSize === null || $teamSize > 65535) {
        $errors['teamSize'] = 'Team capacity must be between 1 and 65535.';
    }

    $domainIds = [];
    if (!isset($payload->domainIds) || !is_array($payload->domainIds)) {
        $errors['domainIds'] = 'Choose at least one research domain.';
    } else {
        if (count($payload->domainIds) < 1 || count($payload->domainIds) > 20) {
            $errors['domainIds'] = 'Choose between 1 and 20 research domains.';
        }
        foreach ($payload->domainIds as $value) {
            $domainId = positiveAdminId($value);
            if ($domainId === null) {
                $errors['domainIds'] = 'Choose valid research domains.';
                break;
            }
            $domainIds[] = $domainId;
        }
        if (count(array_unique($domainIds)) !== count($domainIds)) {
            $errors['domainIds'] = 'A research domain cannot be selected more than once.';
        }
    }
    $isActive = validateAdminStatus($payload, $errors);

    if ($errors !== []) {
        return ['errors' => $errors];
    }

    return [
        'data' => [
            'title' => $title,
            'description' => $description,
            'faculty_id' => $facultyId,
            'team_capacity' => $teamSize,
            'domain_ids' => $domainIds,
            'is_active' => $isActive,
        ],
    ];
}

function validateApplicationPayload(stdClass $payload, bool $isCreate): array
{
    $errors = [];
    $studentId = positiveAdminId($payload->studentId ?? null);
    $projectId = positiveAdminId($payload->projectId ?? null);
    if ($isCreate && $studentId === null) {
        $errors['studentId'] = 'Choose a student.';
    }
    if ($isCreate && $projectId === null) {
        $errors['projectId'] = 'Choose a research project.';
    }

    $studentMessage = optionalAdminText(
        $payload,
        'studentMessage',
        'Application message',
        10000,
        $errors
    );
    $status = isset($payload->status) && is_string($payload->status)
        ? $payload->status
        : ($isCreate ? 'Pending' : '');

    if ($isCreate && $status !== 'Pending') {
        $errors['status'] = 'New applications must start as Pending.';
    } elseif (!$isCreate && !in_array($status, ['Pending', 'Withdrawn'], true)) {
        $errors['status'] = 'Administrators may only retain or withdraw a pending application.';
    }

    if ($errors !== []) {
        return ['errors' => $errors];
    }

    return [
        'data' => [
            'student_id' => $studentId,
            'project_id' => $projectId,
            'student_message' => $studentMessage,
            'status' => $status,
        ],
    ];
}

function adminRecordId(): int
{
    $recordId = filter_var(
        $_GET['id'] ?? null,
        FILTER_VALIDATE_INT,
        ['options' => ['min_range' => 1]]
    );
    if ($recordId === false) {
        sendAuthJson(400, ['message' => 'A valid record ID is required.']);
        exit;
    }

    return (int) $recordId;
}

function adminDuplicateError(mysqli_sql_exception $exception): bool
{
    return (int) $exception->getCode() === 1062;
}

function adminFacultyRecord(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'name' => $row['name'],
        'email' => $row['email'],
        'facultyId' => $row['facultyId'],
        'department' => $row['department'],
        'position' => $row['position'],
        'domainId' => $row['domainId'] === null ? null : (int) $row['domainId'],
        'domainName' => $row['domainName'],
        'status' => (int) $row['is_active'] === 1 ? 'Active' : 'Inactive',
        'createdAt' => $row['createdAt'],
    ];
}

function adminDomainRecord(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'name' => $row['name'],
        'description' => $row['description'],
        'facultyCount' => (int) $row['facultyCount'],
        'projectCount' => (int) $row['projectCount'],
        'status' => (int) $row['is_active'] === 1 ? 'Active' : 'Inactive',
        'createdBy' => $row['createdBy'],
        'createdAt' => $row['createdAt'],
    ];
}

function fetchAdminFaculty(mysqli $mysqli, ?int $facultyId = null): array
{
    $sql = 'SELECT f.faculty_id AS id, f.full_name AS name, u.email,
                   f.faculty_no AS facultyId, f.department,
                   f.designation AS position, u.is_active,
                   fd.domain_id AS domainId, d.domain_name AS domainName,
                   f.created_at AS createdAt
            FROM faculty f
            JOIN users u ON u.user_id = f.user_id
            LEFT JOIN faculty_domains fd ON fd.faculty_id = f.faculty_id
            LEFT JOIN research_domains d ON d.domain_id = fd.domain_id
            ';
    if ($facultyId !== null) {
        $sql .= 'WHERE f.faculty_id = ? ';
    }
    $sql .= 'ORDER BY f.full_name';
    $statement = $mysqli->prepare($sql);
    if ($facultyId !== null) {
        $statement->bind_param('i', $facultyId);
    }
    $statement->execute();
    $rows = $statement->get_result()->fetch_all(MYSQLI_ASSOC);
    $statement->close();

    return array_map('adminFacultyRecord', $rows);
}

function fetchAdminFacultyLookups(mysqli $mysqli): array
{
    $result = $mysqli->query(
        'SELECT domain_id, domain_name
         FROM research_domains
         WHERE is_active = 1
         ORDER BY domain_name'
    );
    $domains = [];
    foreach ($result->fetch_all(MYSQLI_ASSOC) as $row) {
        $domains[] = [
            'value' => (int) $row['domain_id'],
            'label' => $row['domain_name'],
        ];
    }
    $result->free();

    return ['domainOptions' => $domains];
}

function lockActiveFacultyDomain(mysqli $mysqli, int $domainId): bool
{
    $statement = $mysqli->prepare(
        'SELECT domain_id
         FROM research_domains
         WHERE domain_id = ? AND is_active = 1
         FOR UPDATE'
    );
    $statement->bind_param('i', $domainId);
    $statement->execute();
    $found = $statement->get_result()->fetch_assoc() !== null;
    $statement->close();

    return $found;
}

function fetchAdminDomains(mysqli $mysqli, ?int $domainId = null): array
{
    $sql = 'SELECT d.domain_id AS id, d.domain_name AS name,
                   d.description, d.is_active, d.created_at AS createdAt,
                   u.email AS createdBy,
                   (SELECT COUNT(*) FROM faculty_domains fd
                    WHERE fd.domain_id = d.domain_id) AS facultyCount,
                   (SELECT COUNT(*) FROM project_domains pd
                    WHERE pd.domain_id = d.domain_id) AS projectCount
            FROM research_domains d
            JOIN users u ON u.user_id = d.created_by_user_id
            ';
    if ($domainId !== null) {
        $sql .= 'WHERE d.domain_id = ? ';
    }
    $sql .= 'ORDER BY d.domain_name';
    $statement = $mysqli->prepare($sql);
    if ($domainId !== null) {
        $statement->bind_param('i', $domainId);
    }
    $statement->execute();
    $rows = $statement->get_result()->fetch_all(MYSQLI_ASSOC);
    $statement->close();

    return array_map('adminDomainRecord', $rows);
}

function adminStudentRecord(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'name' => $row['name'],
        'email' => $row['email'],
        'studentId' => $row['studentId'],
        'department' => $row['department'],
        'batch' => $row['batch'],
        'status' => (int) $row['is_active'] === 1 ? 'Active' : 'Inactive',
        'createdAt' => $row['createdAt'],
    ];
}

function fetchAdminStudents(mysqli $mysqli, ?int $studentId = null): array
{
    $sql = 'SELECT s.student_id AS id, s.full_name AS name, u.email,
                   s.student_no AS studentId, s.department, s.batch,
                   u.is_active, s.created_at AS createdAt
            FROM students s
            JOIN users u ON u.user_id = s.user_id ';
    if ($studentId !== null) {
        $sql .= 'WHERE s.student_id = ? ';
    }
    $sql .= 'ORDER BY s.full_name';
    $statement = $mysqli->prepare($sql);
    if ($studentId !== null) {
        $statement->bind_param('i', $studentId);
    }
    $statement->execute();
    $rows = $statement->get_result()->fetch_all(MYSQLI_ASSOC);
    $statement->close();

    return array_map('adminStudentRecord', $rows);
}

function adminProjectRecord(array $row): array
{
    $domainIds = $row['domainIds'] === null || $row['domainIds'] === ''
        ? []
        : array_map('intval', explode(',', (string) $row['domainIds']));

    return [
        'id' => (int) $row['id'],
        'title' => $row['title'],
        'description' => $row['description'],
        'principalInvestigator' => $row['principalInvestigator'],
        'facultyId' => (int) $row['facultyId'],
        'domain' => $row['domain'] ?? '',
        'domainIds' => $domainIds,
        'teamSize' => (int) $row['teamSize'],
        'acceptedStudents' => (int) $row['acceptedStudents'],
        'status' => (int) $row['is_active'] === 1 ? 'Active' : 'Inactive',
        'createdAt' => $row['createdAt'],
    ];
}

function fetchAdminProjects(mysqli $mysqli, ?int $projectId = null): array
{
    $sql = 'SELECT p.project_id AS id, p.title, p.description,
                   p.faculty_id AS facultyId, f.full_name AS principalInvestigator,
                   p.team_capacity AS teamSize, p.is_active,
                   p.created_at AS createdAt,
                   (SELECT COUNT(*) FROM applications a
                    WHERE a.project_id = p.project_id
                      AND a.status = \'ACCEPTED\') AS acceptedStudents,
                   (SELECT GROUP_CONCAT(
                       DISTINCT d.domain_name ORDER BY d.domain_name SEPARATOR \', \'
                    )
                    FROM project_domains pd
                    JOIN research_domains d ON d.domain_id = pd.domain_id
                    WHERE pd.project_id = p.project_id) AS domain,
                   (SELECT GROUP_CONCAT(
                       DISTINCT pd.domain_id ORDER BY pd.domain_id SEPARATOR \',\'
                    )
                    FROM project_domains pd
                    WHERE pd.project_id = p.project_id) AS domainIds
            FROM research_projects p
            JOIN faculty f ON f.faculty_id = p.faculty_id ';
    if ($projectId !== null) {
        $sql .= 'WHERE p.project_id = ? ';
    }
    $sql .= 'ORDER BY p.created_at DESC, p.project_id DESC';
    $statement = $mysqli->prepare($sql);
    if ($projectId !== null) {
        $statement->bind_param('i', $projectId);
    }
    $statement->execute();
    $rows = $statement->get_result()->fetch_all(MYSQLI_ASSOC);
    $statement->close();

    return array_map('adminProjectRecord', $rows);
}

function fetchAdminProjectLookups(mysqli $mysqli): array
{
    $facultyResult = $mysqli->query(
        'SELECT f.faculty_id, f.full_name, f.department, u.is_active
         FROM faculty f
         JOIN users u ON u.user_id = f.user_id
         ORDER BY f.full_name'
    );
    $faculties = [];
    foreach ($facultyResult->fetch_all(MYSQLI_ASSOC) as $row) {
        $suffix = (int) $row['is_active'] === 1 ? '' : ' (Inactive)';
        $faculties[] = [
            'value' => (int) $row['faculty_id'],
            'label' => $row['full_name'] . ' — ' . $row['department'] . $suffix,
        ];
    }
    $facultyResult->free();

    $domainResult = $mysqli->query(
        'SELECT domain_id, domain_name, is_active
         FROM research_domains
         ORDER BY domain_name'
    );
    $domains = [];
    foreach ($domainResult->fetch_all(MYSQLI_ASSOC) as $row) {
        $suffix = (int) $row['is_active'] === 1 ? '' : ' (Inactive)';
        $domains[] = [
            'value' => (int) $row['domain_id'],
            'label' => $row['domain_name'] . $suffix,
        ];
    }
    $domainResult->free();

    return ['facultyOptions' => $faculties, 'domainOptions' => $domains];
}

function fetchAdminApplicationLookups(mysqli $mysqli): array
{
    $studentResult = $mysqli->query(
        'SELECT s.student_id, s.full_name, s.student_no
         FROM students s
         JOIN users u ON u.user_id = s.user_id
         WHERE u.is_active = 1
         ORDER BY s.full_name'
    );
    $students = [];
    foreach ($studentResult->fetch_all(MYSQLI_ASSOC) as $row) {
        $students[] = [
            'value' => (int) $row['student_id'],
            'label' => $row['full_name'] . ' — ' . $row['student_no'],
        ];
    }
    $studentResult->free();

    $projectResult = $mysqli->query(
        'SELECT p.project_id, p.title, f.full_name AS faculty_name
         FROM research_projects p
         JOIN faculty f ON f.faculty_id = p.faculty_id
         JOIN users u ON u.user_id = f.user_id
         WHERE p.is_active = 1 AND u.is_active = 1
         ORDER BY p.title'
    );
    $projects = [];
    foreach ($projectResult->fetch_all(MYSQLI_ASSOC) as $row) {
        $projects[] = [
            'value' => (int) $row['project_id'],
            'label' => $row['title'] . ' — ' . $row['faculty_name'],
        ];
    }
    $projectResult->free();

    return ['studentOptions' => $students, 'projectOptions' => $projects];
}

function adminApplicationRecord(array $row): array
{
    $statusLabels = [
        'PENDING' => 'Pending',
        'ACCEPTED' => 'Accepted',
        'REJECTED' => 'Rejected',
        'WITHDRAWN' => 'Withdrawn',
    ];

    return [
        'id' => (int) $row['id'],
        'applicant' => $row['applicant'],
        'studentId' => (int) $row['studentId'],
        'department' => $row['department'],
        'project' => $row['project'],
        'projectId' => (int) $row['projectId'],
        'principalInvestigator' => $row['principalInvestigator'],
        'studentMessage' => $row['studentMessage'],
        'facultyResponse' => $row['facultyResponse'],
        'submittedAt' => $row['submittedAt'],
        'status' => $statusLabels[$row['status']] ?? $row['status'],
    ];
}

function fetchAdminApplications(mysqli $mysqli, ?int $applicationId = null): array
{
    $sql = 'SELECT a.application_id AS id, a.status,
                   s.student_id AS studentId, s.full_name AS applicant,
                   s.department, p.project_id AS projectId, p.title AS project,
                   f.full_name AS principalInvestigator,
                   a.student_message AS studentMessage,
                   a.faculty_response AS facultyResponse,
                   a.applied_at AS submittedAt
            FROM applications a
            JOIN students s ON s.student_id = a.student_id
            JOIN research_projects p ON p.project_id = a.project_id
            JOIN faculty f ON f.faculty_id = p.faculty_id ';
    if ($applicationId !== null) {
        $sql .= 'WHERE a.application_id = ? ';
    }
    $sql .= 'ORDER BY a.applied_at DESC, a.application_id DESC';
    $statement = $mysqli->prepare($sql);
    if ($applicationId !== null) {
        $statement->bind_param('i', $applicationId);
    }
    $statement->execute();
    $rows = $statement->get_result()->fetch_all(MYSQLI_ASSOC);
    $statement->close();

    return array_map('adminApplicationRecord', $rows);
}

function writeAdminAuditLog(
    mysqli $mysqli,
    int $actorUserId,
    string $actionType,
    string $entityName,
    ?int $entityId,
    array $details = []
): void {
    $detailsJson = $details === []
        ? null
        : json_encode(
            $details,
            JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR
        );
    $statement = $mysqli->prepare(
        'INSERT INTO audit_logs
            (actor_user_id, action_type, entity_name, entity_id, details)
         VALUES (?, ?, ?, ?, ?)'
    );
    $statement->bind_param(
        'issis',
        $actorUserId,
        $actionType,
        $entityName,
        $entityId,
        $detailsJson
    );
    $statement->execute();
    $statement->close();
}

function adminAuditLogRecord(array $row): array
{
    $details = [];
    if (is_string($row['details']) && $row['details'] !== '') {
        $decoded = json_decode($row['details'], true);
        if (is_array($decoded)) {
            $details = $decoded;
        }
    }
    $label = isset($details['label']) && is_string($details['label'])
        ? $details['label']
        : $row['entity_name'] . ' #' . $row['entity_id'];

    return [
        'id' => (int) $row['id'],
        'time' => $row['time'],
        'actor' => $row['actor'] ?? 'System',
        'action' => ucfirst(strtolower($row['action_type'])),
        'entity' => $label,
        'target' => $label,
        'result' => 'Completed',
    ];
}

function fetchAdminAuditLogs(mysqli $mysqli, int $limit = 250): array
{
    $statement = $mysqli->prepare(
        'SELECT l.audit_id AS id, l.created_at AS time, l.action_type,
                l.entity_name, l.entity_id, l.details, u.email AS actor
         FROM audit_logs l
         LEFT JOIN users u ON u.user_id = l.actor_user_id
         ORDER BY l.created_at DESC, l.audit_id DESC
         LIMIT ?'
    );
    $statement->bind_param('i', $limit);
    $statement->execute();
    $rows = $statement->get_result()->fetch_all(MYSQLI_ASSOC);
    $statement->close();

    return array_map('adminAuditLogRecord', $rows);
}

function fetchAdminDashboardData(mysqli $mysqli): array
{
    $counts = $mysqli->query(
        'SELECT
            (SELECT COUNT(*) FROM students) AS students,
            (SELECT COUNT(*) FROM faculty) AS faculty,
            (SELECT COUNT(*) FROM research_projects) AS projects,
            (SELECT COUNT(*) FROM applications) AS applications'
    )->fetch_assoc();

    $stats = [
        ['label' => 'Total students', 'value' => (int) $counts['students'], 'change' => 'Live', 'iconName' => 'students'],
        ['label' => 'Total faculty', 'value' => (int) $counts['faculty'], 'change' => 'Live', 'iconName' => 'faculty'],
        ['label' => 'Total projects', 'value' => (int) $counts['projects'], 'change' => 'Live', 'iconName' => 'projects'],
        ['label' => 'Total applications', 'value' => (int) $counts['applications'], 'change' => 'Live', 'iconName' => 'applications'],
    ];

    $domainResult = $mysqli->query(
        'SELECT d.domain_name AS name, COUNT(pd.project_id) AS project_count
         FROM research_domains d
         LEFT JOIN project_domains pd ON pd.domain_id = d.domain_id
         WHERE d.is_active = 1
         GROUP BY d.domain_id, d.domain_name
         ORDER BY project_count DESC, d.domain_name
         LIMIT 4'
    );
    $domainRows = $domainResult->fetch_all(MYSQLI_ASSOC);
    $domainResult->free();
    $maxProjects = 0;
    foreach ($domainRows as $row) {
        $maxProjects = max($maxProjects, (int) $row['project_count']);
    }
    $domainDistribution = array_map(
        static function (array $row) use ($maxProjects): array {
            $projectCount = (int) $row['project_count'];
            return [
                'name' => $row['name'],
                'count' => $projectCount,
                'percentage' => $maxProjects === 0
                    ? 0
                    : (int) round(($projectCount / $maxProjects) * 100),
            ];
        },
        $domainRows
    );

    $firstMonth = new DateTimeImmutable('first day of this month 00:00:00');
    $firstMonth = $firstMonth->modify('-11 months');
    $activityByMonth = [];
    for ($index = 0; $index < 12; $index++) {
        $month = $firstMonth->modify('+' . $index . ' months');
        $key = $month->format('Y-m');
        $activityByMonth[$key] = [
            'month' => $month->format('M'),
            'projects' => 0,
            'applications' => 0,
        ];
    }

    $firstMonthValue = $firstMonth->format('Y-m-d H:i:s');
    foreach (
        [
            'research_projects' => 'created_at',
            'applications' => 'applied_at',
        ] as $table => $dateColumn
    ) {
        $statement = $mysqli->prepare(
            'SELECT DATE_FORMAT(' . $dateColumn . ', \'%Y-%m\') AS month_key,
                    COUNT(*) AS row_count
             FROM ' . $table . '
             WHERE ' . $dateColumn . ' >= ?
             GROUP BY DATE_FORMAT(' . $dateColumn . ', \'%Y-%m\')'
        );
        $statement->bind_param('s', $firstMonthValue);
        $statement->execute();
        $rows = $statement->get_result()->fetch_all(MYSQLI_ASSOC);
        $statement->close();

        $activityKey = $table === 'research_projects' ? 'projects' : 'applications';
        foreach ($rows as $row) {
            if (isset($activityByMonth[$row['month_key']])) {
                $activityByMonth[$row['month_key']][$activityKey] =
                    (int) $row['row_count'];
            }
        }
    }

    return [
        'stats' => $stats,
        'monthlyResearchActivity' => array_values($activityByMonth),
        'domainDistribution' => $domainDistribution,
        'recentAdminActivity' => fetchAdminAuditLogs($mysqli, 8),
    ];
}
