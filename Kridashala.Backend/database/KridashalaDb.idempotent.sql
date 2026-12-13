IF OBJECT_ID(N'[__EFMigrationsHistory]') IS NULL
BEGIN
    CREATE TABLE [__EFMigrationsHistory] (
        [MigrationId] nvarchar(150) NOT NULL,
        [ProductVersion] nvarchar(32) NOT NULL,
        CONSTRAINT [PK___EFMigrationsHistory] PRIMARY KEY ([MigrationId])
    );
END;
GO

BEGIN TRANSACTION;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [OtpChallenges] (
        [Id] uniqueidentifier NOT NULL,
        [Mobile] nvarchar(15) NOT NULL,
        [CodeHash] nvarchar(128) NOT NULL,
        [ExpiresAt] datetime2 NOT NULL,
        [Attempts] int NOT NULL,
        [ConsumedAt] datetime2 NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        CONSTRAINT [PK_OtpChallenges] PRIMARY KEY ([Id])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [Schools] (
        [Id] uniqueidentifier NOT NULL,
        [Name] nvarchar(200) NOT NULL,
        [RegisteredName] nvarchar(200) NOT NULL,
        [Phone] nvarchar(20) NOT NULL,
        [Email] nvarchar(256) NOT NULL,
        [Address] nvarchar(500) NOT NULL,
        [Website] nvarchar(256) NOT NULL,
        [Locality] nvarchar(256) NOT NULL,
        [City] nvarchar(256) NOT NULL,
        [State] nvarchar(256) NOT NULL,
        [Pincode] nvarchar(12) NOT NULL,
        [Country] nvarchar(256) NOT NULL,
        [LogoUrl] nvarchar(max) NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        CONSTRAINT [PK_Schools] PRIMARY KEY ([Id])
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [Albums] (
        [Id] uniqueidentifier NOT NULL,
        [Name] nvarchar(200) NOT NULL,
        [Date] date NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_Albums] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Albums_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [AssessmentScales] (
        [Id] uniqueidentifier NOT NULL,
        [Name] nvarchar(150) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_AssessmentScales] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AssessmentScales_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [AssessmentTemplates] (
        [Id] uniqueidentifier NOT NULL,
        [Name] nvarchar(150) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_AssessmentTemplates] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AssessmentTemplates_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [CalendarEvents] (
        [Id] uniqueidentifier NOT NULL,
        [Title] nvarchar(200) NOT NULL,
        [Date] date NOT NULL,
        [Description] nvarchar(2000) NOT NULL,
        [Color] nvarchar(9) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_CalendarEvents] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_CalendarEvents_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [DiaryTemplates] (
        [Id] uniqueidentifier NOT NULL,
        [Name] nvarchar(100) NOT NULL,
        [Body] nvarchar(4000) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_DiaryTemplates] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_DiaryTemplates_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [Drivers] (
        [Id] uniqueidentifier NOT NULL,
        [Name] nvarchar(150) NOT NULL,
        [Phone] nvarchar(15) NOT NULL,
        [License] nvarchar(50) NOT NULL,
        [CallParents] bit NOT NULL,
        [LoggedIn] bit NOT NULL,
        [LastActiveAt] datetime2 NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_Drivers] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Drivers_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [Expenses] (
        [Id] uniqueidentifier NOT NULL,
        [Date] date NOT NULL,
        [Name] nvarchar(200) NOT NULL,
        [Amount] decimal(18,2) NOT NULL,
        [Payee] nvarchar(150) NOT NULL,
        [Category] nvarchar(100) NOT NULL,
        [Account] nvarchar(100) NOT NULL,
        [Method] nvarchar(50) NOT NULL,
        [Status] nvarchar(32) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_Expenses] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_Expenses_Amount] CHECK ([Amount] >= 0),
        CONSTRAINT [FK_Expenses_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [InventoryItems] (
        [Id] uniqueidentifier NOT NULL,
        [Name] nvarchar(200) NOT NULL,
        [Category] nvarchar(100) NOT NULL,
        [Quantity] int NOT NULL,
        [CostPrice] decimal(18,2) NOT NULL,
        [SellingPrice] decimal(18,2) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_InventoryItems] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_InventoryItems_Quantity] CHECK ([Quantity] >= 0),
        CONSTRAINT [FK_InventoryItems_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [Invites] (
        [Id] uniqueidentifier NOT NULL,
        [Target] nvarchar(32) NOT NULL,
        [TargetId] uniqueidentifier NOT NULL,
        [Name] nvarchar(256) NOT NULL,
        [Phone] nvarchar(15) NOT NULL,
        [IsReinvite] bit NOT NULL,
        [SentAt] datetime2 NOT NULL,
        [SentBy] nvarchar(256) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_Invites] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Invites_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [Programs] (
        [Id] uniqueidentifier NOT NULL,
        [Name] nvarchar(100) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_Programs] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Programs_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [Staff] (
        [Id] uniqueidentifier NOT NULL,
        [Name] nvarchar(150) NOT NULL,
        [Phone] nvarchar(15) NOT NULL,
        [Email] nvarchar(200) NOT NULL,
        [Designation] nvarchar(100) NOT NULL,
        [LoggedIn] bit NOT NULL,
        [LastActiveAt] datetime2 NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_Staff] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Staff_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [Subjects] (
        [Id] uniqueidentifier NOT NULL,
        [Name] nvarchar(100) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_Subjects] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Subjects_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [AlbumPhotos] (
        [Id] uniqueidentifier NOT NULL,
        [AlbumId] uniqueidentifier NOT NULL,
        [Url] nvarchar(max) NOT NULL,
        [SortOrder] int NOT NULL,
        CONSTRAINT [PK_AlbumPhotos] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AlbumPhotos_Albums_AlbumId] FOREIGN KEY ([AlbumId]) REFERENCES [Albums] ([Id]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [AssessmentScaleLevels] (
        [Id] uniqueidentifier NOT NULL,
        [ScaleId] uniqueidentifier NOT NULL,
        [Name] nvarchar(50) NOT NULL,
        [SortOrder] int NOT NULL,
        CONSTRAINT [PK_AssessmentScaleLevels] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AssessmentScaleLevels_AssessmentScales_ScaleId] FOREIGN KEY ([ScaleId]) REFERENCES [AssessmentScales] ([Id]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [AssessmentTemplateSkills] (
        [Id] uniqueidentifier NOT NULL,
        [TemplateId] uniqueidentifier NOT NULL,
        [Name] nvarchar(100) NOT NULL,
        [SortOrder] int NOT NULL,
        CONSTRAINT [PK_AssessmentTemplateSkills] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AssessmentTemplateSkills_AssessmentTemplates_TemplateId] FOREIGN KEY ([TemplateId]) REFERENCES [AssessmentTemplates] ([Id]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [DriverRoutes] (
        [Id] uniqueidentifier NOT NULL,
        [DriverId] uniqueidentifier NOT NULL,
        [Name] nvarchar(150) NOT NULL,
        CONSTRAINT [PK_DriverRoutes] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_DriverRoutes_Drivers_DriverId] FOREIGN KEY ([DriverId]) REFERENCES [Drivers] ([Id]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [AlbumPrograms] (
        [AlbumId] uniqueidentifier NOT NULL,
        [ProgramId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_AlbumPrograms] PRIMARY KEY ([AlbumId], [ProgramId]),
        CONSTRAINT [FK_AlbumPrograms_Albums_AlbumId] FOREIGN KEY ([AlbumId]) REFERENCES [Albums] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_AlbumPrograms_Programs_ProgramId] FOREIGN KEY ([ProgramId]) REFERENCES [Programs] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [Assessments] (
        [Id] uniqueidentifier NOT NULL,
        [Name] nvarchar(200) NOT NULL,
        [ProgramId] uniqueidentifier NOT NULL,
        [ScaleId] uniqueidentifier NOT NULL,
        [Date] date NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_Assessments] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Assessments_AssessmentScales_ScaleId] FOREIGN KEY ([ScaleId]) REFERENCES [AssessmentScales] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Assessments_Programs_ProgramId] FOREIGN KEY ([ProgramId]) REFERENCES [Programs] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Assessments_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [CalendarEventPrograms] (
        [EventId] uniqueidentifier NOT NULL,
        [ProgramId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_CalendarEventPrograms] PRIMARY KEY ([EventId], [ProgramId]),
        CONSTRAINT [FK_CalendarEventPrograms_CalendarEvents_EventId] FOREIGN KEY ([EventId]) REFERENCES [CalendarEvents] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_CalendarEventPrograms_Programs_ProgramId] FOREIGN KEY ([ProgramId]) REFERENCES [Programs] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [Children] (
        [Id] uniqueidentifier NOT NULL,
        [RegId] nvarchar(20) NOT NULL,
        [Name] nvarchar(150) NOT NULL,
        [Gender] nvarchar(32) NOT NULL,
        [DateOfBirth] date NULL,
        [BloodGroup] nvarchar(5) NOT NULL,
        [ProgramId] uniqueidentifier NULL,
        [ParentName] nvarchar(150) NOT NULL,
        [ParentRelation] nvarchar(32) NOT NULL,
        [ParentPhone] nvarchar(15) NOT NULL,
        [ParentLoggedIn] bit NOT NULL,
        [Status] nvarchar(32) NOT NULL,
        [DeactivatedOn] date NULL,
        [GraduatedOn] date NULL,
        [GraduatedFrom] nvarchar(100) NULL,
        [ArchivedOn] date NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_Children] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Children_Programs_ProgramId] FOREIGN KEY ([ProgramId]) REFERENCES [Programs] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Children_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [StaffAttendance] (
        [Id] uniqueidentifier NOT NULL,
        [StaffId] uniqueidentifier NOT NULL,
        [Date] date NOT NULL,
        [Status] nvarchar(32) NOT NULL,
        [Time] time NOT NULL,
        [MarkedBy] nvarchar(256) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_StaffAttendance] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_StaffAttendance_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_StaffAttendance_Staff_StaffId] FOREIGN KEY ([StaffId]) REFERENCES [Staff] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [StaffPrograms] (
        [StaffId] uniqueidentifier NOT NULL,
        [ProgramId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_StaffPrograms] PRIMARY KEY ([StaffId], [ProgramId]),
        CONSTRAINT [FK_StaffPrograms_Programs_ProgramId] FOREIGN KEY ([ProgramId]) REFERENCES [Programs] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_StaffPrograms_Staff_StaffId] FOREIGN KEY ([StaffId]) REFERENCES [Staff] ([Id]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [Tasks] (
        [Id] uniqueidentifier NOT NULL,
        [Title] nvarchar(300) NOT NULL,
        [DueDate] date NULL,
        [Done] bit NOT NULL,
        [AssigneeStaffId] uniqueidentifier NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_Tasks] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Tasks_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Tasks_Staff_AssigneeStaffId] FOREIGN KEY ([AssigneeStaffId]) REFERENCES [Staff] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [Users] (
        [Id] uniqueidentifier NOT NULL,
        [Name] nvarchar(150) NOT NULL,
        [Mobile] nvarchar(15) NOT NULL,
        [PasswordHash] nvarchar(512) NULL,
        [Role] nvarchar(32) NOT NULL,
        [IsActive] bit NOT NULL,
        [LastLoginAt] datetime2 NULL,
        [StaffId] uniqueidentifier NULL,
        [DriverId] uniqueidentifier NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_Users] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Users_Drivers_DriverId] FOREIGN KEY ([DriverId]) REFERENCES [Drivers] ([Id]) ON DELETE SET NULL,
        CONSTRAINT [FK_Users_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Users_Staff_StaffId] FOREIGN KEY ([StaffId]) REFERENCES [Staff] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [LessonPlans] (
        [Id] uniqueidentifier NOT NULL,
        [Title] nvarchar(200) NOT NULL,
        [ProgramId] uniqueidentifier NOT NULL,
        [SubjectId] uniqueidentifier NULL,
        [Date] date NOT NULL,
        [Objectives] nvarchar(4000) NOT NULL,
        [Status] nvarchar(32) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_LessonPlans] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_LessonPlans_Programs_ProgramId] FOREIGN KEY ([ProgramId]) REFERENCES [Programs] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_LessonPlans_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_LessonPlans_Subjects_SubjectId] FOREIGN KEY ([SubjectId]) REFERENCES [Subjects] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [AssessmentSkills] (
        [Id] uniqueidentifier NOT NULL,
        [AssessmentId] uniqueidentifier NOT NULL,
        [Name] nvarchar(100) NOT NULL,
        [SortOrder] int NOT NULL,
        CONSTRAINT [PK_AssessmentSkills] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AssessmentSkills_Assessments_AssessmentId] FOREIGN KEY ([AssessmentId]) REFERENCES [Assessments] ([Id]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [ChildAttendance] (
        [Id] uniqueidentifier NOT NULL,
        [ChildId] uniqueidentifier NOT NULL,
        [Date] date NOT NULL,
        [Status] nvarchar(32) NOT NULL,
        [Time] time NOT NULL,
        [MarkedBy] nvarchar(256) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_ChildAttendance] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_ChildAttendance_Children_ChildId] FOREIGN KEY ([ChildId]) REFERENCES [Children] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_ChildAttendance_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [Enquiries] (
        [Id] uniqueidentifier NOT NULL,
        [ParentName] nvarchar(150) NOT NULL,
        [ChildName] nvarchar(150) NOT NULL,
        [Relation] nvarchar(30) NOT NULL,
        [Phone] nvarchar(15) NOT NULL,
        [Address] nvarchar(500) NOT NULL,
        [AssignedToStaffId] uniqueidentifier NULL,
        [ProgramInterestId] uniqueidentifier NULL,
        [FollowupOn] date NULL,
        [Status] nvarchar(32) NOT NULL,
        [Notes] nvarchar(2000) NOT NULL,
        [EnrolledChildId] uniqueidentifier NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_Enquiries] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Enquiries_Children_EnrolledChildId] FOREIGN KEY ([EnrolledChildId]) REFERENCES [Children] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Enquiries_Programs_ProgramInterestId] FOREIGN KEY ([ProgramInterestId]) REFERENCES [Programs] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Enquiries_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Enquiries_Staff_AssignedToStaffId] FOREIGN KEY ([AssignedToStaffId]) REFERENCES [Staff] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [Invoices] (
        [Id] uniqueidentifier NOT NULL,
        [Number] nvarchar(20) NOT NULL,
        [ChildId] uniqueidentifier NOT NULL,
        [ProgramId] uniqueidentifier NOT NULL,
        [Title] nvarchar(200) NOT NULL,
        [Amount] decimal(18,2) NOT NULL,
        [Paid] decimal(18,2) NOT NULL,
        [Status] nvarchar(32) NOT NULL,
        [DueDate] date NOT NULL,
        [AcademicYear] nvarchar(9) NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_Invoices] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_Invoices_Amounts] CHECK ([Amount] >= 0 AND [Paid] >= 0),
        CONSTRAINT [FK_Invoices_Children_ChildId] FOREIGN KEY ([ChildId]) REFERENCES [Children] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Invoices_Programs_ProgramId] FOREIGN KEY ([ProgramId]) REFERENCES [Programs] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Invoices_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [ActivityLogs] (
        [Id] uniqueidentifier NOT NULL,
        [Type] nvarchar(32) NOT NULL,
        [Title] nvarchar(300) NOT NULL,
        [Details] nvarchar(4000) NOT NULL,
        [ByName] nvarchar(150) NOT NULL,
        [ByUserId] uniqueidentifier NULL,
        [OccurredAt] datetime2 NOT NULL,
        [FromTime] time NULL,
        [ToTime] time NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_ActivityLogs] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_ActivityLogs_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_ActivityLogs_Users_ByUserId] FOREIGN KEY ([ByUserId]) REFERENCES [Users] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [Conversations] (
        [Id] uniqueidentifier NOT NULL,
        [Kind] nvarchar(32) NOT NULL,
        [Title] nvarchar(200) NOT NULL,
        [CreatedByUserId] uniqueidentifier NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_Conversations] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Conversations_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Conversations_Users_CreatedByUserId] FOREIGN KEY ([CreatedByUserId]) REFERENCES [Users] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [Notices] (
        [Id] uniqueidentifier NOT NULL,
        [Title] nvarchar(200) NOT NULL,
        [Body] nvarchar(max) NOT NULL,
        [AuthorName] nvarchar(150) NOT NULL,
        [AuthorUserId] uniqueidentifier NULL,
        [PostedAt] datetime2 NOT NULL,
        [Important] bit NOT NULL,
        [Archived] bit NOT NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_Notices] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_Notices_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_Notices_Users_AuthorUserId] FOREIGN KEY ([AuthorUserId]) REFERENCES [Users] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [ParentNotes] (
        [Id] uniqueidentifier NOT NULL,
        [ChildId] uniqueidentifier NOT NULL,
        [Text] nvarchar(2000) NOT NULL,
        [SentAt] datetime2 NOT NULL,
        [AuthorUserId] uniqueidentifier NULL,
        [Reply] nvarchar(2000) NULL,
        [RepliedAt] datetime2 NULL,
        [RepliedBy] nvarchar(150) NULL,
        [CreatedAt] datetime2 NOT NULL,
        [UpdatedAt] datetime2 NULL,
        [SchoolId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_ParentNotes] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_ParentNotes_Children_ChildId] FOREIGN KEY ([ChildId]) REFERENCES [Children] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_ParentNotes_Schools_SchoolId] FOREIGN KEY ([SchoolId]) REFERENCES [Schools] ([Id]) ON DELETE NO ACTION,
        CONSTRAINT [FK_ParentNotes_Users_AuthorUserId] FOREIGN KEY ([AuthorUserId]) REFERENCES [Users] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [AssessmentScores] (
        [Id] uniqueidentifier NOT NULL,
        [SkillId] uniqueidentifier NOT NULL,
        [ChildId] uniqueidentifier NOT NULL,
        [Level] nvarchar(50) NOT NULL,
        [ScoredAt] datetime2 NOT NULL,
        CONSTRAINT [PK_AssessmentScores] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_AssessmentScores_AssessmentSkills_SkillId] FOREIGN KEY ([SkillId]) REFERENCES [AssessmentSkills] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_AssessmentScores_Children_ChildId] FOREIGN KEY ([ChildId]) REFERENCES [Children] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [EnquiryLabels] (
        [Id] uniqueidentifier NOT NULL,
        [EnquiryId] uniqueidentifier NOT NULL,
        [Value] nvarchar(50) NOT NULL,
        CONSTRAINT [PK_EnquiryLabels] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_EnquiryLabels_Enquiries_EnquiryId] FOREIGN KEY ([EnquiryId]) REFERENCES [Enquiries] ([Id]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [InvoicePayments] (
        [Id] uniqueidentifier NOT NULL,
        [InvoiceId] uniqueidentifier NOT NULL,
        [Amount] decimal(18,2) NOT NULL,
        [PaidAt] datetime2 NOT NULL,
        [Method] nvarchar(50) NOT NULL,
        [Reference] nvarchar(100) NULL,
        CONSTRAINT [PK_InvoicePayments] PRIMARY KEY ([Id]),
        CONSTRAINT [CK_InvoicePayments_Amount] CHECK ([Amount] > 0),
        CONSTRAINT [FK_InvoicePayments_Invoices_InvoiceId] FOREIGN KEY ([InvoiceId]) REFERENCES [Invoices] ([Id]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [ActivityLogChildren] (
        [ActivityLogId] uniqueidentifier NOT NULL,
        [ChildId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_ActivityLogChildren] PRIMARY KEY ([ActivityLogId], [ChildId]),
        CONSTRAINT [FK_ActivityLogChildren_ActivityLogs_ActivityLogId] FOREIGN KEY ([ActivityLogId]) REFERENCES [ActivityLogs] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_ActivityLogChildren_Children_ChildId] FOREIGN KEY ([ChildId]) REFERENCES [Children] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [ActivityLogMedia] (
        [Id] uniqueidentifier NOT NULL,
        [ActivityLogId] uniqueidentifier NOT NULL,
        [Url] nvarchar(max) NOT NULL,
        [FileName] nvarchar(260) NULL,
        [SortOrder] int NOT NULL,
        CONSTRAINT [PK_ActivityLogMedia] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_ActivityLogMedia_ActivityLogs_ActivityLogId] FOREIGN KEY ([ActivityLogId]) REFERENCES [ActivityLogs] ([Id]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [ActivityLogStaff] (
        [ActivityLogId] uniqueidentifier NOT NULL,
        [StaffId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_ActivityLogStaff] PRIMARY KEY ([ActivityLogId], [StaffId]),
        CONSTRAINT [FK_ActivityLogStaff_ActivityLogs_ActivityLogId] FOREIGN KEY ([ActivityLogId]) REFERENCES [ActivityLogs] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_ActivityLogStaff_Staff_StaffId] FOREIGN KEY ([StaffId]) REFERENCES [Staff] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [ActivityLogTags] (
        [Id] uniqueidentifier NOT NULL,
        [ActivityLogId] uniqueidentifier NOT NULL,
        [Value] nvarchar(200) NOT NULL,
        [SortOrder] int NOT NULL,
        CONSTRAINT [PK_ActivityLogTags] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_ActivityLogTags_ActivityLogs_ActivityLogId] FOREIGN KEY ([ActivityLogId]) REFERENCES [ActivityLogs] ([Id]) ON DELETE CASCADE
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [ConversationMessages] (
        [Id] uniqueidentifier NOT NULL,
        [ConversationId] uniqueidentifier NOT NULL,
        [SenderUserId] uniqueidentifier NULL,
        [SenderName] nvarchar(150) NOT NULL,
        [Text] nvarchar(4000) NOT NULL,
        [SentAt] datetime2 NOT NULL,
        CONSTRAINT [PK_ConversationMessages] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_ConversationMessages_Conversations_ConversationId] FOREIGN KEY ([ConversationId]) REFERENCES [Conversations] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_ConversationMessages_Users_SenderUserId] FOREIGN KEY ([SenderUserId]) REFERENCES [Users] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [ConversationParticipants] (
        [ConversationId] uniqueidentifier NOT NULL,
        [StaffId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_ConversationParticipants] PRIMARY KEY ([ConversationId], [StaffId]),
        CONSTRAINT [FK_ConversationParticipants_Conversations_ConversationId] FOREIGN KEY ([ConversationId]) REFERENCES [Conversations] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_ConversationParticipants_Staff_StaffId] FOREIGN KEY ([StaffId]) REFERENCES [Staff] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE TABLE [NoticePrograms] (
        [NoticeId] uniqueidentifier NOT NULL,
        [ProgramId] uniqueidentifier NOT NULL,
        CONSTRAINT [PK_NoticePrograms] PRIMARY KEY ([NoticeId], [ProgramId]),
        CONSTRAINT [FK_NoticePrograms_Notices_NoticeId] FOREIGN KEY ([NoticeId]) REFERENCES [Notices] ([Id]) ON DELETE CASCADE,
        CONSTRAINT [FK_NoticePrograms_Programs_ProgramId] FOREIGN KEY ([ProgramId]) REFERENCES [Programs] ([Id]) ON DELETE NO ACTION
    );
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ActivityLogChildren_ChildId] ON [ActivityLogChildren] ([ChildId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ActivityLogMedia_ActivityLogId] ON [ActivityLogMedia] ([ActivityLogId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ActivityLogs_ByUserId] ON [ActivityLogs] ([ByUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ActivityLogs_SchoolId] ON [ActivityLogs] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ActivityLogs_SchoolId_OccurredAt] ON [ActivityLogs] ([SchoolId], [OccurredAt]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ActivityLogs_SchoolId_Type] ON [ActivityLogs] ([SchoolId], [Type]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ActivityLogStaff_StaffId] ON [ActivityLogStaff] ([StaffId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ActivityLogTags_ActivityLogId] ON [ActivityLogTags] ([ActivityLogId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_AlbumPhotos_AlbumId] ON [AlbumPhotos] ([AlbumId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_AlbumPrograms_ProgramId] ON [AlbumPrograms] ([ProgramId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Albums_SchoolId] ON [Albums] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Assessments_ProgramId] ON [Assessments] ([ProgramId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Assessments_ScaleId] ON [Assessments] ([ScaleId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Assessments_SchoolId] ON [Assessments] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_AssessmentScaleLevels_ScaleId_Name] ON [AssessmentScaleLevels] ([ScaleId], [Name]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_AssessmentScales_SchoolId] ON [AssessmentScales] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_AssessmentScores_ChildId] ON [AssessmentScores] ([ChildId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_AssessmentScores_SkillId_ChildId] ON [AssessmentScores] ([SkillId], [ChildId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_AssessmentSkills_AssessmentId] ON [AssessmentSkills] ([AssessmentId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_AssessmentTemplates_SchoolId] ON [AssessmentTemplates] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_AssessmentTemplateSkills_TemplateId] ON [AssessmentTemplateSkills] ([TemplateId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_CalendarEventPrograms_ProgramId] ON [CalendarEventPrograms] ([ProgramId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_CalendarEvents_SchoolId] ON [CalendarEvents] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_CalendarEvents_SchoolId_Date] ON [CalendarEvents] ([SchoolId], [Date]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_ChildAttendance_ChildId_Date] ON [ChildAttendance] ([ChildId], [Date]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ChildAttendance_SchoolId] ON [ChildAttendance] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ChildAttendance_SchoolId_Date] ON [ChildAttendance] ([SchoolId], [Date]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Children_ParentPhone] ON [Children] ([ParentPhone]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Children_ProgramId] ON [Children] ([ProgramId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Children_SchoolId] ON [Children] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Children_SchoolId_RegId] ON [Children] ([SchoolId], [RegId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Children_SchoolId_Status_ProgramId] ON [Children] ([SchoolId], [Status], [ProgramId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ConversationMessages_ConversationId_SentAt] ON [ConversationMessages] ([ConversationId], [SentAt]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ConversationMessages_SenderUserId] ON [ConversationMessages] ([SenderUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ConversationParticipants_StaffId] ON [ConversationParticipants] ([StaffId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Conversations_CreatedByUserId] ON [Conversations] ([CreatedByUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Conversations_SchoolId] ON [Conversations] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_DiaryTemplates_SchoolId] ON [DiaryTemplates] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_DriverRoutes_DriverId] ON [DriverRoutes] ([DriverId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Drivers_SchoolId] ON [Drivers] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Enquiries_AssignedToStaffId] ON [Enquiries] ([AssignedToStaffId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Enquiries_EnrolledChildId] ON [Enquiries] ([EnrolledChildId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Enquiries_ProgramInterestId] ON [Enquiries] ([ProgramInterestId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Enquiries_SchoolId] ON [Enquiries] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Enquiries_SchoolId_Status] ON [Enquiries] ([SchoolId], [Status]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_EnquiryLabels_EnquiryId] ON [EnquiryLabels] ([EnquiryId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Expenses_SchoolId] ON [Expenses] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Expenses_SchoolId_Date] ON [Expenses] ([SchoolId], [Date]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_InventoryItems_SchoolId] ON [InventoryItems] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Invites_SchoolId] ON [Invites] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Invites_Target_TargetId] ON [Invites] ([Target], [TargetId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_InvoicePayments_InvoiceId] ON [InvoicePayments] ([InvoiceId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Invoices_ChildId] ON [Invoices] ([ChildId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Invoices_ProgramId] ON [Invoices] ([ProgramId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Invoices_SchoolId] ON [Invoices] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Invoices_SchoolId_AcademicYear_Status] ON [Invoices] ([SchoolId], [AcademicYear], [Status]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Invoices_SchoolId_Number] ON [Invoices] ([SchoolId], [Number]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_LessonPlans_ProgramId] ON [LessonPlans] ([ProgramId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_LessonPlans_SchoolId] ON [LessonPlans] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_LessonPlans_SchoolId_ProgramId_Date] ON [LessonPlans] ([SchoolId], [ProgramId], [Date]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_LessonPlans_SubjectId] ON [LessonPlans] ([SubjectId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_NoticePrograms_ProgramId] ON [NoticePrograms] ([ProgramId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Notices_AuthorUserId] ON [Notices] ([AuthorUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Notices_SchoolId] ON [Notices] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Notices_SchoolId_Archived_PostedAt] ON [Notices] ([SchoolId], [Archived], [PostedAt]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_OtpChallenges_Mobile_ExpiresAt] ON [OtpChallenges] ([Mobile], [ExpiresAt]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ParentNotes_AuthorUserId] ON [ParentNotes] ([AuthorUserId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ParentNotes_ChildId] ON [ParentNotes] ([ChildId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ParentNotes_SchoolId] ON [ParentNotes] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_ParentNotes_SchoolId_SentAt] ON [ParentNotes] ([SchoolId], [SentAt]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Programs_SchoolId] ON [Programs] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Programs_SchoolId_Name] ON [Programs] ([SchoolId], [Name]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Staff_SchoolId] ON [Staff] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Staff_SchoolId_Phone] ON [Staff] ([SchoolId], [Phone]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_StaffAttendance_SchoolId] ON [StaffAttendance] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_StaffAttendance_SchoolId_Date] ON [StaffAttendance] ([SchoolId], [Date]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_StaffAttendance_StaffId_Date] ON [StaffAttendance] ([StaffId], [Date]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_StaffPrograms_ProgramId] ON [StaffPrograms] ([ProgramId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Subjects_SchoolId] ON [Subjects] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Subjects_SchoolId_Name] ON [Subjects] ([SchoolId], [Name]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Tasks_AssigneeStaffId] ON [Tasks] ([AssigneeStaffId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Tasks_SchoolId] ON [Tasks] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Users_DriverId] ON [Users] ([DriverId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Users_Mobile] ON [Users] ([Mobile]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Users_SchoolId] ON [Users] ([SchoolId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE UNIQUE INDEX [IX_Users_SchoolId_Mobile_Role] ON [Users] ([SchoolId], [Mobile], [Role]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    CREATE INDEX [IX_Users_StaffId] ON [Users] ([StaffId]);
END;
GO

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261213062258_InitialCreate'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261213062258_InitialCreate', N'8.0.34');
END;
GO

COMMIT;
GO

