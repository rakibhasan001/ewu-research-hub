-- DEMONSTRATION DATA ONLY.
-- The sample password hash below is a commonly used bcrypt hash for the
-- password "password". It is intentionally weak and MUST NOT be used in
-- production. Generate real hashes in PHP with password_hash().
USE ewu_research_hub;

INSERT INTO users (user_id, email, password_hash, role, is_active) VALUES
(1, 'admin@ewuresearch.local',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
 'ADMIN', 1),
(2, 'faculty1@ewuresearch.local',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
 'FACULTY', 1),
(3, 'student1@ewuresearch.local',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
 'STUDENT', 1),
(4, 'student2@ewuresearch.local',
 '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
 'STUDENT', 1);

INSERT INTO faculty (faculty_id, user_id, faculty_no, full_name, department, designation)
VALUES (1, 2, 'FAC-001', 'Dr. Example Faculty', 'Computer Science and Engineering', 'Assistant Professor');

INSERT INTO students (student_id, user_id, student_no, full_name, department, batch)
VALUES
(1, 3, '2026-1-60-001', 'Example Student One', 'Computer Science and Engineering', '2026'),
(2, 4, '2026-1-60-002', 'Example Student Two', 'Computer Science and Engineering', '2026');

INSERT INTO research_domains (domain_id, domain_name, description, created_by_user_id)
VALUES
(1, 'Artificial Intelligence', 'Machine learning, reasoning and intelligent systems.', 2),
(2, 'Computer Networks', 'Network protocols, routing and distributed systems.', 2),
(3, 'Data Science', 'Data analysis, mining and knowledge discovery.', 2);

INSERT INTO faculty_domains (faculty_id, domain_id)
VALUES (1, 1);

INSERT INTO student_interests (student_id, domain_id)
VALUES (1, 1), (1, 2), (2, 3);

INSERT INTO research_projects
    (project_id, faculty_id, title, description, team_capacity, is_active)
VALUES
(1, 1, 'Intelligent Network Research',
 'A sample project combining AI and computer networks.', 2, 1);

INSERT INTO project_domains (project_id, domain_id)
VALUES (1, 1), (1, 2);

INSERT INTO applications (application_id, student_id, project_id, status, student_message)
VALUES
(1, 1, 1, 'PENDING', 'I am interested in this research project.'),
(2, 2, 1, 'PENDING', 'I would like to contribute to this project.');

-- Demo login password: password
-- Change every demo password immediately and never reuse these credentials.
