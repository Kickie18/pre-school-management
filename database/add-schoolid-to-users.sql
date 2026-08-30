-- Add SchoolId column to Users table
USE PreschoolManagementDb;

-- Add the SchoolId column if it doesn't exist
IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS 
    WHERE TABLE_NAME = 'Users' AND COLUMN_NAME = 'SchoolId'
)
BEGIN
    ALTER TABLE Users
    ADD SchoolId UNIQUEIDENTIFIER NULL;
    
    -- Add foreign key constraint
    ALTER TABLE Users
    ADD CONSTRAINT FK_Users_Schools FOREIGN KEY (SchoolId)
    REFERENCES Schools(Id) ON DELETE NO ACTION;
    
    PRINT 'SchoolId column added to Users table successfully.';
END
ELSE
BEGIN
    PRINT 'SchoolId column already exists in Users table.';
END
