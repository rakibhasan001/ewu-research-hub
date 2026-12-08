-- Additive, repeatable demonstration data.
-- Run after the 01-07_* database setup scripts. This script only inserts rows; it does not
-- update or delete existing data, and it does not create or alter tables.
-- All demo accounts use the documented sample password "password".
-- Replace these hashes and credentials before any non-demo deployment.
USE ewu_research_hub;

START TRANSACTION;

INSERT IGNORE INTO users (email, password_hash, role, is_active) VALUES
('faculty2@ewuresearch.local',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
 'FACULTY', 1),
('faculty3@ewuresearch.local',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
 'FACULTY', 1),
('student3@ewuresearch.local',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
 'STUDENT', 1),
('student4@ewuresearch.local',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
 'STUDENT', 1),
('student5@ewuresearch.local',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
 'STUDENT', 1),
('student6@ewuresearch.local',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
 'STUDENT', 1);

INSERT INTO faculty
    (user_id, faculty_no, full_name, department, designation)
SELECT u.user_id, 'FAC-002', 'Dr. Ayesha Sultana',
       'Computer Science and Engineering', 'Associate Professor'
FROM users u
WHERE u.email = 'faculty2@ewuresearch.local'
  AND u.role = 'FACULTY'
  AND NOT EXISTS (
      SELECT 1 FROM faculty f
      WHERE f.user_id = u.user_id OR f.faculty_no = 'FAC-002'
  );

INSERT INTO faculty
    (user_id, faculty_no, full_name, department, designation)
SELECT u.user_id, 'FAC-003', 'Dr. Imran Hossain',
       'Electrical and Electronic Engineering', 'Assistant Professor'
FROM users u
WHERE u.email = 'faculty3@ewuresearch.local'
  AND u.role = 'FACULTY'
  AND NOT EXISTS (
      SELECT 1 FROM faculty f
      WHERE f.user_id = u.user_id OR f.faculty_no = 'FAC-003'
  );

INSERT INTO students (user_id, student_no, full_name, department, batch)
SELECT u.user_id, '2025-1-60-003', 'Maliha Noor',
       'Computer Science and Engineering', '2025'
FROM users u
WHERE u.email = 'student3@ewuresearch.local'
  AND u.role = 'STUDENT'
  AND NOT EXISTS (
      SELECT 1 FROM students s
      WHERE s.user_id = u.user_id OR s.student_no = '2025-1-60-003'
  );

INSERT INTO students (user_id, student_no, full_name, department, batch)
SELECT u.user_id, '2024-2-10-014', 'Tahmid Rahman',
       'Business Administration', '2024'
FROM users u
WHERE u.email = 'student4@ewuresearch.local'
  AND u.role = 'STUDENT'
  AND NOT EXISTS (
      SELECT 1 FROM students s
      WHERE s.user_id = u.user_id OR s.student_no = '2024-2-10-014'
  );

INSERT INTO students (user_id, student_no, full_name, department, batch)
SELECT u.user_id, '2025-1-50-020', 'Farzana Akter',
       'Electrical and Electronic Engineering', '2025'
FROM users u
WHERE u.email = 'student5@ewuresearch.local'
  AND u.role = 'STUDENT'
  AND NOT EXISTS (
      SELECT 1 FROM students s
      WHERE s.user_id = u.user_id OR s.student_no = '2025-1-50-020'
  );

INSERT INTO students (user_id, student_no, full_name, department, batch)
SELECT u.user_id, '2023-1-70-008', 'Sakib Chowdhury',
       'Economics', '2023'
FROM users u
WHERE u.email = 'student6@ewuresearch.local'
  AND u.role = 'STUDENT'
  AND NOT EXISTS (
      SELECT 1 FROM students s
      WHERE s.user_id = u.user_id OR s.student_no = '2023-1-70-008'
  );

INSERT INTO research_domains
    (domain_name, description, created_by_user_id, is_active)
SELECT 'Human-Centered AI',
       'Responsible AI systems designed around human needs and oversight.',
       u.user_id, 1
FROM users u
WHERE u.email = 'faculty2@ewuresearch.local'
  AND u.role = 'FACULTY'
  AND u.is_active = 1
  AND NOT EXISTS (
      SELECT 1 FROM research_domains d
      WHERE d.domain_name = 'Human-Centered AI'
  );

INSERT INTO research_domains
    (domain_name, description, created_by_user_id, is_active)
SELECT 'Renewable Energy Systems',
       'Research into reliable, efficient, and sustainable energy systems.',
       u.user_id, 1
FROM users u
WHERE u.email = 'faculty3@ewuresearch.local'
  AND u.role = 'FACULTY'
  AND u.is_active = 1
  AND NOT EXISTS (
      SELECT 1 FROM research_domains d
      WHERE d.domain_name = 'Renewable Energy Systems'
  );

