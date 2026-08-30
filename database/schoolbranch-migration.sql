-- Add SchoolBranch table to support multiple branches per school
USE PreschoolManagementDb;

-- Create SchoolBranch table
IF NOT EXISTS (SELECT 1 FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_NAME = 'SchoolBranches')
BEGIN
    CREATE TABLE SchoolBranches (
        Id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        SchoolId UNIQUEIDENTIFIER NOT NULL,
        BranchCode NVARCHAR(50) NOT NULL,
        BranchName NVARCHAR(200) NOT NULL,
        [Address] NVARCHAR(500) NOT NULL,
        PhoneNumber NVARCHAR(20) NULL,
        Email NVARCHAR(256) NULL,
        IsActive BIT NOT NULL DEFAULT 1,
        IsDeleted BIT NOT NULL DEFAULT 0,
        CreatedBy NVARCHAR(100) NULL,
        CreatedDate DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        UpdatedBy NVARCHAR(100) NULL,
        UpdatedDate DATETIME2 NULL,
        CONSTRAINT FK_SchoolBranches_Schools FOREIGN KEY (SchoolId) REFERENCES Schools(Id) ON DELETE CASCADE,
        CONSTRAINT UQ_SchoolBranches_BranchCode UNIQUE (SchoolId, BranchCode)
    );

    -- Create index for queries
    CREATE INDEX IX_SchoolBranches_SchoolId ON SchoolBranches(SchoolId);
    CREATE INDEX IX_SchoolBranches_IsActive ON SchoolBranches(IsActive);
    
    PRINT 'SchoolBranches table created successfully.';
END
ELSE
BEGIN
    PRINT 'SchoolBranches table already exists.';
END
