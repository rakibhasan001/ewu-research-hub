-- Run after 01_create_database.sql
USE ewu_research_hub;

-- 1. Central authentication table.
CREATE TABLE users (
    user_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(10) NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id)
) ENGINE=InnoDB;

-- 2. Role-specific profiles. A user has at most one profile of each type;
-- role/profile consistency is enforced by triggers in 06_triggers.sql.
CREATE TABLE students (
    student_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    student_no VARCHAR(30) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    department VARCHAR(100) NOT NULL,
    batch VARCHAR(30) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (student_id),
    CONSTRAINT fk_students_user
        FOREIGN KEY (user_id) REFERENCES users(user_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE faculty (
    faculty_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    faculty_no VARCHAR(30) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    department VARCHAR(100) NOT NULL,
    designation VARCHAR(100) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (faculty_id),
    CONSTRAINT fk_faculty_user
        FOREIGN KEY (user_id) REFERENCES users(user_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 3. Shared research vocabulary.
CREATE TABLE research_domains (
    domain_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    domain_name VARCHAR(150) NOT NULL,
    description TEXT NULL,
    created_by_user_id BIGINT UNSIGNED NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (domain_id),
    CONSTRAINT fk_domains_creator
        FOREIGN KEY (created_by_user_id) REFERENCES users(user_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 4. Each faculty member has one assigned research domain; a domain can
-- be assigned to many faculty members.
CREATE TABLE faculty_domains (
    faculty_id BIGINT UNSIGNED NOT NULL,
    domain_id BIGINT UNSIGNED NOT NULL,
    added_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (faculty_id),
    CONSTRAINT fk_fd_faculty
        FOREIGN KEY (faculty_id) REFERENCES faculty(faculty_id)
        ON UPDATE RESTRICT ON DELETE CASCADE,
    CONSTRAINT fk_fd_domain
        FOREIGN KEY (domain_id) REFERENCES research_domains(domain_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 5. Many-to-many: student interests.
CREATE TABLE student_interests (
    student_id BIGINT UNSIGNED NOT NULL,
    domain_id BIGINT UNSIGNED NOT NULL,
    added_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (student_id, domain_id),
    CONSTRAINT fk_si_student
        FOREIGN KEY (student_id) REFERENCES students(student_id)
        ON UPDATE RESTRICT ON DELETE CASCADE,
    CONSTRAINT fk_si_domain
        FOREIGN KEY (domain_id) REFERENCES research_domains(domain_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 6. Faculty-owned research projects.
-- team_capacity counts accepted student members, not the faculty supervisor.
CREATE TABLE research_projects (
    project_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    faculty_id BIGINT UNSIGNED NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NULL,
    team_capacity SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (project_id),
    CONSTRAINT fk_projects_faculty
        FOREIGN KEY (faculty_id) REFERENCES faculty(faculty_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 7. Many-to-many: projects can be associated with multiple domains.
CREATE TABLE project_domains (
    project_id BIGINT UNSIGNED NOT NULL,
    domain_id BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (project_id, domain_id),
    CONSTRAINT fk_pd_project
        FOREIGN KEY (project_id) REFERENCES research_projects(project_id)
        ON UPDATE RESTRICT ON DELETE CASCADE,
    CONSTRAINT fk_pd_domain
        FOREIGN KEY (domain_id) REFERENCES research_domains(domain_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 8. One application per student per project.
CREATE TABLE applications (
    application_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    student_id BIGINT UNSIGNED NOT NULL,
    project_id BIGINT UNSIGNED NOT NULL,
    status VARCHAR(10) NOT NULL DEFAULT 'PENDING',
    student_message TEXT NULL,
    faculty_response TEXT NULL,
    reviewed_by_user_id BIGINT UNSIGNED NULL,
    applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    responded_at TIMESTAMP NULL DEFAULT NULL,
    PRIMARY KEY (application_id),
    CONSTRAINT fk_app_student
        FOREIGN KEY (student_id) REFERENCES students(student_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_app_project
        FOREIGN KEY (project_id) REFERENCES research_projects(project_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_app_reviewer
        FOREIGN KEY (reviewed_by_user_id) REFERENCES users(user_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 9. Immutable status history: records application submission and decisions.
CREATE TABLE application_status_history (
    history_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    application_id BIGINT UNSIGNED NOT NULL,
    old_status VARCHAR(10) NULL,
    new_status VARCHAR(10) NOT NULL,
    changed_by_user_id BIGINT UNSIGNED NULL,
    note TEXT NULL,
    changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (history_id),
    CONSTRAINT fk_ash_application
        FOREIGN KEY (application_id) REFERENCES applications(application_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_ash_user
        FOREIGN KEY (changed_by_user_id) REFERENCES users(user_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 10. Administrative/security audit trail.
-- old_values/new_values are JSON documents; do not store passwords or hashes here.
CREATE TABLE audit_logs (
    audit_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    actor_user_id BIGINT UNSIGNED NULL,
    action_type VARCHAR(40) NOT NULL,
    entity_name VARCHAR(60) NOT NULL,
    entity_id BIGINT UNSIGNED NULL,
    details JSON NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (audit_id),
    CONSTRAINT fk_audit_actor
        FOREIGN KEY (actor_user_id) REFERENCES users(user_id)
        ON UPDATE RESTRICT ON DELETE SET NULL
) ENGINE=InnoDB;

-- Student-to-faculty research requests are scoped to a faculty member's domain.
CREATE TABLE research_requests (
    request_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    student_id BIGINT UNSIGNED NOT NULL,
    faculty_id BIGINT UNSIGNED NOT NULL,
    domain_id BIGINT UNSIGNED NOT NULL,
    status VARCHAR(10) NOT NULL DEFAULT 'PENDING',
    active_student_id BIGINT UNSIGNED
        GENERATED ALWAYS AS (
            CASE WHEN status IN ('PENDING', 'ACCEPTED') THEN student_id ELSE NULL END
        ) STORED,
    requested_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    responded_at TIMESTAMP NULL DEFAULT NULL,
    reviewed_by_user_id BIGINT UNSIGNED NULL,
    withdrawn_by_user_id BIGINT UNSIGNED NULL,
    PRIMARY KEY (request_id),
    CONSTRAINT fk_requests_student
        FOREIGN KEY (student_id) REFERENCES students(student_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_requests_faculty
        FOREIGN KEY (faculty_id) REFERENCES faculty(faculty_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_requests_domain
        FOREIGN KEY (domain_id) REFERENCES research_domains(domain_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_requests_reviewer
        FOREIGN KEY (reviewed_by_user_id) REFERENCES users(user_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_requests_withdrawer
        FOREIGN KEY (withdrawn_by_user_id) REFERENCES users(user_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT
) ENGINE=InnoDB;