INSERT INTO research_domains
    (domain_name, description, created_by_user_id, is_active)
SELECT 'Public Health Analytics',
       'Data-informed approaches to equitable health access and outcomes.',
       u.user_id, 1
FROM users u
WHERE u.email = 'faculty2@ewuresearch.local'
  AND u.role = 'FACULTY'
  AND u.is_active = 1
  AND NOT EXISTS (
      SELECT 1 FROM research_domains d
      WHERE d.domain_name = 'Public Health Analytics'
  );

INSERT INTO research_domains
    (domain_name, description, created_by_user_id, is_active)
SELECT 'Entrepreneurship and Innovation',
       'Research into inclusive entrepreneurship and responsible innovation.',
       u.user_id, 1
FROM users u
WHERE u.email = 'faculty2@ewuresearch.local'
  AND u.role = 'FACULTY'
  AND u.is_active = 1
  AND NOT EXISTS (
      SELECT 1 FROM research_domains d
      WHERE d.domain_name = 'Entrepreneurship and Innovation'
  );

INSERT IGNORE INTO faculty_domains (faculty_id, domain_id)
SELECT f.faculty_id, d.domain_id
FROM faculty f
JOIN users u ON u.user_id = f.user_id
JOIN research_domains d
  ON d.domain_name = 'Human-Centered AI'
WHERE u.email = 'faculty2@ewuresearch.local';

INSERT IGNORE INTO faculty_domains (faculty_id, domain_id)
SELECT f.faculty_id, d.domain_id
FROM faculty f
JOIN users u ON u.user_id = f.user_id
JOIN research_domains d
  ON d.domain_name = 'Renewable Energy Systems'
WHERE u.email = 'faculty3@ewuresearch.local';

INSERT INTO student_interests (student_id, domain_id)
SELECT s.student_id, d.domain_id
FROM students s
JOIN users u ON u.user_id = s.user_id
JOIN research_domains d ON d.domain_name = 'Human-Centered AI'
WHERE u.email = 'student3@ewuresearch.local'
  AND NOT EXISTS (
      SELECT 1 FROM student_interests si
      WHERE si.student_id = s.student_id AND si.domain_id = d.domain_id
  );

INSERT INTO student_interests (student_id, domain_id)
SELECT s.student_id, d.domain_id
FROM students s
JOIN users u ON u.user_id = s.user_id
JOIN research_domains d ON d.domain_name = 'Public Health Analytics'
WHERE u.email = 'student3@ewuresearch.local'
  AND NOT EXISTS (
      SELECT 1 FROM student_interests si
      WHERE si.student_id = s.student_id AND si.domain_id = d.domain_id
  );

INSERT INTO student_interests (student_id, domain_id)
SELECT s.student_id, d.domain_id
FROM students s
JOIN users u ON u.user_id = s.user_id
JOIN research_domains d ON d.domain_name = 'Entrepreneurship and Innovation'
WHERE u.email = 'student4@ewuresearch.local'
  AND NOT EXISTS (
      SELECT 1 FROM student_interests si
      WHERE si.student_id = s.student_id AND si.domain_id = d.domain_id
  );

INSERT INTO student_interests (student_id, domain_id)
SELECT s.student_id, d.domain_id
FROM students s
JOIN users u ON u.user_id = s.user_id
JOIN research_domains d ON d.domain_name = 'Renewable Energy Systems'
WHERE u.email = 'student5@ewuresearch.local'
  AND NOT EXISTS (
      SELECT 1 FROM student_interests si
      WHERE si.student_id = s.student_id AND si.domain_id = d.domain_id
  );

INSERT INTO student_interests (student_id, domain_id)
SELECT s.student_id, d.domain_id
FROM students s
JOIN users u ON u.user_id = s.user_id
JOIN research_domains d ON d.domain_name = 'Public Health Analytics'
WHERE u.email = 'student6@ewuresearch.local'
  AND NOT EXISTS (
      SELECT 1 FROM student_interests si
      WHERE si.student_id = s.student_id AND si.domain_id = d.domain_id
  );

INSERT INTO research_projects
    (faculty_id, title, description, team_capacity, is_active)
SELECT f.faculty_id, 'Trustworthy AI for Student Support',
       'Evaluate responsible AI tools for accessible student services.',
       3, 1
FROM faculty f
JOIN users u ON u.user_id = f.user_id
WHERE u.email = 'faculty2@ewuresearch.local'
  AND NOT EXISTS (
      SELECT 1 FROM research_projects p
      WHERE p.faculty_id = f.faculty_id
        AND p.title = 'Trustworthy AI for Student Support'
  );

