SET QUOTED_IDENTIFIER ON;

USE PreschoolManagementDb;

-- Disable all foreign key constraints
EXEC sp_MSForEachTable 'ALTER TABLE ? NOCHECK CONSTRAINT ALL'

-- Delete data from all tables
DELETE FROM RefreshTokens;
DELETE FROM Notifications;
DELETE FROM Notices;
DELETE FROM InventoryItems;
DELETE FROM Payments;
DELETE FROM FeeStructures;
DELETE FROM Timetables;
DELETE FROM StudentCheckInOuts;
DELETE FROM Attendances;
DELETE FROM Students;
DELETE FROM ClassRooms;
DELETE FROM Teachers;
DELETE FROM Parents;
DELETE FROM Users;
DELETE FROM SchoolBranches;
DELETE FROM Schools;
DELETE FROM Addresses;
DELETE FROM Roles;

-- Re-enable all foreign key constraints
EXEC sp_MSForEachTable 'ALTER TABLE ? WITH CHECK CHECK CONSTRAINT ALL'

PRINT 'Database cleared successfully.';
