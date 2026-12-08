<?php

require __DIR__ . '/../../config/auth_helpers.php';

configureAuthCors(['GET']);
requireAuthMethod('GET');

function splitFacultyText($value): array
{
    if (!is_string($value) || trim($value) === '') {
        return [];
    }

    $lines = preg_split('/\R/u', trim($value));
    if ($lines === false) {
        return [];
    }

    return array_values(array_filter(
        array_map('trim', $lines),
        static function (string $line): bool {
            return $line !== '';
        }
    ));
}

function safeFacultyImageUrl($value): ?string
{
    if (!is_string($value) || $value === '') {
        return null;
    }

    $parts = parse_url($value);
    if (
        !is_array($parts)
        || ($parts['scheme'] ?? '') !== 'https'
        || ($parts['host'] ?? '') !== 'www.ewubd.edu'
    ) {
        return null;
    }

    return $value;
}

$sourcePath = dirname(__DIR__, 3)
    . DIRECTORY_SEPARATOR . 'frontend'
    . DIRECTORY_SEPARATOR . 'backend'
    . DIRECTORY_SEPARATOR . 'data'
    . DIRECTORY_SEPARATOR . 'ewu-cse-faculty-details (1).json';
$imageMapPath = dirname(__DIR__, 2)
    . DIRECTORY_SEPARATOR . 'data'
    . DIRECTORY_SEPARATOR . 'faculty_images.json';
$requestedSlug = $_GET['slug'] ?? null;

if (
    $requestedSlug !== null
    && (
        !is_string($requestedSlug)
        || preg_match('/\A[a-zA-Z0-9._-]{1,120}\z/', $requestedSlug) !== 1
        || $requestedSlug === '.'
        || $requestedSlug === '..'
    )
) {
    sendAuthJson(400, ['message' => 'A valid faculty slug is required.']);
    exit;
}

if (!is_readable($sourcePath)) {
    error_log('EWU ResearchHub faculty source JSON is not readable.');
    sendAuthJson(503, ['message' => 'Faculty directory data is unavailable.']);
    exit;
}

try {
    $sourceContents = file_get_contents($sourcePath);
    if ($sourceContents === false) {
        throw new RuntimeException('Unable to read faculty source JSON.');
    }

    $sourceRecords = json_decode($sourceContents, true, 512, JSON_THROW_ON_ERROR);
    if (!is_array($sourceRecords)) {
        throw new RuntimeException('Faculty source JSON must contain an array.');
    }

    $imageRecords = [];
    if (is_readable($imageMapPath)) {
        $imageContents = file_get_contents($imageMapPath);
        if ($imageContents === false) {
            throw new RuntimeException('Unable to read faculty image mapping.');
        }

        $decodedImageRecords = json_decode($imageContents, true, 512, JSON_THROW_ON_ERROR);
        if (is_array($decodedImageRecords)) {
            foreach ($decodedImageRecords as $imageRecord) {
                if (
                    is_array($imageRecord)
                    && isset($imageRecord['profileUrl'])
                    && is_string($imageRecord['profileUrl'])
                ) {
                    $imageRecords[$imageRecord['profileUrl']] = [
                        'imageUrl' => safeFacultyImageUrl($imageRecord['imageUrl'] ?? null),
                        'designation' => $imageRecord['designation'] ?? null,
                        'department' => $imageRecord['department'] ?? null,
                    ];
                }
            }
        }
    }

    $faculties = [];
    $seenEmails = [];
    foreach ($sourceRecords as $record) {
        if (!is_array($record)) {
            continue;
        }

        $name = $record['name'] ?? null;
        $email = $record['email'] ?? null;
        $sourceProfileUrl = $record['profileUrl'] ?? null;
        $profileUrlParts = is_string($sourceProfileUrl)
            ? parse_url($sourceProfileUrl)
            : false;
        if (
            !is_string($name)
            || trim($name) === ''
            || !is_string($email)
            || filter_var($email, FILTER_VALIDATE_EMAIL) === false
            || !is_string($sourceProfileUrl)
            || !is_array($profileUrlParts)
            || ($profileUrlParts['scheme'] ?? '') !== 'https'
            || ($profileUrlParts['host'] ?? '') !== 'www.ewubd.edu'
        ) {
            continue;
        }

        $emailKey = strtolower($email);
        if (isset($seenEmails[$emailKey])) {
            continue;
        }
        $seenEmails[$emailKey] = true;

        $profilePath = parse_url($sourceProfileUrl, PHP_URL_PATH);
        $slug = is_string($profilePath)
            ? basename(rtrim($profilePath, '/'))
            : '';
        if (
            $slug === ''
            || $slug === '.'
            || $slug === '..'
            || preg_match('/\A[a-zA-Z0-9._-]{1,120}\z/', $slug) !== 1
        ) {
            continue;
        }

        $imageDetails = $imageRecords[$sourceProfileUrl] ?? [];
        $faculty = [
            'slug' => $slug,
            'name' => trim($name),
            'designation' => is_string($imageDetails['designation'] ?? null)
                ? trim($imageDetails['designation'])
                : null,
            'department' => is_string($imageDetails['department'] ?? null)
                ? trim($imageDetails['department'])
                : null,
            'email' => $email,
            'profileUrl' => '/faculty/' . rawurlencode($slug),
            'sourceProfileUrl' => $sourceProfileUrl,
            'imageUrl' => $imageDetails['imageUrl'] ?? null,
            'researchInterest' => splitFacultyText($record['researchInterest'] ?? null),
        ];

        if ($requestedSlug === null) {
            $faculties[] = $faculty;
            continue;
        }

        if ($faculty['slug'] === $requestedSlug) {
            $faculty['academicBackground'] = splitFacultyText(
                $record['academicBackground'] ?? null
            );
            $faculty['biography'] = is_string($record['biography'] ?? null)
                ? trim($record['biography'])
                : '';
            $faculty['professionalExperience'] = splitFacultyText(
                $record['professionalExperience'] ?? null
            );
            $faculty['selectedPublications'] = array_slice(
                splitFacultyText($record['selectedPublications'] ?? null),
                0,
                30
            );
            $faculty['awards'] = splitFacultyText($record['awards'] ?? null);
            sendAuthJson(200, ['faculty' => $faculty]);
            exit;
        }
    }

    if ($requestedSlug !== null) {
        sendAuthJson(404, ['message' => 'Faculty profile was not found.']);
        exit;
    }

    sendAuthJson(200, ['faculties' => $faculties]);
} catch (JsonException $exception) {
    error_log('EWU ResearchHub faculty JSON decoding failed: ' . $exception->getMessage());
    sendAuthJson(500, ['message' => 'Faculty directory data is invalid.']);
} catch (RuntimeException $exception) {
    error_log('EWU ResearchHub faculty directory failed: ' . $exception->getMessage());
    sendAuthJson(503, ['message' => 'Faculty directory data is unavailable.']);
}
