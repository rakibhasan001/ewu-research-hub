-- Upgrade existing requests and give each faculty member one research domain.
-- Safe to run after the base schema or the earlier request schema.
USE ewu_research_hub;

-- Keep the lowest domain ID for existing multi-domain faculty. Admins can
-- choose a different active domain from the faculty editor afterward.
DELETE fd
FROM faculty_domains fd
JOIN faculty_domains keep
  ON keep.faculty_id = fd.faculty_id
 AND keep.domain_id < fd.domain_id;

SET @fd_composite_pk = (
    SELECT COUNT(*)
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'faculty_domains'
      AND INDEX_NAME = 'PRIMARY'
      AND COLUMN_NAME = 'domain_id'
      AND SEQ_IN_INDEX = 2
);
SET @request_sql = IF(
    @fd_composite_pk > 0,
    'ALTER TABLE faculty_domains DROP PRIMARY KEY, ADD PRIMARY KEY (faculty_id)',
    'SELECT 1'
);
PREPARE request_stmt FROM @request_sql;
EXECUTE request_stmt;
DEALLOCATE PREPARE request_stmt;

SET @request_fk = (
    SELECT COUNT(*)
    FROM information_schema.REFERENTIAL_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE()
      AND TABLE_NAME = 'research_requests'
      AND CONSTRAINT_NAME = 'fk_requests_faculty_domain'
);
SET @request_sql = IF(
    @request_fk > 0,
    'ALTER TABLE research_requests DROP FOREIGN KEY fk_requests_faculty_domain',
    'SELECT 1'
);
PREPARE request_stmt FROM @request_sql;
EXECUTE request_stmt;
DEALLOCATE PREPARE request_stmt;

SET @request_fk = (
    SELECT COUNT(*)
    FROM information_schema.REFERENTIAL_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE()
      AND TABLE_NAME = 'research_requests'
      AND CONSTRAINT_NAME = 'fk_requests_faculty'
);
SET @request_sql = IF(
    @request_fk = 0,
    'ALTER TABLE research_requests ADD CONSTRAINT fk_requests_faculty FOREIGN KEY (faculty_id) REFERENCES faculty(faculty_id) ON UPDATE RESTRICT ON DELETE RESTRICT',
    'SELECT 1'
);
PREPARE request_stmt FROM @request_sql;
EXECUTE request_stmt;
DEALLOCATE PREPARE request_stmt;

SET @request_fk = (
    SELECT COUNT(*)
    FROM information_schema.REFERENTIAL_CONSTRAINTS
    WHERE CONSTRAINT_SCHEMA = DATABASE()
      AND TABLE_NAME = 'research_requests'
      AND CONSTRAINT_NAME = 'fk_requests_domain'
);
SET @request_sql = IF(
    @request_fk = 0,
    'ALTER TABLE research_requests ADD CONSTRAINT fk_requests_domain FOREIGN KEY (domain_id) REFERENCES research_domains(domain_id) ON UPDATE RESTRICT ON DELETE RESTRICT',
    'SELECT 1'
);
PREPARE request_stmt FROM @request_sql;
EXECUTE request_stmt;
DEALLOCATE PREPARE request_stmt;

DROP TRIGGER IF EXISTS trg_research_requests_insert_bi;

DELIMITER $$

CREATE TRIGGER trg_research_requests_insert_bi
BEFORE INSERT ON research_requests
FOR EACH ROW
BEGIN
    IF NEW.status <> 'PENDING'
       OR NEW.reviewed_by_user_id IS NOT NULL
       OR NEW.responded_at IS NOT NULL
       OR NEW.withdrawn_by_user_id IS NOT NULL THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Research requests must start in PENDING status';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM students s
        JOIN users u ON u.user_id = s.user_id
        WHERE s.student_id = NEW.student_id
          AND u.role = 'STUDENT'
          AND u.is_active = 1
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'An active student account is required';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM faculty_domains fd
        JOIN faculty f ON f.faculty_id = fd.faculty_id
        JOIN users u ON u.user_id = f.user_id
        JOIN research_domains d ON d.domain_id = fd.domain_id
        WHERE fd.faculty_id = NEW.faculty_id
          AND fd.domain_id = NEW.domain_id
          AND u.role = 'FACULTY'
          AND u.is_active = 1
          AND d.is_active = 1
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'The selected active faculty or domain is unavailable';
    END IF;
END$$

DROP PROCEDURE IF EXISTS sp_create_research_request$$

CREATE PROCEDURE sp_create_research_request(
    IN p_student_user_id BIGINT UNSIGNED,
    IN p_faculty_id BIGINT UNSIGNED,
    IN p_domain_id BIGINT UNSIGNED
)
BEGIN
    DECLARE v_student_id BIGINT UNSIGNED;
    DECLARE v_valid INT DEFAULT 0;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT COUNT(*) INTO v_valid
    FROM users u
    JOIN students s ON s.user_id = u.user_id
    WHERE u.user_id = p_student_user_id
      AND u.role = 'STUDENT'
      AND u.is_active = 1;

    IF v_valid = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'An active student account is required';
    END IF;

    SELECT s.student_id INTO v_student_id
    FROM students s
    WHERE s.user_id = p_student_user_id
    FOR UPDATE;

    SELECT COUNT(*) INTO v_valid
    FROM faculty_domains fd
    JOIN faculty f ON f.faculty_id = fd.faculty_id
    JOIN users u ON u.user_id = f.user_id
    JOIN research_domains d ON d.domain_id = fd.domain_id
    WHERE fd.faculty_id = p_faculty_id
      AND fd.domain_id = p_domain_id
      AND u.role = 'FACULTY'
      AND u.is_active = 1
      AND d.is_active = 1;

    IF v_valid = 0 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'The selected active faculty or domain is unavailable';
    END IF;

    INSERT INTO research_requests (student_id, faculty_id, domain_id)
    VALUES (v_student_id, p_faculty_id, p_domain_id);

    COMMIT;
END$$

DELIMITER ;
