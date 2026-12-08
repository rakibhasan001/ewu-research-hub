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
        sendAuthJson(200, ['students' => fetchAdminStudents($mysqli)]);
        exit;
    }

    $validation = validateStudentPayload(readAdminJson(), true);
    if (isset($validation['errors'])) {
        sendAuthJson(422, [
            'message' => 'Please correct the student details.',
            'errors' => $validation['errors'],
        ]);
        exit;
    }
    $student = $validation['data'];
    $passwordHash = password_hash($student['initial_password'], PASSWORD_DEFAULT);
    if (!is_string($passwordHash)) {
        throw new RuntimeException('Unable to hash the initial student password.');
    }

    $mysqli->begin_transaction();
    $transactionStarted = true;

    $userStatement = $mysqli->prepare(
        'INSERT INTO users (email, password_hash, role, is_active)
         VALUES (?, ?, \'STUDENT\', ?)'
    );
    $userStatement->bind_param(
        'ssi',
        $student['email'],
        $passwordHash,
        $student['is_active']
    );
    $userStatement->execute();
    $userId = (int) $mysqli->insert_id;
    $userStatement->close();

    $profileStatement = $mysqli->prepare(
        'INSERT INTO students (user_id, student_no, full_name, department, batch)
         VALUES (?, ?, ?, ?, ?)'
    );
    $profileStatement->bind_param(
        'issss',
        $userId,
        $student['student_id'],
        $student['name'],
        $student['department'],
        $student['batch']
    );
    $profileStatement->execute();
    $studentId = (int) $mysqli->insert_id;
    $profileStatement->close();

    writeAdminAuditLog(
        $mysqli,
        $actor['user_id'],
        'CREATE',
        'student',
        $studentId,
        ['label' => $student['name']]
    );
    $mysqli->commit();
    $transactionStarted = false;

    $records = fetchAdminStudents($mysqli, $studentId);
    sendAuthJson(201, ['student' => $records[0]]);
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

    error_log('EWU ResearchHub student creation failed: ' . $exception->getMessage());
    sendAuthJson(500, ['message' => 'Unable to save student details.']);
} catch (RuntimeException $exception) {
    if ($transactionStarted) {
        $mysqli->rollback();
    }
    error_log('EWU ResearchHub student service failed: ' . $exception->getMessage());
    sendAuthJson(503, ['message' => 'Student management is unavailable.']);
}
