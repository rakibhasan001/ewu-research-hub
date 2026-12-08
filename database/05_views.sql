-- Run after 04_indexes.sql
USE ewu_research_hub;

-- View 1: active faculty and their assigned research domain.
CREATE OR REPLACE VIEW vw_active_faculty_domains AS
SELECT
    f.faculty_id,
    f.faculty_no,
    f.full_name AS faculty_name,
    f.department,
    f.designation,
    d.domain_id,
    d.domain_name
FROM faculty f
JOIN users u ON u.user_id = f.user_id
JOIN faculty_domains fd ON fd.faculty_id = f.faculty_id
JOIN research_domains d ON d.domain_id = fd.domain_id
WHERE u.is_active = 1
  AND d.is_active = 1;

-- View 2: active projects with capacity and available seats.
CREATE OR REPLACE VIEW vw_project_seat_summary AS
SELECT
    p.project_id,
    p.faculty_id,
    p.title,
    p.team_capacity,
    COUNT(CASE WHEN a.status = 'ACCEPTED' THEN 1 END) AS enrolled_students,
    GREATEST(
        p.team_capacity -
        COUNT(CASE WHEN a.status = 'ACCEPTED' THEN 1 END),
        0
    ) AS available_seats,
    p.is_active
FROM research_projects p
LEFT JOIN applications a ON a.project_id = p.project_id
GROUP BY
    p.project_id, p.faculty_id, p.title,
    p.team_capacity, p.is_active;

-- View 3: student application list with project and faculty details.
CREATE OR REPLACE VIEW vw_student_application_details AS
SELECT
    a.application_id,
    a.student_id,
    a.project_id,
    a.status,
    a.student_message,
    a.faculty_response,
    a.applied_at,
    a.responded_at,
    p.title AS project_title,
    f.full_name AS faculty_name
FROM applications a
JOIN research_projects p ON p.project_id = a.project_id
JOIN faculty f ON f.faculty_id = p.faculty_id;

-- View 4: accepted students (research team members).
CREATE OR REPLACE VIEW vw_project_team_members AS
SELECT
    p.project_id,
    p.title AS project_title,
    f.faculty_id,
    f.full_name AS faculty_name,
    s.student_id,
    s.student_no,
    s.full_name AS student_name,
    a.responded_at AS accepted_at
FROM applications a
JOIN research_projects p ON p.project_id = a.project_id
JOIN faculty f ON f.faculty_id = p.faculty_id
JOIN students s ON s.student_id = a.student_id
WHERE a.status = 'ACCEPTED';

-- View 5: students whose declared interests match a faculty member's domain.
CREATE OR REPLACE VIEW vw_student_faculty_interest_matches AS
SELECT DISTINCT
    s.student_id,
    s.student_no,
    s.full_name AS student_name,
    f.faculty_id,
    f.full_name AS faculty_name,
    d.domain_id,
    d.domain_name
FROM student_interests si
JOIN students s ON s.student_id = si.student_id
JOIN faculty_domains fd ON fd.domain_id = si.domain_id
JOIN faculty f ON f.faculty_id = fd.faculty_id
JOIN users fu ON fu.user_id = f.user_id
JOIN research_domains d ON d.domain_id = si.domain_id
WHERE fu.is_active = 1
  AND d.is_active = 1;
