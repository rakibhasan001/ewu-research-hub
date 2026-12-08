-- Run after 01-07_* and 09_additional_sample_data.sql.
-- This file contains read-only reports and validation test cases.
USE ewu_research_hub;

-- A. Inspect tables.
SHOW TABLES;

-- B. Check users and role profiles.
SELECT user_id, email, role, is_active FROM users;
SELECT * FROM students;
SELECT * FROM faculty;

-- C. Student: find faculty whose assigned domain matches the student's interests.
-- Change 1 to the desired student_id.
SELECT DISTINCT
    faculty_id, faculty_name, department, domain_name
FROM vw_student_faculty_interest_matches
WHERE student_id = 1;

-- D. Student: view applications and faculty responses.
SELECT *
FROM vw_student_application_details
WHERE student_id = 1
ORDER BY applied_at DESC;

-- E. Faculty: see projects and available seats.
SELECT *
FROM vw_project_seat_summary
WHERE faculty_id = 1;

-- F. Faculty: view accepted team members.
SELECT *
FROM vw_project_team_members
WHERE faculty_id = 1;

-- G. Faculty: find interested students in their domains.
SELECT DISTINCT
    student_id, student_no, student_name, domain_name
FROM vw_student_faculty_interest_matches
WHERE faculty_id = 1;

-- H. Inspect application decision history.
SELECT *
FROM application_status_history
WHERE application_id = 1
ORDER BY changed_at;

-- I. Test duplicate application protection.
-- Expected: duplicate-key error because student 1 already applied to project 1.
-- INSERT INTO applications (student_id, project_id)
-- VALUES (1, 1);

-- J. Test invalid role protection.
-- Expected: CHECK constraint error.
-- INSERT INTO users (email, password_hash, role)
-- VALUES ('bad-role@example.local', 'not-a-real-hash', 'TEACHER');

-- K. Test role/profile consistency.
-- Expected: trigger error because user 1 is ADMIN, not STUDENT.
-- INSERT INTO students (user_id, student_no, full_name, department)
-- VALUES (1, 'BAD-001', 'Invalid Profile', 'CSE');

-- L. Test faculty decision through the controlled procedure.
-- Demo faculty user_id = 2. This accepts application 1 if a seat is available.
-- CALL sp_review_application(1, 2, 'ACCEPTED', 'Welcome to the research team.');

-- M. After accepting, inspect available seats and team membership.
-- SELECT * FROM vw_project_seat_summary WHERE project_id = 1;
-- SELECT * FROM vw_project_team_members WHERE project_id = 1;

-- N. Test over-capacity.
-- Accept pending applications through the procedure until capacity is full.
-- A further acceptance must fail with "No available seats".

-- O. Read-only requirement test cases.
-- Each query returns PASS/FAIL and leaves project data unchanged.

-- TC-01: at least six base tables exist (the project currently has eleven).
SELECT 'TC-01 entity tables' AS test_case,
       CASE WHEN COUNT(*) >= 6 THEN 'PASS' ELSE 'FAIL' END AS result
FROM information_schema.tables
WHERE table_schema = DATABASE()
  AND table_type = 'BASE TABLE';

-- TC-02: the schema contains primary keys and foreign-key relationships.
SELECT 'TC-02 primary and foreign keys' AS test_case,
       CASE WHEN
           (SELECT COUNT(*)
            FROM information_schema.table_constraints
            WHERE constraint_schema = DATABASE()
              AND constraint_type = 'PRIMARY KEY') >= 6
           AND
           (SELECT COUNT(*)
            FROM information_schema.table_constraints
            WHERE constraint_schema = DATABASE()
              AND constraint_type = 'FOREIGN KEY') >= 6
       THEN 'PASS' ELSE 'FAIL' END AS result;

-- TC-03: candidate keys/UNIQUE constraints are present.
SELECT 'TC-03 unique constraints' AS test_case,
       CASE WHEN COUNT(*) >= 6 THEN 'PASS' ELSE 'FAIL' END AS result
FROM information_schema.table_constraints
WHERE constraint_schema = DATABASE()
  AND constraint_type = 'UNIQUE';

-- TC-04: CHECK constraints cover role, status, flags, and capacity domains.
SELECT 'TC-04 check constraints' AS test_case,
       CASE WHEN COUNT(*) >= 5 THEN 'PASS' ELSE 'FAIL' END AS result
FROM information_schema.table_constraints
WHERE constraint_schema = DATABASE()
  AND constraint_type = 'CHECK';

-- TC-05: at least one integrity/business-rule trigger exists.
SELECT 'TC-05 triggers' AS test_case,
       CASE WHEN COUNT(*) >= 1 THEN 'PASS' ELSE 'FAIL' END AS result
