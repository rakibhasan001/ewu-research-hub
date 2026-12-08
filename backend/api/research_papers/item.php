<?php

require __DIR__ . '/_common.php';

configureAuthCors(['GET', 'PUT', 'DELETE']);

$method = $_SERVER['REQUEST_METHOD'] ?? '';
if (!in_array($method, ['GET', 'PUT', 'DELETE'], true)) {
    header('Allow: GET, PUT, DELETE, OPTIONS');
    sendAuthJson(405, ['message' => 'GET, PUT, or DELETE is required.']);
    exit;
}

$paperId = filter_var(
    $_GET['id'] ?? null,
    FILTER_VALIDATE_INT,
    ['options' => ['min_range' => 1]]
);
if ($paperId === false) {
    sendAuthJson(400, ['message' => 'A valid paper ID is required.']);
    exit;
}
$paperId = (int) $paperId;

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
                 WHERE p.paper_id = ? AND p.faculty_id = ?
                 LIMIT 1'
            );
            $facultyId = $actor['faculty_id'];
            $statement->bind_param('ii', $paperId, $facultyId);
        } else {
            $statement = $mysqli->prepare(
                'SELECT p.paper_id, p.faculty_id, f.full_name AS faculty_name,
                        p.title, p.publication_name, p.publication_year, p.doi,
                        p.abstract, p.paper_url, p.created_at, p.updated_at
                 FROM research_papers p
                 JOIN faculty f ON f.faculty_id = p.faculty_id
                 WHERE p.paper_id = ?
                 LIMIT 1'
            );
            $statement->bind_param('i', $paperId);
        }

        $statement->execute();
        $result = $statement->get_result();
        $paper = $result->fetch_assoc();
        $statement->close();

        if (!$paper) {
            sendAuthJson(404, ['message' => 'Research paper was not found.']);
            exit;
        }

        $papers = [$paper];
        fetchResearchPaperAuthors($mysqli, $papers);
        sendAuthJson(200, ['paper' => $papers[0]]);
        exit;
    }

    requireResearchPaperWriter($actor);
    $facultyId = $actor['faculty_id'];
    $ownerStatement = $mysqli->prepare(
        'SELECT paper_id FROM research_papers
         WHERE paper_id = ? AND faculty_id = ?
         LIMIT 1'
    );
    $ownerStatement->bind_param('ii', $paperId, $facultyId);
    $ownerStatement->execute();
    $ownerResult = $ownerStatement->get_result();
    $ownedPaper = $ownerResult->fetch_assoc();
    $ownerStatement->close();

    if (!$ownedPaper) {
        sendAuthJson(404, ['message' => 'Research paper was not found.']);
        exit;
    }

    if ($method === 'DELETE') {
        $statement = $mysqli->prepare(
            'DELETE FROM research_papers
             WHERE paper_id = ? AND faculty_id = ?'
        );
        $statement->bind_param('ii', $paperId, $facultyId);
        $statement->execute();
        $statement->close();

        sendAuthJson(200, [
            'deleted' => true,
            'paper_id' => $paperId,
        ]);
        exit;
    }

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
    $statement = $mysqli->prepare(
        'UPDATE research_papers
         SET title = ?, publication_name = ?, publication_year = ?,
             doi = ?, abstract = ?, paper_url = ?
         WHERE paper_id = ? AND faculty_id = ?'
    );
    $statement->bind_param(
        'ssisssii',
        $paper['title'],
        $paper['publication_name'],
        $paper['publication_year'],
        $paper['doi'],
        $paper['abstract'],
        $paper['paper_url'],
        $paperId,
        $facultyId
    );

    $mysqli->begin_transaction();
    $transactionStarted = true;
    $statement->execute();
    $statement->close();

    $authorDeleteStatement = $mysqli->prepare(
        'DELETE FROM research_paper_authors WHERE paper_id = ?'
    );
    $authorDeleteStatement->bind_param('i', $paperId);
    $authorDeleteStatement->execute();
    $authorDeleteStatement->close();
    insertResearchPaperAuthors($mysqli, $paperId, $paper['authors']);

    $mysqli->commit();
    $transactionStarted = false;

    sendAuthJson(200, [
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
    sendAuthJson(500, ['message' => 'Unable to process the research paper request.']);
} catch (RuntimeException $exception) {
    error_log('EWU ResearchHub paper service unavailable: ' . $exception->getMessage());
    sendAuthJson(503, ['message' => 'Research paper service is unavailable.']);
}
