-- Truncate all data in PreschoolManagementDb
SET QUOTED_IDENTIFIER ON;
USE PreschoolManagementDb;

-- Disable foreign key constraints
EXEC sp_MSForEachTable 'ALTER TABLE ? NOCHECK CONSTRAINT ALL';

-- Delete all data from tables in reverse dependency order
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
DELETE FROM Parents;
DELETE FROM Teachers;
DELETE FROM Users;
DELETE FROM Addresses;
DELETE FROM Schools;
DELETE FROM Roles;

-- Re-enable foreign key constraints
EXEC sp_MSForEachTable 'ALTER TABLE ? CHECK CONSTRAINT ALL';

PRINT 'All data deleted successfully.';
