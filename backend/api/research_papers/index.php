<?php

require __DIR__ . '/_common.php';

configureAuthCors(['GET', 'POST']);

$method = $_SERVER['REQUEST_METHOD'] ?? '';
if (!in_array($method, ['GET', 'POST'], true)) {
    header('Allow: GET, POST, OPTIONS');
    sendAuthJson(405, ['message' => 'GET or POST is required.']);
    exit;
}

$transactionStarted = false;

try {
    require __DIR__ . '/../../config/db_connect_mysqli.php';
    $actor = authenticateResearchPaperUser($mysqli);

    if ($method === 'GET') {
        if ($actor['role'] === 'FACULTY') {
            $statement = $mysqli->prepare(
                'SELECT p.paper_id, p.faculty_id, f.full_name AS faculty_name,
                        p.title, p.publication_name, p.publication_year, p.doi,
                        p.abstract, p.paper_url, p.created_at, p.updated_at
                 FROM research_papers p
                 JOIN faculty f ON f.faculty_id = p.faculty_id
                 WHERE p.faculty_id = ?
                 ORDER BY p.publication_year DESC, p.title ASC'
            );
            $facultyId = $actor['faculty_id'];
            $statement->bind_param('i', $facultyId);
        } else {
            $statement = $mysqli->prepare(
                'SELECT p.paper_id, p.faculty_id, f.full_name AS faculty_name,
                        p.title, p.publication_name, p.publication_year, p.doi,
                        p.abstract, p.paper_url, p.created_at, p.updated_at
                 FROM research_papers p
                 JOIN faculty f ON f.faculty_id = p.faculty_id
                 ORDER BY p.publication_year DESC, p.title ASC'
            );
        }

        $statement->execute();
        $result = $statement->get_result();
        $papers = $result->fetch_all(MYSQLI_ASSOC);
        $statement->close();
        fetchResearchPaperAuthors($mysqli, $papers);

        sendAuthJson(200, ['papers' => $papers]);
        exit;
    }

    requireResearchPaperWriter($actor);
    $payload = readResearchPaperJson();
    $validation = validateResearchPaperPayload($payload);
    if (isset($validation['errors'])) {
        sendAuthJson(422, [
            'message' => 'Please correct the paper details.',
            'errors' => $validation['errors'],
        ]);
        exit;
    }

    $paper = $validation['data'];
    $facultyId = $actor['faculty_id'];
    $statement = $mysqli->prepare(
        'INSERT INTO research_papers (
            faculty_id, title, publication_name, publication_year,
            doi, abstract, paper_url
         ) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    $statement->bind_param(
        'ississs',
        $facultyId,
        $paper['title'],
        $paper['publication_name'],
        $paper['publication_year'],
        $paper['doi'],
        $paper['abstract'],
        $paper['paper_url']
    );

    $mysqli->begin_transaction();
    $transactionStarted = true;
    $statement->execute();
    $paperId = (int) $mysqli->insert_id;
    $statement->close();
    insertResearchPaperAuthors($mysqli, $paperId, $paper['authors']);
    $mysqli->commit();
    $transactionStarted = false;

    sendAuthJson(201, [
        'paper' => [
            'paper_id' => $paperId,
            'faculty_id' => $facultyId,
            'faculty_name' => $_SESSION['auth_user']['name'] ?? null,
            'title' => $paper['title'],
            'publication_name' => $paper['publication_name'],
            'publication_year' => $paper['publication_year'],
            'doi' => $paper['doi'],
            'abstract' => $paper['abstract'],
            'paper_url' => $paper['paper_url'],
            'authors' => $paper['authors'],
        ],
    ]);
} catch (mysqli_sql_exception $exception) {
    if ($transactionStarted) {
        $mysqli->rollback();
    }

    if (researchPaperDuplicateError($exception)) {
        sendAuthJson(409, ['message' => 'A paper with that DOI already exists.']);
        exit;
    }

    error_log('EWU ResearchHub paper request failed: ' . $exception->getMessage());
    sendAuthJson(500, ['message' => 'Unable to save research paper details.']);
} catch (RuntimeException $exception) {
    error_log('EWU ResearchHub paper service unavailable: ' . $exception->getMessage());
    sendAuthJson(503, ['message' => 'Research paper service is unavailable.']);
}
