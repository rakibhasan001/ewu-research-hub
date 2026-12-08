-- Run after 06_triggers.sql to permit active admins to manage domains.
-- Faculty creation remains valid; all domain writes still require an active
-- administrator or faculty account.
USE ewu_research_hub;

DROP TRIGGER IF EXISTS trg_domains_creator_bi;

DELIMITER $$

CREATE TRIGGER trg_domains_creator_bi
BEFORE INSERT ON research_domains
FOR EACH ROW
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM users
        WHERE user_id = NEW.created_by_user_id
          AND role IN ('FACULTY', 'ADMIN')
          AND is_active = 1
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'A domain creator must be an active FACULTY or ADMIN user';
    END IF;
END$$

DELIMITER ;
