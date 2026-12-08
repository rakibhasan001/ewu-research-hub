-- Run after 02_create_tables.sql
USE ewu_research_hub;

-- Candidate keys / duplicate prevention.
ALTER TABLE users
    ADD CONSTRAINT uq_users_email UNIQUE (email);

ALTER TABLE students
    ADD CONSTRAINT uq_students_user UNIQUE (user_id),
    ADD CONSTRAINT uq_students_number UNIQUE (student_no);

ALTER TABLE faculty
    ADD CONSTRAINT uq_faculty_user UNIQUE (user_id),
    ADD CONSTRAINT uq_faculty_number UNIQUE (faculty_no);

ALTER TABLE research_domains
    ADD CONSTRAINT uq_domain_name UNIQUE (domain_name);

ALTER TABLE applications
    ADD CONSTRAINT uq_student_project UNIQUE (student_id, project_id);

ALTER TABLE research_requests
    ADD CONSTRAINT uq_active_research_request
        UNIQUE (active_student_id, faculty_id, domain_id);

-- Domain integrity. CHECK constraints are enforced in MariaDB 10.2.1+.
ALTER TABLE users
    ADD CONSTRAINT chk_users_role
        CHECK (role IN ('STUDENT', 'FACULTY', 'ADMIN')),
    ADD CONSTRAINT chk_users_active
        CHECK (is_active IN (0, 1));

ALTER TABLE research_domains
    ADD CONSTRAINT chk_domains_active
        CHECK (is_active IN (0, 1));

ALTER TABLE research_projects
    ADD CONSTRAINT chk_project_capacity
        CHECK (team_capacity >= 1),
    ADD CONSTRAINT chk_project_active
        CHECK (is_active IN (0, 1));

ALTER TABLE applications
    ADD CONSTRAINT chk_application_status
        CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'WITHDRAWN')),
    ADD CONSTRAINT chk_application_response_state
        CHECK (
            (status = 'PENDING'
                AND reviewed_by_user_id IS NULL
                AND responded_at IS NULL)
            OR
            (status IN ('ACCEPTED', 'REJECTED')
                AND reviewed_by_user_id IS NOT NULL
                AND responded_at IS NOT NULL)
            OR
            (status = 'WITHDRAWN')
        );

ALTER TABLE application_status_history
    ADD CONSTRAINT chk_history_new_status
        CHECK (new_status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'WITHDRAWN')),
    ADD CONSTRAINT chk_history_old_status
        CHECK (
            old_status IS NULL OR
            old_status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'WITHDRAWN')
        );

ALTER TABLE research_requests
    ADD CONSTRAINT chk_research_request_status
        CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'WITHDRAWN')),
    ADD CONSTRAINT chk_research_request_response_state
        CHECK (
            (status IN ('PENDING', 'WITHDRAWN')
                AND reviewed_by_user_id IS NULL
                AND responded_at IS NULL
                AND (
                    (status = 'PENDING' AND withdrawn_by_user_id IS NULL)
                    OR
                    (status = 'WITHDRAWN' AND withdrawn_by_user_id IS NOT NULL)
                ))
            OR
            (status IN ('ACCEPTED', 'REJECTED')
                AND reviewed_by_user_id IS NOT NULL
                AND responded_at IS NOT NULL
                AND withdrawn_by_user_id IS NULL)
        );

-- Case-insensitive uniqueness for domain names.
-- If your MariaDB collation already treats names case-insensitively,
-- uq_domain_name provides equivalent protection.