INSERT INTO research_projects
    (faculty_id, title, description, team_capacity, is_active)
SELECT f.faculty_id, 'Solar Microgrid Performance Study',
       'Assess operational performance and reliability of campus-scale microgrids.',
       2, 1
FROM faculty f
JOIN users u ON u.user_id = f.user_id
WHERE u.email = 'faculty3@ewuresearch.local'
  AND NOT EXISTS (
      SELECT 1 FROM research_projects p
      WHERE p.faculty_id = f.faculty_id
        AND p.title = 'Solar Microgrid Performance Study'
  );

INSERT INTO research_projects
    (faculty_id, title, description, team_capacity, is_active)
SELECT f.faculty_id, 'Data-Driven Public Health Access',
       'Study patterns in access to community health services using aggregate data.',
       2, 1
FROM faculty f
JOIN users u ON u.user_id = f.user_id
WHERE u.email = 'faculty2@ewuresearch.local'
  AND NOT EXISTS (
      SELECT 1 FROM research_projects p
      WHERE p.faculty_id = f.faculty_id
        AND p.title = 'Data-Driven Public Health Access'
  );

INSERT IGNORE INTO project_domains (project_id, domain_id)
SELECT p.project_id, d.domain_id
FROM research_projects p
JOIN faculty f ON f.faculty_id = p.faculty_id
JOIN users u ON u.user_id = f.user_id
JOIN research_domains d ON d.domain_name = 'Human-Centered AI'
WHERE u.email = 'faculty2@ewuresearch.local'
  AND p.title = 'Trustworthy AI for Student Support';

INSERT IGNORE INTO project_domains (project_id, domain_id)
SELECT p.project_id, d.domain_id
FROM research_projects p
JOIN faculty f ON f.faculty_id = p.faculty_id
JOIN users u ON u.user_id = f.user_id
JOIN research_domains d ON d.domain_name = 'Renewable Energy Systems'
WHERE u.email = 'faculty3@ewuresearch.local'
  AND p.title = 'Solar Microgrid Performance Study';

INSERT IGNORE INTO project_domains (project_id, domain_id)
SELECT p.project_id, d.domain_id
FROM research_projects p
JOIN faculty f ON f.faculty_id = p.faculty_id
JOIN users u ON u.user_id = f.user_id
JOIN research_domains d ON d.domain_name = 'Public Health Analytics'
WHERE u.email = 'faculty2@ewuresearch.local'
  AND p.title = 'Data-Driven Public Health Access';

INSERT INTO applications (student_id, project_id, status, student_message)
SELECT s.student_id, p.project_id, 'PENDING',
       'I am interested in contributing to this research project.'
FROM students s
JOIN users u ON u.user_id = s.user_id
CROSS JOIN faculty f
JOIN users fu ON fu.user_id = f.user_id
JOIN research_projects p ON p.faculty_id = f.faculty_id
WHERE u.email = 'student3@ewuresearch.local'
  AND fu.email = 'faculty2@ewuresearch.local'
  AND p.title = 'Trustworthy AI for Student Support'
  AND NOT EXISTS (
      SELECT 1 FROM applications a
      WHERE a.student_id = s.student_id AND a.project_id = p.project_id
  );

INSERT INTO applications (student_id, project_id, status, student_message)
SELECT s.student_id, p.project_id, 'PENDING',
       'I would like to assist with the energy systems analysis.'
FROM students s
JOIN users u ON u.user_id = s.user_id
CROSS JOIN faculty f
JOIN users fu ON fu.user_id = f.user_id
JOIN research_projects p ON p.faculty_id = f.faculty_id
WHERE u.email = 'student5@ewuresearch.local'
  AND fu.email = 'faculty3@ewuresearch.local'
  AND p.title = 'Solar Microgrid Performance Study'
  AND NOT EXISTS (
      SELECT 1 FROM applications a
      WHERE a.student_id = s.student_id AND a.project_id = p.project_id
  );

INSERT INTO applications (student_id, project_id, status, student_message)
SELECT s.student_id, p.project_id, 'PENDING',
       'I am interested in research on equitable health access.'
FROM students s
JOIN users u ON u.user_id = s.user_id
CROSS JOIN faculty f
JOIN users fu ON fu.user_id = f.user_id
JOIN research_projects p ON p.faculty_id = f.faculty_id
WHERE u.email = 'student6@ewuresearch.local'
  AND fu.email = 'faculty2@ewuresearch.local'
  AND p.title = 'Data-Driven Public Health Access'
  AND NOT EXISTS (
      SELECT 1 FROM applications a
      WHERE a.student_id = s.student_id AND a.project_id = p.project_id
  );

COMMIT;

-- This seed intentionally adds only pending applications. Use
-- sp_review_application to create decisions and their corresponding history.
