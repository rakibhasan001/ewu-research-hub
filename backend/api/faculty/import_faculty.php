<?php

function sendFacultyImportResponse(array $report, int $statusCode = 200): void
{
    if (PHP_SAPI !== 'cli') {
        http_response_code($statusCode);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
    }

    echo json_encode(
        $report,
        JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
    ) . PHP_EOL;
}

function facultyImportOptionalText(stdClass $record, string $field): ?string
{
    if (!property_exists($record, $field) || $record->{$field} === null) {
        return null;
    }

    if (!is_string($record->{$field})) {
        throw new InvalidArgumentException($field . ' must be a string or null.');
    }

    return $record->{$field};
}

function facultyImportOptionalJsonArray(stdClass $record, string $field): ?string
{
    if (!property_exists($record, $field) || $record->{$field} === null) {
        return null;
    }

    if (!is_array($record->{$field})) {
        throw new InvalidArgumentException($field . ' must be an array or null.');
    }

    return json_encode(
        $record->{$field},
        JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
    );
}

$isCli = PHP_SAPI === 'cli';

if (!$isCli) {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        sendFacultyImportResponse(['error' => 'POST is required.'], 405);
        exit;
    }

    $isHttps = !empty($_SERVER['HTTPS']) && strtolower((string) $_SERVER['HTTPS']) !== 'off';
    if (!$isHttps) {
        sendFacultyImportResponse(['error' => 'HTTPS is required.'], 403);
        exit;
    }

    $expectedToken = getenv('FACULTY_IMPORT_TOKEN');
    $authorization = $_SERVER['HTTP_AUTHORIZATION']
        ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
        ?? '';
    $matches = [];

    if (
        $expectedToken === false
        || $expectedToken === ''
        || !is_string($authorization)
        || !preg_match('/\ABearer\s+([^\s]+)\z/i', trim($authorization), $matches)
        || !hash_equals($expectedToken, $matches[1])
    ) {
        sendFacultyImportResponse(['error' => 'Unauthorized.'], 401);
        exit;
    }
}

$facultyJsonPath = __DIR__ . '/../../data/faculty.json';
$jsonContent = file_get_contents($facultyJsonPath);

if ($jsonContent === false) {
    sendFacultyImportResponse([
        'imported' => 0,
        'skipped' => 0,
        'failed' => 1,
        'errors' => ['Unable to read the faculty JSON file.'],
    ], 500);
    exit(1);
}

try {
    $records = json_decode($jsonContent, false, 512, JSON_THROW_ON_ERROR);
} catch (JsonException $exception) {
    sendFacultyImportResponse([
        'imported' => 0,
        'skipped' => 0,
        'failed' => 1,
        'errors' => ['The faculty JSON file is invalid.'],
    ], 400);
    exit(1);
}

if (!is_array($records)) {
    sendFacultyImportResponse([
        'imported' => 0,
        'skipped' => 0,
        'failed' => 1,
        'errors' => ['The faculty JSON root must be an array of objects.'],
    ], 400);
    exit(1);
}

if ($records === []) {
    sendFacultyImportResponse([
        'imported' => 0,
        'skipped' => 0,
        'failed' => 0,
        'records' => [],
        'message' => 'No faculty records found; nothing was imported.',
    ]);
    exit;
}

require __DIR__ . '/../../config/db_connect.php';

try {
    $duplicateStatement = $pdo->prepare(
        'SELECT faculty_id FROM faculty WHERE email = :email LIMIT 1'
    );
    $insertStatement = $pdo->prepare(
        'INSERT INTO faculty (
            name,
            profileUrl,
            email,
            academicBackground,
            biograph,
            professionalExperience,
            researchInterest,
            awards
        ) VALUES (
            :name,
            :profileUrl,
            :email,
            :academicBackground,
            :biograph,
            :professionalExperience,
            :researchInterest,
            :awards
        )'
    );
} catch (PDOException $exception) {
    error_log('EWU ResearchHub faculty import statement setup failed: ' . $exception->getMessage());
    $results = [];
    foreach ($records as $index => $record) {
        $results[] = [
            'record' => $index + 1,
            'status' => 'failed',
            'message' => 'Database statements could not be prepared.',
        ];
    }

    sendFacultyImportResponse([
        'imported' => 0,
        'skipped' => 0,
        'failed' => count($records),
        'records' => $results,
    ], 500);
    exit(1);
}

$imported = 0;
$skipped = 0;
$failed = 0;
$results = [];

foreach ($records as $index => $record) {
    $recordNumber = $index + 1;

    if (!$record instanceof stdClass) {
        $failed++;
        $results[] = [
            'record' => $recordNumber,
            'status' => 'failed',
            'message' => 'Record must be a JSON object.',
        ];
        continue;
    }

    try {
        $name = facultyImportOptionalText($record, 'name');
        $email = facultyImportOptionalText($record, 'email');

        if ($name === null || trim($name) === '') {
            throw new InvalidArgumentException('name is required.');
        }

        if ($email === null || filter_var(trim($email), FILTER_VALIDATE_EMAIL) === false) {
            throw new InvalidArgumentException('A valid email is required.');
        }

        $values = [
            'name' => trim($name),
            'profileUrl' => facultyImportOptionalText($record, 'profileUrl'),
            'email' => trim($email),
            'academicBackground' => facultyImportOptionalJsonArray($record, 'academicBackground'),
            'biograph' => facultyImportOptionalText($record, 'biograph'),
            'professionalExperience' => facultyImportOptionalJsonArray($record, 'professionalExperience'),
            'researchInterest' => facultyImportOptionalJsonArray($record, 'researchInterest'),
            'awards' => facultyImportOptionalJsonArray($record, 'awards'),
        ];
    } catch (InvalidArgumentException | JsonException $exception) {
        $failed++;
        $results[] = [
            'record' => $recordNumber,
            'status' => 'failed',
            'message' => $exception->getMessage(),
        ];
        continue;
    }

    try {
        $pdo->beginTransaction();
        $duplicateStatement->execute(['email' => $values['email']]);

        if ($duplicateStatement->fetchColumn() !== false) {
            $pdo->rollBack();
            $skipped++;
            $results[] = [
                'record' => $recordNumber,
                'status' => 'skipped',
                'message' => 'Email already exists.',
            ];
            continue;
        }

        $insertStatement->execute($values);
        $pdo->commit();

        $imported++;
        $results[] = [
            'record' => $recordNumber,
            'status' => 'imported',
        ];
    } catch (PDOException $exception) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        error_log(
            'EWU ResearchHub faculty import failed for record '
            . $recordNumber
            . ': '
            . $exception->getMessage()
        );
        $failed++;
        $results[] = [
            'record' => $recordNumber,
            'status' => 'failed',
            'message' => 'Database error; see the server log.',
        ];
    }
}

sendFacultyImportResponse([
    'imported' => $imported,
    'skipped' => $skipped,
    'failed' => $failed,
    'records' => $results,
]);

if ($isCli && $failed > 0) {
    exit(1);
}
