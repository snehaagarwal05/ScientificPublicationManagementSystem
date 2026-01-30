DROP DATABASE IF EXISTS scientific_publication_db;
CREATE DATABASE scientific_publication_db;
USE scientific_publication_db;

-- Office Entity
CREATE TABLE Office (
    Office_Number INT PRIMARY KEY AUTO_INCREMENT,
    Address VARCHAR(255) NOT NULL,
    Phone_Extension VARCHAR(20) NOT NULL,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_phone_extension (Phone_Extension)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Researcher Entity
CREATE TABLE Researcher (
    Employee_ID INT PRIMARY KEY AUTO_INCREMENT,
    Name VARCHAR(255) NOT NULL,
    Is_Editor_Chief BOOLEAN DEFAULT FALSE,
    Office_Number INT NOT NULL,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_researcher_office 
        FOREIGN KEY (Office_Number) 
        REFERENCES Office(Office_Number)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    INDEX idx_office_number (Office_Number),
    INDEX idx_is_editor_chief (Is_Editor_Chief)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Journal Entity
CREATE TABLE Journal (
    Journal_ID INT PRIMARY KEY AUTO_INCREMENT,
    Title VARCHAR(500) NOT NULL,
    Volume_Identifier VARCHAR(100) NOT NULL,
    Format ENUM('Print', 'Digital') NOT NULL,
    Publication_Date DATE NOT NULL,
    Editor_Chief_ID INT NOT NULL,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_journal_editor 
        FOREIGN KEY (Editor_Chief_ID) 
        REFERENCES Researcher(Employee_ID)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    INDEX idx_editor_chief (Editor_Chief_ID),
    INDEX idx_format (Format),
    INDEX idx_publication_date (Publication_Date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Research Paper Entity
CREATE TABLE Research_Paper (
    Paper_ID INT PRIMARY KEY AUTO_INCREMENT,
    Title VARCHAR(500) NOT NULL,
    Abstract TEXT,
    Publication_Date DATE NOT NULL,
    Lead_Author_ID INT NOT NULL,
    Journal_ID INT NOT NULL,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_paper_lead_author 
        FOREIGN KEY (Lead_Author_ID) 
        REFERENCES Researcher(Employee_ID)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_paper_journal 
        FOREIGN KEY (Journal_ID) 
        REFERENCES Journal(Journal_ID)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    INDEX idx_lead_author (Lead_Author_ID),
    INDEX idx_journal (Journal_ID),
    INDEX idx_publication_date (Publication_Date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Lab Equipment Entity
CREATE TABLE Lab_Equipment (
    Equipment_ID INT PRIMARY KEY AUTO_INCREMENT,
    Equipment_Name VARCHAR(255) NOT NULL,
    Primary_Calibration VARCHAR(255),
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_equipment_name (Equipment_Name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- RELATIONSHIP TABLES
-- ============================================================

-- Writes (Many-to-Many: Researcher <-> Research_Paper)
CREATE TABLE Writes (
    Researcher_ID INT NOT NULL,
    Paper_ID INT NOT NULL,
    Author_Role ENUM('Lead', 'Co-Author') NOT NULL,
    Contribution_Order INT,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (Researcher_ID, Paper_ID),
    CONSTRAINT fk_writes_researcher 
        FOREIGN KEY (Researcher_ID) 
        REFERENCES Researcher(Employee_ID)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_writes_paper 
        FOREIGN KEY (Paper_ID) 
        REFERENCES Research_Paper(Paper_ID)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    INDEX idx_paper (Paper_ID),
    INDEX idx_author_role (Author_Role)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Skilled_in (Many-to-Many: Researcher <-> Lab_Equipment)
CREATE TABLE Skilled_in (
    Researcher_ID INT NOT NULL,
    Equipment_ID INT NOT NULL,
    Proficiency_Level ENUM('Beginner', 'Intermediate', 'Advanced', 'Expert') DEFAULT 'Beginner',
    Certified_Date DATE,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (Researcher_ID, Equipment_ID),
    CONSTRAINT fk_skilled_researcher 
        FOREIGN KEY (Researcher_ID) 
        REFERENCES Researcher(Employee_ID)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_skilled_equipment 
        FOREIGN KEY (Equipment_ID) 
        REFERENCES Lab_Equipment(Equipment_ID)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    INDEX idx_equipment (Equipment_ID),
    INDEX idx_proficiency (Proficiency_Level)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- AUTHENTICATION & AUTHORIZATION
-- ============================================================

-- Admin User Table
CREATE TABLE Admin_User (
    Admin_ID INT PRIMARY KEY AUTO_INCREMENT,
    Username VARCHAR(100) NOT NULL UNIQUE,
    Password_Hash VARCHAR(255) NOT NULL,
    Email VARCHAR(255) NOT NULL UNIQUE,
    Full_Name VARCHAR(255) NOT NULL,
    Is_Active BOOLEAN DEFAULT TRUE,
    Last_Login TIMESTAMP NULL,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_username (Username),
    INDEX idx_is_active (Is_Active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Office User Table (for office-restricted dashboard)
CREATE TABLE Office_User (
    User_ID INT PRIMARY KEY AUTO_INCREMENT,
    Username VARCHAR(100) NOT NULL UNIQUE,
    Password_Hash VARCHAR(255) NOT NULL,
    Email VARCHAR(255) NOT NULL UNIQUE,
    Full_Name VARCHAR(255) NOT NULL,
    Office_Number INT NOT NULL,
    Is_Active BOOLEAN DEFAULT TRUE,
    Last_Login TIMESTAMP NULL,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_office_user_office 
        FOREIGN KEY (Office_Number) 
        REFERENCES Office(Office_Number)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    INDEX idx_username (Username),
    INDEX idx_office_number (Office_Number),
    INDEX idx_is_active (Is_Active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- VIEWS FOR OFFICE-RESTRICTED DASHBOARD
-- ============================================================

-- View: Office Profile (Self-only)
-- Usage: Pass Office_Number as parameter in WHERE clause
CREATE VIEW v_office_profile AS
SELECT 
    Office_Number,
    Address,
    Phone_Extension
FROM Office;

-- View: Researcher Directory (Office-scoped)
CREATE VIEW v_office_researchers AS
SELECT 
    r.Employee_ID,
    r.Name,
    r.Is_Editor_Chief,
    r.Office_Number,
    o.Address AS Office_Address,
    o.Phone_Extension AS Office_Phone
FROM Researcher r
INNER JOIN Office o ON r.Office_Number = o.Office_Number;

-- View: Researcher Full Profile with Academic Details
CREATE VIEW v_researcher_full_profile AS
SELECT 
    r.Employee_ID,
    r.Name,
    r.Is_Editor_Chief,
    r.Office_Number,
    COUNT(DISTINCT j.Journal_ID) AS Journals_Edited,
    COUNT(DISTINCT rp.Paper_ID) AS Papers_Authored,
    COUNT(DISTINCT si.Equipment_ID) AS Equipment_Skills
FROM Researcher r
LEFT JOIN Journal j ON r.Employee_ID = j.Editor_Chief_ID
LEFT JOIN Writes w ON r.Employee_ID = w.Researcher_ID
LEFT JOIN Research_Paper rp ON w.Paper_ID = rp.Paper_ID
LEFT JOIN Skilled_in si ON r.Employee_ID = si.Researcher_ID
GROUP BY r.Employee_ID, r.Name, r.Is_Editor_Chief, r.Office_Number;

-- ============================================================
-- VIEWS FOR ADMIN DASHBOARD - REPORTS
-- ============================================================

-- Report 1: Office Occupancy Analysis
CREATE VIEW v_report_office_occupancy AS
SELECT 
    o.Office_Number,
    o.Address,
    COUNT(r.Employee_ID) AS Researcher_Count
FROM Office o
LEFT JOIN Researcher r ON o.Office_Number = r.Office_Number
GROUP BY o.Office_Number, o.Address
ORDER BY Researcher_Count DESC;

-- Report 2: Editorial Load Analysis
CREATE VIEW v_report_editorial_load AS
SELECT 
    r.Employee_ID,
    r.Name AS Researcher_Name,
    r.Office_Number,
    COUNT(j.Journal_ID) AS Journals_Edited
FROM Researcher r
LEFT JOIN Journal j ON r.Employee_ID = j.Editor_Chief_ID
GROUP BY r.Employee_ID, r.Name, r.Office_Number
ORDER BY Journals_Edited DESC;

-- Report 3: Digital Publishing Trend
CREATE VIEW v_report_publishing_trend AS
SELECT 
    Format,
    COUNT(*) AS Count,
    ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM Journal), 2) AS Percentage
FROM Journal
GROUP BY Format;

-- ============================================================
-- STORED PROCEDURES FOR OFFICE DASHBOARD
-- ============================================================

DELIMITER //

-- Get Office Profile (Office-Restricted)
CREATE PROCEDURE sp_get_office_profile(IN p_office_number INT)
BEGIN
    SELECT 
        Office_Number,
        Address,
        Phone_Extension
    FROM Office
    WHERE Office_Number = p_office_number;
END //

-- Get Researchers for Office (Office-Restricted)
CREATE PROCEDURE sp_get_office_researchers(IN p_office_number INT)
BEGIN
    SELECT 
        Employee_ID,
        Name,
        Is_Editor_Chief,
        Office_Number
    FROM Researcher
    WHERE Office_Number = p_office_number
    ORDER BY Name;
END //

-- Get Researcher Detail (Office-Restricted)
CREATE PROCEDURE sp_get_researcher_detail(
    IN p_employee_id INT,
    IN p_office_number INT
)
BEGIN
    -- Verify researcher belongs to requesting office
    IF EXISTS (
        SELECT 1 FROM Researcher 
        WHERE Employee_ID = p_employee_id 
        AND Office_Number = p_office_number
    ) THEN
        -- Core Profile
        SELECT 
            r.Employee_ID,
            r.Name,
            r.Is_Editor_Chief,
            r.Office_Number,
            o.Address,
            o.Phone_Extension
        FROM Researcher r
        INNER JOIN Office o ON r.Office_Number = o.Office_Number
        WHERE r.Employee_ID = p_employee_id;
        
        -- Journals as Editor-in-Chief
        SELECT 
            j.Journal_ID,
            j.Title,
            j.Volume_Identifier,
            j.Format,
            j.Publication_Date
        FROM Journal j
        WHERE j.Editor_Chief_ID = p_employee_id
        ORDER BY j.Publication_Date DESC;
        
        -- Research Papers
        SELECT 
            rp.Paper_ID,
            rp.Title,
            rp.Abstract,
            rp.Publication_Date,
            w.Author_Role,
            j.Title AS Journal_Title
        FROM Writes w
        INNER JOIN Research_Paper rp ON w.Paper_ID = rp.Paper_ID
        INNER JOIN Journal j ON rp.Journal_ID = j.Journal_ID
        WHERE w.Researcher_ID = p_employee_id
        ORDER BY rp.Publication_Date DESC;
        
        -- Lab Equipment Skills
        SELECT 
            le.Equipment_ID,
            le.Equipment_Name,
            le.Primary_Calibration,
            si.Proficiency_Level,
            si.Certified_Date
        FROM Skilled_in si
        INNER JOIN Lab_Equipment le ON si.Equipment_ID = le.Equipment_ID
        WHERE si.Researcher_ID = p_employee_id
        ORDER BY le.Equipment_Name;
    ELSE
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Access Denied: Researcher does not belong to your office';
    END IF;
END //

DELIMITER ;

-- ============================================================
-- SAMPLE DATA FOR TESTING
-- ============================================================

-- Insert Offices
INSERT INTO Office (Address, Phone_Extension) VALUES
('Building A, Floor 1', 'EXT-101'),
('Building B, Floor 2', 'EXT-202'),
('Building C, Floor 3', 'EXT-303');

-- Insert Researchers
INSERT INTO Researcher (Name, Is_Editor_Chief, Office_Number) VALUES
('Dr. Sarah Johnson', TRUE, 1),
('Dr. Michael Chen', TRUE, 1),
('Dr. Emily Williams', FALSE, 1),
('Dr. Robert Brown', TRUE, 2),
('Dr. Lisa Anderson', FALSE, 2),
('Dr. David Martinez', TRUE, 3),
('Dr. Jennifer Taylor', FALSE, 3);

-- Insert Lab Equipment
INSERT INTO Lab_Equipment (Equipment_Name, Primary_Calibration) VALUES
('Mass Spectrometer', 'ISO-9001'),
('Electron Microscope', 'CAL-EM-2024'),
('PCR Machine', 'NIST-STD'),
('Centrifuge', 'ISO-17025'),
('Spectrophotometer', 'CAL-SP-2024');

-- Insert Journals
INSERT INTO Journal (Title, Volume_Identifier, Format, Publication_Date, Editor_Chief_ID) VALUES
('Journal of Advanced Research', 'Vol-45-2024', 'Digital', '2024-03-15', 1),
('Scientific Studies Quarterly', 'Vol-12-2024', 'Print', '2024-06-20', 2),
('Modern Science Review', 'Vol-33-2024', 'Digital', '2024-09-10', 4),
('Research Frontiers', 'Vol-28-2024', 'Digital', '2024-11-05', 6);

-- Insert Research Papers
INSERT INTO Research_Paper (Title, Abstract, Publication_Date, Lead_Author_ID, Journal_ID) VALUES
('Advances in Molecular Biology', 'Study on molecular mechanisms...', '2024-04-01', 1, 1),
('Quantum Computing Applications', 'Research on quantum algorithms...', '2024-07-15', 2, 2),
('Climate Change Impact Analysis', 'Analysis of climate data...', '2024-10-20', 4, 3),
('Neural Network Optimization', 'Methods for optimizing neural networks...', '2024-12-01', 6, 4);

-- Insert Writes relationships
INSERT INTO Writes (Researcher_ID, Paper_ID, Author_Role, Contribution_Order) VALUES
(1, 1, 'Lead', 1),
(3, 1, 'Co-Author', 2),
(2, 2, 'Lead', 1),
(1, 2, 'Co-Author', 2),
(4, 3, 'Lead', 1),
(5, 3, 'Co-Author', 2),
(6, 4, 'Lead', 1),
(7, 4, 'Co-Author', 2);

-- Insert Skilled_in relationships
INSERT INTO Skilled_in (Researcher_ID, Equipment_ID, Proficiency_Level, Certified_Date) VALUES
(1, 1, 'Expert', '2023-01-15'),
(1, 2, 'Advanced', '2023-03-20'),
(2, 3, 'Expert', '2022-11-10'),
(3, 1, 'Intermediate', '2024-01-05'),
(4, 4, 'Advanced', '2023-06-15'),
(5, 5, 'Intermediate', '2024-02-20'),
(6, 2, 'Expert', '2022-09-30'),
(7, 3, 'Advanced', '2023-12-12');

-- Insert Admin Users
INSERT INTO Admin_User (Username, Password_Hash, Email, Full_Name) VALUES
('admin', '$2y$10$examplehash1234567890', 'admin@sciencepub.org', 'System Administrator');

-- Insert Office Users
INSERT INTO Office_User (Username, Password_Hash, Email, Full_Name, Office_Number) VALUES
('office1_user', '$2y$10$examplehash1234567890', 'office1@sciencepub.org', 'Office 1 Manager', 1),
('office2_user', '$2y$10$examplehash1234567890', 'office2@sciencepub.org', 'Office 2 Manager', 2),
('office3_user', '$2y$10$examplehash1234567890', 'office3@sciencepub.org', 'Office 3 Manager', 3);


UPDATE Admin_User 
SET Password_Hash = '$2a$10$N9qo8uLOickgx2ZMRZoMye8IKv7rUvw3xKfm6lCZ4F7hqCJVRqYLG'
WHERE Username = 'admin';

UPDATE Office_User 
SET Password_Hash = '$2a$10$N9qo8uLOickgx2ZMRZoMye8IKv7rUvw3xKfm6lCZ4F7hqCJVRqYLG'
WHERE Username IN ('office1_user', 'office2_user', 'office3_user');


CREATE TABLE Researcher_User (
    User_ID INT PRIMARY KEY AUTO_INCREMENT,
    Username VARCHAR(100) NOT NULL UNIQUE,
    Password_Hash VARCHAR(255) NOT NULL,
    Email VARCHAR(255) NOT NULL UNIQUE,
    Employee_ID INT NOT NULL UNIQUE,
    Is_Active BOOLEAN DEFAULT TRUE,
    Last_Login TIMESTAMP NULL,
    Created_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    Updated_At TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_researcher_user_employee 
        FOREIGN KEY (Employee_ID) 
        REFERENCES Researcher(Employee_ID)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    INDEX idx_username (Username),
    INDEX idx_employee_id (Employee_ID),
    INDEX idx_is_active (Is_Active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
-- Check existing researchers
SELECT * FROM Researcher;

-- Check if any have login credentials
SELECT r.Employee_ID, r.Name, ru.Username, ru.Email
FROM Researcher r
LEFT JOIN Researcher_User ru ON r.Employee_ID = ru.Employee_ID;

-- Example: Create login for existing researcher
-- Password will be: "password" (for testing)

INSERT INTO Researcher_User (Username, Password_Hash, Email, Employee_ID) 
VALUES 
('researcher1', '$2a$10$N9qo8uLOickgx2ZMRZoMye8IKv7rUvw3xKfm6lCZ4F7hqCJVRqYLG', 'sarah.johnson@sciencepub.org', 1),
('researcher2', '$2a$10$N9qo8uLOickgx2ZMRZoMye8IKv7rUvw3xKfm6lCZ4F7hqCJVRqYLG', 'michael.chen@sciencepub.org', 2),
('researcher3', '$2a$10$N9qo8uLOickgx2ZMRZoMye8IKv7rUvw3xKfm6lCZ4F7hqCJVRqYLG', 'emily.williams@sciencepub.org', 3);

