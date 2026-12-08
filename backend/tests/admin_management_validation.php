<?php

if (PHP_SAPI !== 'cli') {
    http_response_code(404);
    exit;
}

require __DIR__ . '/../api/admin/_common.php';

function expectAdminValidation(bool $condition, string $message): void
{
    if (!$condition) {
        throw new RuntimeException($message);
    }
}

function decodeAdminTestPayload(string $json): stdClass
{
    $payload = json_decode($json, false, 512, JSON_THROW_ON_ERROR);
    if (!$payload instanceof stdClass) {
        throw new RuntimeException('Admin validation fixture must be a JSON object.');
    }

    return $payload;
}

$validFaculty = decodeAdminTestPayload(
    '{"name":" Dr. Example ","email":"FACULTY@EWU.EXAMPLE",'
    . '"facultyId":"FAC-100","department":"CSE","position":"Professor",'
    . '"domainId":"1",'
    . '"status":"Active","initialPassword":"initial-pass-123"}'
);
$facultyResult = validateFacultyPayload($validFaculty, true);
expectAdminValidation(
    isset($facultyResult['data']),
    'Valid faculty account and profile input was rejected.'
);
expectAdminValidation(
    $facultyResult['data']['name'] === 'Dr. Example'
        && $facultyResult['data']['email'] === 'faculty@ewu.example',
    'Faculty text was not normalized.'
);

$validFacultyUpdate = decodeAdminTestPayload(
    '{"name":"Dr. Example","email":"faculty@ewu.example",'
    . '"facultyId":"FAC-100","department":"CSE","position":"Professor",'
    . '"domainId":"1",'
    . '"status":"Inactive"}'
);
expectAdminValidation(
    isset(validateFacultyPayload($validFacultyUpdate, false)['data']),
    'A valid faculty update was rejected.'
);

$invalidFaculty = decodeAdminTestPayload(
    '{"name":"Faculty","email":"not-an-email","facultyId":"FAC-100",'
    . '"department":"CSE","domainId":"1 OR 1=1","status":"Pending"}'
);
$invalidFacultyResult = validateFacultyPayload($invalidFaculty, true);
expectAdminValidation(
    isset($invalidFacultyResult['errors']['email'])
        && isset($invalidFacultyResult['errors']['status'])
        && isset($invalidFacultyResult['errors']['initialPassword']),
    'Invalid faculty email, domain, status, or initial password was accepted.'
);
expectAdminValidation(
    isset($invalidFacultyResult['errors']['domainId']),
    'An invalid research-domain ID was accepted.'
);

$validDomain = decodeAdminTestPayload(
    '{"name":"  Data Systems  ","description":"Database research.",'
    . '"status":"Active"}'
);
$domainResult = validateDomainPayload($validDomain);
expectAdminValidation(
    isset($domainResult['data'])
        && $domainResult['data']['name'] === 'Data Systems',
    'Valid research-domain input was rejected or not normalized.'
);

$invalidDomain = decodeAdminTestPayload(
    '{"name":"   ","description":4,"status":"Pending"}'
);
$invalidDomainResult = validateDomainPayload($invalidDomain);
expectAdminValidation(
    isset($invalidDomainResult['errors']['name'])
        && isset($invalidDomainResult['errors']['description'])
        && isset($invalidDomainResult['errors']['status']),
    'Invalid research-domain input was accepted.'
);

$validStudent = decodeAdminTestPayload(
    '{"name":"Student Example","email":"STUDENT@EWU.EXAMPLE",'
    . '"studentId":"2026-1-60-100","department":"CSE","batch":"2026",'
    . '"status":"Active","initialPassword":"initial-pass-123"}'
);
$studentResult = validateStudentPayload($validStudent, true);
expectAdminValidation(
    isset($studentResult['data'])
        && $studentResult['data']['email'] === 'student@ewu.example',
    'Valid student account and profile input was rejected.'
);

$validStudentUpdate = decodeAdminTestPayload(
    '{"name":"Student Example","email":"student@ewu.example",'
    . '"studentId":"2026-1-60-100","department":"CSE","batch":"2026",'
    . '"status":"Inactive"}'
);
expectAdminValidation(
    isset(validateStudentPayload($validStudentUpdate, false)['data']),
    'A valid student update was rejected.'
);

$invalidStudent = decodeAdminTestPayload(
    '{"name":"Student","email":"invalid","studentId":"S-100",'
    . '"department":"CSE","status":"Pending"}'
);
$invalidStudentResult = validateStudentPayload($invalidStudent, true);
expectAdminValidation(
    isset($invalidStudentResult['errors']['email'])
        && isset($invalidStudentResult['errors']['status'])
        && isset($invalidStudentResult['errors']['initialPassword']),
    'Invalid student email, status, or initial password was accepted.'
);

$validProject = decodeAdminTestPayload(
    '{"title":"Researcher\\u0027s OR 1=1 -- project",'
    . '"description":"Test project.","facultyId":"1","teamSize":3,'
    . '"domainIds":[1,2],"status":"Active"}'
);
$projectResult = validateProjectPayload($validProject);
expectAdminValidation(
    isset($projectResult['data'])
        && $projectResult['data']['title'] === "Researcher's OR 1=1 -- project",
    'A valid project title containing SQL metacharacters was altered or rejected.'
);

$invalidProject = decodeAdminTestPayload(
    '{"title":" ","description":false,"facultyId":"1 OR 1=1",'
    . '"teamSize":0,"domainIds":[1,1],"status":"Pending"}'
);
$invalidProjectResult = validateProjectPayload($invalidProject);
expectAdminValidation(
    isset($invalidProjectResult['errors']['title'])
        && isset($invalidProjectResult['errors']['facultyId'])
        && isset($invalidProjectResult['errors']['teamSize'])
        && isset($invalidProjectResult['errors']['domainIds'])
        && isset($invalidProjectResult['errors']['status']),
    'Invalid project fields, duplicate domain IDs, or SQL-like IDs were accepted.'
);

$validApplication = decodeAdminTestPayload(
    '{"studentId":"1","projectId":"2","studentMessage":"Please consider me."}'
);
$applicationResult = validateApplicationPayload($validApplication, true);
expectAdminValidation(
    isset($applicationResult['data'])
        && $applicationResult['data']['status'] === 'Pending',
    'A valid new application was rejected or did not default to Pending.'
);

$validApplicationUpdate = decodeAdminTestPayload(
    '{"studentMessage":"Please withdraw my application.","status":"Withdrawn"}'
);
expectAdminValidation(
    isset(validateApplicationPayload($validApplicationUpdate, false)['data']),
    'A valid pending-application withdrawal was rejected.'
);

$invalidApplicationUpdate = decodeAdminTestPayload(
    '{"status":"Accepted"}'
);
$invalidApplicationResult = validateApplicationPayload(
    $invalidApplicationUpdate,
    false
);
expectAdminValidation(
    isset($invalidApplicationResult['errors']['status']),
    'An administrator was allowed to set a faculty-owned decision status.'
);

echo "Admin management validation tests passed (13).\n";
