-- Migrate School-level FKs (Users, Teachers, Parents, Students, ClassRooms) to reference SchoolBranches instead of Schools
USE PreschoolManagementDb;

-- Users
IF COL_LENGTH('dbo.Users', 'SchoolId') IS NOT NULL AND COL_LENGTH('dbo.Users', 'SchoolBranchId') IS NULL
BEGIN
    IF EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_Users_Schools')
        ALTER TABLE dbo.Users DROP CONSTRAINT FK_Users_Schools;
    EXEC sp_rename 'dbo.Users.SchoolId', 'SchoolBranchId', 'COLUMN';
    ALTER TABLE dbo.Users ADD CONSTRAINT FK_Users_SchoolBranches FOREIGN KEY (SchoolBranchId) REFERENCES dbo.SchoolBranches(Id);
END

-- Teachers
IF COL_LENGTH('dbo.Teachers', 'SchoolId') IS NOT NULL AND COL_LENGTH('dbo.Teachers', 'SchoolBranchId') IS NULL
BEGIN
    IF EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_Teachers_Schools_SchoolId')
        ALTER TABLE dbo.Teachers DROP CONSTRAINT FK_Teachers_Schools_SchoolId;
    EXEC sp_rename 'dbo.Teachers.SchoolId', 'SchoolBranchId', 'COLUMN';
    ALTER TABLE dbo.Teachers ADD CONSTRAINT FK_Teachers_SchoolBranches FOREIGN KEY (SchoolBranchId) REFERENCES dbo.SchoolBranches(Id);
END

-- Parents
IF COL_LENGTH('dbo.Parents', 'SchoolId') IS NOT NULL AND COL_LENGTH('dbo.Parents', 'SchoolBranchId') IS NULL
BEGIN
    IF EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_Parents_Schools')
        ALTER TABLE dbo.Parents DROP CONSTRAINT FK_Parents_Schools;
    EXEC sp_rename 'dbo.Parents.SchoolId', 'SchoolBranchId', 'COLUMN';
    ALTER TABLE dbo.Parents ADD CONSTRAINT FK_Parents_SchoolBranches FOREIGN KEY (SchoolBranchId) REFERENCES dbo.SchoolBranches(Id);
END

-- Students
IF COL_LENGTH('dbo.Students', 'SchoolId') IS NOT NULL AND COL_LENGTH('dbo.Students', 'SchoolBranchId') IS NULL
BEGIN
    IF EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_Students_Schools')
        ALTER TABLE dbo.Students DROP CONSTRAINT FK_Students_Schools;
    EXEC sp_rename 'dbo.Students.SchoolId', 'SchoolBranchId', 'COLUMN';
    ALTER TABLE dbo.Students ADD CONSTRAINT FK_Students_SchoolBranches FOREIGN KEY (SchoolBranchId) REFERENCES dbo.SchoolBranches(Id);
END

-- ClassRooms
IF COL_LENGTH('dbo.ClassRooms', 'SchoolId') IS NOT NULL AND COL_LENGTH('dbo.ClassRooms', 'SchoolBranchId') IS NULL
BEGIN
    IF EXISTS (SELECT 1 FROM sys.foreign_keys WHERE name = 'FK_ClassRooms_Schools')
        ALTER TABLE dbo.ClassRooms DROP CONSTRAINT FK_ClassRooms_Schools;
    EXEC sp_rename 'dbo.ClassRooms.SchoolId', 'SchoolBranchId', 'COLUMN';
    ALTER TABLE dbo.ClassRooms ADD CONSTRAINT FK_ClassRooms_SchoolBranches FOREIGN KEY (SchoolBranchId) REFERENCES dbo.SchoolBranches(Id);
END

PRINT 'SchoolId columns migrated to SchoolBranchId referencing SchoolBranches.';
