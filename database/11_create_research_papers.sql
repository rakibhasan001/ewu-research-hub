-- Run after the existing ResearchHub schema scripts.
-- Adds normalized research-paper records without changing existing tables.
USE ewu_research_hub;

CREATE TABLE IF NOT EXISTS research_papers (
    paper_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    faculty_id BIGINT UNSIGNED NOT NULL,
    title VARCHAR(255) NOT NULL,
    publication_name VARCHAR(255) NULL,
    publication_year SMALLINT UNSIGNED NOT NULL,
    doi VARCHAR(255) NULL,
    abstract TEXT NULL,
    paper_url VARCHAR(2048) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (paper_id),
    CONSTRAINT uq_research_papers_doi UNIQUE (doi),
    CONSTRAINT chk_research_papers_title
        CHECK (CHAR_LENGTH(TRIM(title)) > 0),
    CONSTRAINT chk_research_papers_year
        CHECK (publication_year BETWEEN 1900 AND 2100),
    CONSTRAINT chk_research_papers_optional_text
        CHECK (
            (publication_name IS NULL OR CHAR_LENGTH(TRIM(publication_name)) > 0)
            AND (doi IS NULL OR CHAR_LENGTH(TRIM(doi)) > 0)
            AND (paper_url IS NULL OR CHAR_LENGTH(TRIM(paper_url)) > 0)
        ),
    CONSTRAINT fk_research_papers_faculty
        FOREIGN KEY (faculty_id) REFERENCES faculty(faculty_id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    KEY idx_research_papers_faculty_year (faculty_id, publication_year)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS research_paper_authors (
    paper_id BIGINT UNSIGNED NOT NULL,
    author_order SMALLINT UNSIGNED NOT NULL,
    author_name VARCHAR(150) NOT NULL,
    PRIMARY KEY (paper_id, author_order),
    CONSTRAINT chk_paper_authors_order
        CHECK (author_order >= 1),
    CONSTRAINT chk_paper_authors_name
        CHECK (CHAR_LENGTH(TRIM(author_name)) > 0),
    CONSTRAINT fk_paper_authors_paper
        FOREIGN KEY (paper_id) REFERENCES research_papers(paper_id)
        ON UPDATE RESTRICT ON DELETE CASCADE
) ENGINE=InnoDB;
