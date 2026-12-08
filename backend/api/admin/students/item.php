<?php

require __DIR__ . '/../_common.php';

configureAuthCors(['GET', 'PUT', 'DELETE']);

$method = $_SERVER['REQUEST_METHOD'] ?? '';
if (!in_array($method, ['GET', 'PUT', 'DELETE'], true)) {
    header('Allow: GET, PUT, DELETE, OPTIONS');
    sendAuthJson(405, ['message' => 'GET, PUT, or DELETE is required.']);
    exit;
}

$studentId = adminRecordId();
$transactionStarted = false;

try {
    require __DIR__ . '/../../../config/db_connect_mysqli.php';
    $actor = authenticateAdminUser($mysqli);

    $lookupStatement = $mysqli->prepare(
        'SELECT s.user_id, u.is_active, s.full_name
         FROM students s
         JOIN users u ON u.user_id = s.user_id
         WHERE s.student_id = ?
         LIMIT 1'
    );
    $lookupStatement->bind_param('i', $studentId);
    $lookupStatement->execute();
    $studentRow = $lookupStatement->get_result()->fetch_assoc();
    $lookupStatement->close();

    if (!$studentRow) {
        sendAuthJson(404, ['message' => 'Student was not found.']);
        exit;
    }

    if ($method === 'GET') {
        $records = fetchAdminStudents($mysqli, $studentId);
        sendAuthJson(200, ['student' => $records[0]]);
        exit;
    }

    $userId = (int) $studentRow['user_id'];
    if ($method === 'DELETE') {
        if ((int) $studentRow['is_active'] === 1) {
            $mysqli->begin_transaction();
            $transactionStarted = true;
            $statement = $mysqli->prepare(
                'UPDATE users SET is_active = 0 WHERE user_id = ?'
            );
            $statement->bind_param('i', $userId);
            $statement->execute();
            $statement->close();
            writeAdminAuditLog(
                $mysqli,
                $actor['user_id'],
                'DEACTIVATE',
                'student',
                $studentId,
                ['label' => $studentRow['full_name']]
            );
            $mysqli->commit();
            $transactionStarted = false;
        }

        sendAuthJson(200, ['deactivated' => true, 'student_id' => $studentId]);
        exit;
    }

    $validation = validateStudentPayload(readAdminJson(), false);
    if (isset($validation['errors'])) {
        sendAuthJson(422, [
            'message' => 'Please correct the student details.',
            'errors' => $validation['errors'],
        ]);
        exit;
    }
    $student = $validation['data'];

    $mysqli->begin_transaction();
    $transactionStarted = true;
    $userStatement = $mysqli->prepare(
        'UPDATE users SET email = ?, is_active = ? WHERE user_id = ?'
    );
    $userStatement->bind_param(
        'sii',
        $student['email'],
        $student['is_active'],
        $userId
    );
    $userStatement->execute();
    $userStatement->close();

    $profileStatement = $mysqli->prepare(
        'UPDATE students
         SET student_no = ?, full_name = ?, department = ?, batch = ?
         WHERE student_id = ?'
    );
    $profileStatement->bind_param(
        'ssssi',
        $student['student_id'],
        $student['name'],
        $student['department'],
        $student['batch'],
        $studentId
    );
    $profileStatement->execute();
    $profileStatement->close();
    writeAdminAuditLog(
        $mysqli,
        $actor['user_id'],
        'UPDATE',
        'student',
        $studentId,
        ['label' => $student['name']]
    );
    $mysqli->commit();
    $transactionStarted = false;

    $records = fetchAdminStudents($mysqli, $studentId);
    sendAuthJson(200, ['student' => $records[0]]);
} catch (mysqli_sql_exception $exception) {
    if ($transactionStarted) {
        $mysqli->rollback();
    }

    if (adminDuplicateError($exception)) {
        sendAuthJson(409, [
            'message' => 'That email address or student ID is already in use.',
        ]);
        exit;
    }

    error_log('EWU ResearchHub student update failed: ' . $exception->getMessage());
    sendAuthJson(500, ['message' => 'Unable to process student details.']);
} catch (RuntimeException $exception) {
    if ($transactionStarted) {
        $mysqli->rollback();
    }
    error_log('EWU ResearchHub student service failed: ' . $exception->getMessage());
    sendAuthJson(503, ['message' => 'Student management is unavailable.']);
}
