<?php

require_once __DIR__ . '/../../config/auth_helpers.php';

function authenticateResearchPaperUser(mysqli $mysqli): array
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
    $userStatement = $mysqli->prepare(
        'SELECT role, is_active FROM users WHERE user_id = ? LIMIT 1'
    );
    $userStatement->bind_param('i', $userId);
    $userStatement->execute();
    $userResult = $userStatement->get_result();
    $currentUser = $userResult->fetch_assoc();
    $userStatement->close();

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

    $facultyId = null;
    if ($currentRole === 'FACULTY') {
        $facultyStatement = $mysqli->prepare(
            'SELECT faculty_id FROM faculty WHERE user_id = ? LIMIT 1'
        );
        $facultyStatement->bind_param('i', $userId);
        $facultyStatement->execute();
        $facultyResult = $facultyStatement->get_result();
        $faculty = $facultyResult->fetch_assoc();
        $facultyStatement->close();

        if (!$faculty) {
            sendAuthJson(403, ['message' => 'A faculty profile is required.']);
            exit;
        }

        $facultyId = (int) $faculty['faculty_id'];
    }

    return [
        'user_id' => $userId,
        'role' => $currentRole,
        'faculty_id' => $facultyId,
    ];
}

function requireResearchPaperWriter(array $actor): void
{
    if ($actor['role'] !== 'FACULTY' || $actor['faculty_id'] === null) {
        sendAuthJson(403, ['message' => 'Only faculty members can manage research papers.']);
        exit;
    }
}

function readResearchPaperJson(): stdClass
{
    $contentType = strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0]));
    if ($contentType !== 'application/json') {
        sendAuthJson(415, ['message' => 'Content-Type must be application/json.']);
        exit;
    }

    try {
        $requestBody = file_get_contents('php://input');
        if ($requestBody === false) {
            sendAuthJson(400, ['message' => 'Unable to read the request body.']);
            exit;
        }
        if (strlen($requestBody) > 32768) {
            sendAuthJson(413, ['message' => 'Request body is too large.']);
            exit;
        }

        $payload = json_decode(
            $requestBody,
            false,
            512,
            JSON_THROW_ON_ERROR
        );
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

function researchPaperCharacterLength(string $value): ?int
{
    $length = preg_match_all('/./us', $value, $matches);
    return $length === false ? null : $length;
}

function optionalResearchPaperText(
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

    $length = researchPaperCharacterLength($value);
    if ($length === null || $length > $maxLength) {
        $errors[$field] = $label . ' is too long or contains invalid text.';
        return null;
    }

    return $value;
}

function validateResearchPaperPayload(stdClass $payload): array
{
    $errors = [];
    $title = isset($payload->title) && is_string($payload->title)
        ? trim($payload->title)
        : '';
    $titleLength = researchPaperCharacterLength($title);
    if ($title === '' || $titleLength === null || $titleLength > 255) {
        $errors['title'] = 'Enter a paper title of up to 255 characters.';
    }

    $publicationName = optionalResearchPaperText(
        $payload,
        'publication_name',
        'Publication venue',
        255,
        $errors
    );
    $abstract = optionalResearchPaperText(
        $payload,
        'abstract',
        'Abstract',
        10000,
        $errors
    );
    $doi = optionalResearchPaperText($payload, 'doi', 'DOI', 255, $errors);
    if (
        $doi !== null
        && preg_match('~\A10\.\d{4,9}/\S+\z~i', $doi) !== 1
    ) {
        $errors['doi'] = 'Enter a DOI such as 10.1234/example.paper.';
    }

    $paperUrl = optionalResearchPaperText(
        $payload,
        'paper_url',
        'Paper URL',
        2048,
        $errors
    );
    if ($paperUrl !== null) {
        $urlParts = parse_url($paperUrl);
        if (
            filter_var($paperUrl, FILTER_VALIDATE_URL) === false
            || !is_array($urlParts)
            || !in_array(strtolower((string) ($urlParts['scheme'] ?? '')), ['http', 'https'], true)
            || empty($urlParts['host'])
        ) {
            $errors['paper_url'] = 'Enter a valid HTTP or HTTPS URL.';
        }
    }

    $yearValue = $payload->publication_year ?? null;
    if (
        is_int($yearValue)
        || (is_string($yearValue) && preg_match('/\A\d{4}\z/', $yearValue) === 1)
    ) {
        $publicationYear = (int) $yearValue;
    } else {
        $publicationYear = 0;
    }

    if ($publicationYear < 1900 || $publicationYear > 2100) {
        $errors['publication_year'] = 'Enter a publication year between 1900 and 2100.';
    }

    $authors = [];
    if (!isset($payload->authors) || !is_array($payload->authors)) {
        $errors['authors'] = 'Provide one or more authors.';
    } elseif (count($payload->authors) < 1 || count($payload->authors) > 20) {
        $errors['authors'] = 'A paper must have between 1 and 20 authors.';
    } else {
        foreach ($payload->authors as $author) {
            if (!is_string($author)) {
                $errors['authors'] = 'Each author name must be text.';
                break;
            }

            $author = trim($author);
            $authorLength = researchPaperCharacterLength($author);
            if ($author === '' || $authorLength === null || $authorLength > 150) {
                $errors['authors'] = 'Each author name must contain 1 to 150 characters.';
                break;
            }

            $authors[] = $author;
        }
    }

    if ($errors !== []) {
        return ['errors' => $errors];
    }

    return [
        'data' => [
            'title' => $title,
            'publication_name' => $publicationName,
            'publication_year' => $publicationYear,
            'doi' => $doi,
            'abstract' => $abstract,
            'paper_url' => $paperUrl,
            'authors' => $authors,
        ],
    ];
}

function fetchResearchPaperAuthors(mysqli $mysqli, array &$papers): void
{
    $statement = $mysqli->prepare(
        'SELECT author_name
         FROM research_paper_authors
         WHERE paper_id = ?
         ORDER BY author_order'
    );

    foreach ($papers as &$paper) {
        $paperId = (int) $paper['paper_id'];
        $statement->bind_param('i', $paperId);
        $statement->execute();
        $authorResult = $statement->get_result();
        $paper['authors'] = array_column($authorResult->fetch_all(MYSQLI_ASSOC), 'author_name');
        $authorResult->free();
        $paper['paper_id'] = $paperId;
        $paper['faculty_id'] = (int) $paper['faculty_id'];
        $paper['publication_year'] = (int) $paper['publication_year'];
    }
    unset($paper);

    $statement->close();
}

function insertResearchPaperAuthors(
    mysqli $mysqli,
    int $paperId,
    array $authors
): void {
    $statement = $mysqli->prepare(
        'INSERT INTO research_paper_authors (paper_id, author_order, author_name)
         VALUES (?, ?, ?)'
    );

    foreach ($authors as $index => $authorName) {
        $authorOrder = $index + 1;
        $statement->bind_param('iis', $paperId, $authorOrder, $authorName);
        $statement->execute();
    }

    $statement->close();
}

function researchPaperDuplicateError(mysqli_sql_exception $exception): bool
{
    return (int) $exception->getCode() === 1062;
}
