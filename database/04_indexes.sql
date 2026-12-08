-- Run after 03_constraints.sql
USE ewu_research_hub;

-- Add indexes for common dashboard filters and joins.
-- Primary keys and UNIQUE constraints already create indexes;
-- do not create duplicate indexes for those columns.

CREATE INDEX idx_students_department
    ON students(department);

CREATE INDEX idx_faculty_department
    ON faculty(department);

CREATE INDEX idx_fd_domain
    ON faculty_domains(domain_id);

CREATE INDEX idx_si_domain
    ON student_interests(domain_id);

CREATE INDEX idx_projects_faculty_active
    ON research_projects(faculty_id, is_active);

CREATE INDEX idx_pd_domain
    ON project_domains(domain_id);

CREATE INDEX idx_applications_student_status
    ON applications(student_id, status);

CREATE INDEX idx_applications_project_status
    ON applications(project_id, status);

CREATE INDEX idx_applications_reviewer
    ON applications(reviewed_by_user_id);

CREATE INDEX idx_research_requests_faculty_status
    ON research_requests(faculty_id, status, requested_at);

CREATE INDEX idx_research_requests_student_time
    ON research_requests(student_id, requested_at);

CREATE INDEX idx_history_application_time
    ON application_status_history(application_id, changed_at);

CREATE INDEX idx_audit_entity_time
    ON audit_logs(entity_name, entity_id, created_at);