FROM information_schema.triggers
WHERE trigger_schema = DATABASE();

-- TC-06: the controlled application-review procedure exists.
SELECT 'TC-06 stored procedure' AS test_case,
       CASE WHEN COUNT(*) >= 1 THEN 'PASS' ELSE 'FAIL' END AS result
FROM information_schema.routines
WHERE routine_schema = DATABASE()
  AND routine_type = 'PROCEDURE'
  AND routine_name = 'sp_review_application';

-- TC-07: student/faculty profiles match their account roles.
SELECT 'TC-07 profile-role consistency' AS test_case,
       CASE WHEN NOT EXISTS (
           SELECT 1
           FROM students s
           JOIN users u ON u.user_id = s.user_id
           WHERE u.role <> 'STUDENT'
       ) AND NOT EXISTS (
           SELECT 1
           FROM faculty f
           JOIN users u ON u.user_id = f.user_id
           WHERE u.role <> 'FACULTY'
       )
       THEN 'PASS' ELSE 'FAIL' END AS result;

-- TC-08: current application statuses obey their response-field rules.
SELECT 'TC-08 application response state' AS test_case,
       CASE WHEN NOT EXISTS (
           SELECT 1
           FROM applications a
           WHERE (a.status = 'PENDING'
                  AND (a.reviewed_by_user_id IS NOT NULL
                       OR a.responded_at IS NOT NULL))
              OR (a.status IN ('ACCEPTED', 'REJECTED')
                  AND (a.reviewed_by_user_id IS NULL
                       OR a.responded_at IS NULL))
       )
       THEN 'PASS' ELSE 'FAIL' END AS result;

-- TC-09: accepted students do not exceed any project's team capacity.
SELECT 'TC-09 project team capacity' AS test_case,
       CASE WHEN NOT EXISTS (
           SELECT 1
           FROM research_projects p
           JOIN applications a ON a.project_id = p.project_id
           WHERE a.status = 'ACCEPTED'
           GROUP BY p.project_id, p.team_capacity
           HAVING COUNT(*) > p.team_capacity
       )
       THEN 'PASS' ELSE 'FAIL' END AS result;

-- TC-10: each application has a submission-history entry.
SELECT 'TC-10 application history' AS test_case,
       CASE WHEN NOT EXISTS (
           SELECT 1
           FROM applications a
           WHERE NOT EXISTS (
               SELECT 1
               FROM application_status_history h
               WHERE h.application_id = a.application_id
           )
       )
       THEN 'PASS' ELSE 'FAIL' END AS result;

-- TC-11: key account, profile, project, and application fields are NOT NULL.
SELECT 'TC-11 required columns' AS test_case,
       CASE WHEN NOT EXISTS (
           SELECT 1
           FROM information_schema.columns
           WHERE table_schema = DATABASE()
             AND is_nullable = 'YES'
             AND (
                 (table_name = 'users'
                  AND column_name IN ('email', 'password_hash', 'role'))
                 OR (table_name = 'students'
                     AND column_name IN ('user_id', 'student_no', 'full_name'))
                 OR (table_name = 'faculty'
                     AND column_name IN ('user_id', 'faculty_no', 'full_name'))
                 OR (table_name = 'research_projects'
                     AND column_name IN ('faculty_id', 'title', 'team_capacity'))
                 OR (table_name = 'applications'
                     AND column_name IN ('student_id', 'project_id', 'status'))
             )
       )
       THEN 'PASS' ELSE 'FAIL' END AS result;

-- TC-12: the additive sample-data script inserted all its demo accounts,
-- role profiles, and research projects.
SELECT 'TC-12 additional sample data' AS test_case,
       CASE WHEN
           (SELECT COUNT(*) FROM users
            WHERE email IN (
                'faculty2@ewuresearch.local',
                'faculty3@ewuresearch.local',
                'student3@ewuresearch.local',
                'student4@ewuresearch.local',
                'student5@ewuresearch.local',
                'student6@ewuresearch.local'
            )) = 6
           AND
           (SELECT COUNT(*) FROM faculty
            WHERE faculty_no IN ('FAC-002', 'FAC-003')) = 2
           AND
           (SELECT COUNT(*) FROM students
            WHERE student_no IN (
                '2025-1-60-003',
                '2024-2-10-014',
                '2025-1-50-020',
                '2023-1-70-008'
            )) = 4
           AND
           (SELECT COUNT(*) FROM research_projects
            WHERE title IN (
                'Trustworthy AI for Student Support',
                'Solar Microgrid Performance Study',
                'Data-Driven Public Health Access'
            )) = 3
       THEN 'PASS' ELSE 'FAIL' END AS result;
