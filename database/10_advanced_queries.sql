-- Advanced query examples for the CSE302 project.
-- Run after the 01-07_* setup scripts and 09_additional_sample_data.sql.
USE ewu_research_hub;

-- Business rules already represented in the schema/routines:
-- BR1: Account roles are limited to STUDENT, FACULTY, and ADMIN.
-- BR2: A student/faculty profile must belong to a user with the matching role.
-- BR3: A student may apply to a project only once.
-- BR4: Only an active faculty or administrator user may create a research domain.
-- BR5: Only the faculty member who owns a project may review its applications.
-- BR6: Accepted students cannot exceed the project's team capacity.
-- BR7: Application submissions and status changes are recorded in history.
-- Self-identified rule 1: Capacity decisions serialize on the project row so
-- concurrent approvals cannot consume the final seat more than once.
-- Self-identified rule 2: Every application status transition is retained as
-- an auditable history row instead of overwriting the only copy of the state.
--
-- 3NF design notes: user authentication attributes are stored once in users;
-- student/faculty attributes are separated into one-to-one profile tables;
-- domains and projects are independent entities; many-to-many facts use
-- junction tables with composite keys; application history is separate from
-- current application state. The audit JSON field is an opaque audit payload,
-- not a source of relational keys or business facts.

-- Query 1 - Join projects, faculty, domains, and applications; aggregate seats.
SELECT
    p.project_id,
    p.title,
    f.full_name AS faculty_name,
    GROUP_CONCAT(DISTINCT d.domain_name ORDER BY d.domain_name SEPARATOR ', ')
        AS research_domains,
    p.team_capacity,
    COUNT(DISTINCT CASE WHEN a.status = 'ACCEPTED' THEN a.student_id END)
        AS accepted_students,
    GREATEST(
        p.team_capacity
        - COUNT(DISTINCT CASE WHEN a.status = 'ACCEPTED' THEN a.student_id END),
        0
    ) AS available_seats
FROM research_projects p
JOIN faculty f ON f.faculty_id = p.faculty_id
LEFT JOIN project_domains pd ON pd.project_id = p.project_id
LEFT JOIN research_domains d ON d.domain_id = pd.domain_id
LEFT JOIN applications a ON a.project_id = p.project_id
WHERE p.is_active = 1
GROUP BY p.project_id, p.title, f.full_name, p.team_capacity
ORDER BY p.title;

-- Query 2 - Aggregate application outcomes by project and retain projects
-- with at least one application.
SELECT
    p.project_id,
    p.title,
    COUNT(a.application_id) AS total_applications,
    SUM(CASE WHEN a.status = 'PENDING' THEN 1 ELSE 0 END) AS pending_count,
    SUM(CASE WHEN a.status = 'ACCEPTED' THEN 1 ELSE 0 END) AS accepted_count,
    SUM(CASE WHEN a.status = 'REJECTED' THEN 1 ELSE 0 END) AS rejected_count
FROM research_projects p
JOIN applications a ON a.project_id = p.project_id
GROUP BY p.project_id, p.title
HAVING COUNT(a.application_id) > 0
ORDER BY total_applications DESC, p.title;

-- Query 3 - Correlated subquery: students whose interests overlap a project's
-- domains, but who have not yet applied to that project.
SELECT DISTINCT
    s.student_id,
    s.student_no,
    s.full_name AS student_name,
    p.project_id,
    p.title AS project_title
FROM students s
CROSS JOIN research_projects p
WHERE p.is_active = 1
  AND EXISTS (
      SELECT 1
      FROM student_interests si
      JOIN project_domains pd ON pd.domain_id = si.domain_id
      WHERE si.student_id = s.student_id
        AND pd.project_id = p.project_id
  )
  AND NOT EXISTS (
      SELECT 1
      FROM applications a
      WHERE a.student_id = s.student_id
        AND a.project_id = p.project_id
  )
ORDER BY s.full_name, p.title;

-- Query 4 - CTE: summarize project application volume and available capacity.
WITH project_summary AS (
    SELECT
        p.project_id,
        p.title,
        p.team_capacity,
        COUNT(a.application_id) AS application_count,
        SUM(CASE WHEN a.status = 'ACCEPTED' THEN 1 ELSE 0 END)
            AS accepted_count
    FROM research_projects p
    LEFT JOIN applications a ON a.project_id = p.project_id
    GROUP BY p.project_id, p.title, p.team_capacity
)
SELECT
    project_id,
    title,
    application_count,
    accepted_count,
    GREATEST(team_capacity - accepted_count, 0) AS available_seats
FROM project_summary
ORDER BY application_count DESC, title;

-- Query 5 - Window function: rank projects by application volume for each
-- faculty member.
WITH project_application_counts AS (
    SELECT
        f.faculty_id,
        f.full_name AS faculty_name,
        p.project_id,
        p.title,
        COUNT(a.application_id) AS application_count
    FROM faculty f
    JOIN research_projects p ON p.faculty_id = f.faculty_id
    LEFT JOIN applications a ON a.project_id = p.project_id
    GROUP BY f.faculty_id, f.full_name, p.project_id, p.title
)
SELECT
    faculty_name,
    title,
    application_count,
    RANK() OVER (
        PARTITION BY faculty_id
        ORDER BY application_count DESC
    ) AS faculty_project_rank
FROM project_application_counts
ORDER BY faculty_name, faculty_project_rank, title;

-- Query 6 - Window function: monthly application totals with a running total.
WITH monthly_applications AS (
    SELECT
        DATE_FORMAT(applied_at, '%Y-%m') AS application_month,
        COUNT(*) AS application_count
    FROM applications
    GROUP BY DATE_FORMAT(applied_at, '%Y-%m')
)
SELECT
    application_month,
    application_count,
    SUM(application_count) OVER (
        ORDER BY application_month
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS cumulative_applications
FROM monthly_applications
ORDER BY application_month;
