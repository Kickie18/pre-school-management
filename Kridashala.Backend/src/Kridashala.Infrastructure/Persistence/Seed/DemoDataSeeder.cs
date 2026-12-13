using Kridashala.Domain.Entities;
using Kridashala.Domain.Enums;
using Kridashala.Infrastructure.Security;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Kridashala.Infrastructure.Persistence.Seed;

/// <summary>
/// Optional demo data equivalent to the Angular app's seed.ts. Runs only on an empty database
/// and only when "Database:SeedDemoData" is enabled, so migrations themselves stay schema-only.
/// </summary>
public sealed class DemoDataSeeder(KridashalaDbContext db, IPasswordService passwords, ILogger<DemoDataSeeder> logger)
{
    public const string AdminMobile = "9876543210";
    public const string AdminPassword = "demo1234";

    private static readonly string[] BoyNames = ["Aditya", "Arjun", "Vihaan", "Reyansh", "Kabir", "Ishaan", "Rohan", "Dhruv", "Aryan", "Shaurya", "Vivaan", "Krish"];
    private static readonly string[] GirlNames = ["Ananya", "Diya", "Saanvi", "Aadhya", "Myra", "Kiara", "Ira", "Navya", "Anika", "Riya", "Tara", "Meera"];
    private static readonly string[] LastNames = ["Sharma", "Iyer", "Nair", "Reddy", "Menon", "Rao", "Pillai", "Kumar", "Das", "Joshi", "Gupta", "Bhat"];
    private static readonly string[] Fathers = ["Rahul", "Vikram", "Suresh", "Arvind", "Karthik", "Manoj"];
    private static readonly string[] Mothers = ["Priya", "Lakshmi", "Divya", "Kavitha", "Sneha", "Pooja"];
    private static readonly string[] BloodGroups = ["A+", "B+", "O+", "AB+", "A-", "O-", "--"];

    private readonly Random _rng = new(42);

    public async Task SeedAsync(CancellationToken ct = default)
    {
        if (await db.Schools.IgnoreQueryFilters().AnyAsync(ct))
            return;

        logger.LogInformation("Seeding Kridashala demo data");
        var today = DateOnly.FromDateTime(DateTime.Today);
        var now = DateTime.UtcNow;

        var school = new School
        {
            Name = "Kridashala - BHS", RegisteredName = "Kridashala Learning Centre", Phone = AdminMobile, Email = "hello@kridashala.edu",
            Address = "Block 5, Hillside Villas", Locality = "Perumbakkam", City = "Chennai", State = "Tamil Nadu", Pincode = "600126", Country = "India",
            // Served by the Angular app from Kridashala/public.
            LogoUrl = "/kridashala-logo.png",
        };
        db.Schools.Add(school);
        var sid = school.Id;
        SchoolDefaults.Apply(db, sid);

        var programs = new[] { "Day care", "Grade 1", "Nursery Sec A", "Nursery Sec B", "Playgroup" }
            .Select(n => new SchoolProgram { SchoolId = sid, Name = n }).ToArray();
        db.Programs.AddRange(programs);
        var p = programs.ToDictionary(x => x.Name);

        var staffSpec = new (string Name, string Designation, string[] Programs)[]
        {
            ("Anitha Admin", "Administrator", programs.Select(x => x.Name).ToArray()),
            ("Bhavana Raghavan", "Principal", programs.Select(x => x.Name).ToArray()),
            ("Chitra Sundar", "Teacher", ["Nursery Sec A"]),
            ("Deepika Mohan", "Teacher", ["Nursery Sec B"]),
            ("Esha Krishnan", "Teacher", ["Playgroup"]),
            ("Farah Siddiqui", "Teacher", ["Grade 1"]),
            ("Gowri Shankar", "Caretaker", ["Day care"]),
            ("Hema Latha", "Helper", []),
            ("Lavanya Ramesh", "Accountant", []),
        };
        var staff = staffSpec.Select((s, i) => new Staff
        {
            SchoolId = sid, Name = s.Name, Designation = s.Designation, Phone = i == 0 ? AdminMobile : Phone(),
            Email = $"{s.Name.Split(' ')[0].ToLowerInvariant()}@kridashala.edu", LoggedIn = i < 6, LastActiveAt = i < 6 ? now.AddDays(-i) : null,
            StaffPrograms = s.Programs.Select(n => new StaffProgram { ProgramId = p[n].Id }).ToList(),
        }).ToArray();
        db.Staff.AddRange(staff);

        var admin = new AppUser { SchoolId = sid, Name = "Anitha Admin", Mobile = AdminMobile, Role = UserRole.SchoolAdmin, StaffId = staff[0].Id };
        admin.PasswordHash = passwords.Hash(admin, AdminPassword);
        db.Users.Add(admin);

        var sizes = new Dictionary<string, int> { ["Day care"] = 8, ["Grade 1"] = 4, ["Nursery Sec A"] = 6, ["Nursery Sec B"] = 6, ["Playgroup"] = 6 };
        var children = new List<Child>();
        var reg = 1001;
        var usedNames = new HashSet<string>();
        Child NewChild(SchoolProgram? program, ChildStatus status)
        {
            var gender = _rng.NextDouble() > 0.5 ? Gender.Male : Gender.Female;
            string name;
            do name = $"{Pick(gender == Gender.Male ? BoyNames : GirlNames)} {Pick(LastNames)}"; while (!usedNames.Add(name));
            var relation = _rng.NextDouble() > 0.5 ? ParentRelation.Father : ParentRelation.Mother;
            return new Child
            {
                SchoolId = sid, RegId = $"KS{reg++}", Name = name, Gender = gender, ProgramId = program?.Id, Status = status,
                DateOfBirth = new DateOnly(2020 + _rng.Next(0, 4), _rng.Next(1, 13), _rng.Next(1, 29)), BloodGroup = Pick(BloodGroups),
                ParentName = $"{Pick(relation == ParentRelation.Father ? Fathers : Mothers)} {name.Split(' ')[1]}", ParentRelation = relation,
                ParentPhone = Phone(), ParentLoggedIn = _rng.NextDouble() > 0.25,
            };
        }
        foreach (var (name, count) in sizes)
            for (var i = 0; i < count; i++) children.Add(NewChild(p[name], ChildStatus.Active));
        children.Add(NewChild(null, ChildStatus.Active));
        for (var i = 0; i < 2; i++)
        {
            var c = NewChild(null, ChildStatus.Graduated);
            c.GraduatedFrom = "Playgroup"; c.GraduatedOn = today.AddDays(-_rng.Next(60, 400));
            children.Add(c);
        }
        var deactivated = NewChild(p["Nursery Sec B"], ChildStatus.Deactivated);
        deactivated.DeactivatedOn = today.AddDays(-30);
        children.Add(deactivated);
        db.Children.AddRange(children);
        var active = children.Where(c => c.Status == ChildStatus.Active && c.ProgramId != null).ToList();

        db.Drivers.Add(new Driver { SchoolId = sid, Name = "Murugan Selvam", Phone = Phone(), License = "TN22X2019000123", LoggedIn = true, LastActiveAt = now.AddDays(-40) });

        var allPrograms = programs.Select(x => x.Id).ToArray();
        db.Notices.AddRange(
            NewNotice(sid, "Invitation to Parent Orientation Program", "Dear Parents,\n\nWe are delighted to invite you to our Parent Orientation Program.\n\nDate: Saturday\nTime: 9:30 am – 12:30 pm\nVenue: School Auditorium", "Bhavana Raghavan", now.AddDays(-3), true, false, allPrograms),
            NewNotice(sid, "Annual Day Rehearsals", "Annual day rehearsals will be held every afternoon this week.", "Chitra Sundar", now.AddDays(-6), false, false, [p["Nursery Sec A"].Id, p["Nursery Sec B"].Id]),
            NewNotice(sid, "Fee payment reminder – Term 2", "Term 2 fees are due by the end of this month.", "Lavanya Ramesh", now.AddDays(-45), false, true, allPrograms));

        var logTypes = new (ActivityType Type, string Title)[]
        {
            (ActivityType.Attendance, "Checked-In"), (ActivityType.Food, "Lunch"), (ActivityType.Sleep, "Nap"), (ActivityType.PlayAndLearn, "Art"),
            (ActivityType.Star, "Helping"), (ActivityType.Diary, "Homework"), (ActivityType.Health, "Medicine"), (ActivityType.Potty, "Diaper – Dry"),
        };
        for (var i = 0; i < 16; i++)
        {
            var (type, title) = logTypes[_rng.Next(logTypes.Length)];
            var kids = Enumerable.Range(0, _rng.Next(1, 5)).Select(_ => Pick(active).Id).Distinct();
            db.ActivityLogs.Add(new ActivityLog
            {
                SchoolId = sid, Type = type, Title = title, ByName = Pick(staff).Name, OccurredAt = now.AddHours(-_rng.Next(0, 7 * 24)),
                Details = type == ActivityType.Diary ? "Please practise the rhyme taught today." : string.Empty,
                Children = kids.Select(id => new ActivityLogChild { ChildId = id }).ToList(),
                Tags = [new ActivityLogTag { Value = title }],
            });
        }

        db.ParentNotes.AddRange(
            new ParentNote { SchoolId = sid, ChildId = active[3].Id, Text = "My child has a mild cold, please ensure warm water is given.", SentAt = now.AddDays(-1) },
            new ParentNote { SchoolId = sid, ChildId = active[7].Id, Text = "Will pick up early today at 2 PM.", SentAt = now.AddDays(-2), Reply = "Noted, thank you!", RepliedAt = now.AddDays(-2), RepliedBy = "Anitha Admin" });

        var invoiceNo = 1;
        foreach (var c in active.Where(c => c.ProgramId != p["Grade 1"].Id))
        {
            foreach (var term in new[] { "Term 1", "Term 2" })
            {
                var amount = Pick(new[] { 12000m, 15000m, 18000m, 9000m });
                var status = Pick(new[] { InvoiceStatus.Paid, InvoiceStatus.Paid, InvoiceStatus.Due, InvoiceStatus.Overdue, InvoiceStatus.Partly });
                var invoice = new Invoice
                {
                    SchoolId = sid, Number = $"INV-{invoiceNo++:0000}", ChildId = c.Id, ProgramId = c.ProgramId!.Value, Title = $"{term} Fees", Amount = amount,
                    Status = status, AcademicYear = "2026-27", DueDate = today.AddDays(-_rng.Next(-40, 90)),
                    Paid = status == InvoiceStatus.Paid ? amount : status == InvoiceStatus.Partly ? amount / 2 : 0,
                };
                if (invoice.Paid > 0) invoice.Payments.Add(new InvoicePayment { Amount = invoice.Paid, PaidAt = now.AddDays(-_rng.Next(1, 60)), Method = "UPI" });
                db.Invoices.Add(invoice);
            }
        }

        for (var i = 0; i < 8; i++)
        {
            db.Expenses.Add(new Expense
            {
                SchoolId = sid, Date = today.AddDays(-(i * 2 + 1)), Name = Pick(new[] { "Milk Supply", "Stationery Restock", "Electricity Bill", "Craft Materials" }),
                Amount = Pick(new[] { 190m, 450m, 1200m, 3500m }), Payee = Pick(new[] { "Fresh Dairy", "City Power", "Office Mart" }),
                Category = Pick(new[] { "Stationery", "Food", "Utilities" }), Account = "Main Account", Method = Pick(new[] { "UPI", "Cash", "Bank Transfer" }),
                Status = Pick(new[] { ExpenseStatus.Paid, ExpenseStatus.Paid, ExpenseStatus.Due, ExpenseStatus.Pending }),
            });
        }

        for (var i = 0; i < 8; i++)
        {
            var enquiry = new Enquiry
            {
                SchoolId = sid, ParentName = $"{Pick(Mothers)} {Pick(LastNames)}", ChildName = Pick(GirlNames), Relation = "Mother", Phone = Phone(),
                Address = Pick(new[] { "Perumbakkam, Chennai", "Sholinganallur, Chennai", "Velachery, Chennai" }), AssignedToStaffId = staff[_rng.Next(0, 3)].Id,
                ProgramInterestId = Pick(programs).Id, Status = Pick(new[] { EnquiryStatus.Open, EnquiryStatus.Followup, EnquiryStatus.Closed }),
                FollowupOn = _rng.NextDouble() > 0.5 ? today.AddDays(_rng.Next(-5, 10)) : null,
            };
            if (_rng.NextDouble() > 0.6) enquiry.Labels.Add(new EnquiryLabel { Value = "Walk-in" });
            db.Enquiries.Add(enquiry);
        }

        var month = new DateOnly(today.Year, today.Month, 1);
        db.CalendarEvents.AddRange(
            NewEvent(sid, "Children's Day Celebration", month.AddDays(13), "Fun games and performances.", "#8b5cf6", allPrograms),
            NewEvent(sid, "Parent-Teacher Meeting", month.AddDays(20), "Term progress review.", "#0891b2", [p["Nursery Sec A"].Id, p["Nursery Sec B"].Id]),
            NewEvent(sid, "Field Trip – Farm Visit", month.AddDays(26), "Bring a cap and water bottle.", "#059669", [p["Playgroup"].Id]));

        foreach (var (name, category, price) in new[] { ("Glue Stick", "Stationery", 18m), ("Chalk Box", "Stationery", 50m), ("School Bag", "Uniform", 650m), ("Water Bottle", "Accessories", 220m), ("Building Blocks Set", "Toys", 1200m) })
            db.InventoryItems.Add(new InventoryItem { SchoolId = sid, Name = name, Category = category, Quantity = _rng.Next(0, 40), CostPrice = price, SellingPrice = price });

        db.LessonPlans.AddRange(
            new LessonPlan { SchoolId = sid, Title = "Shapes Around Us", ProgramId = p["Nursery Sec A"].Id, Date = today.AddDays(2), Objectives = "Identify circle, square and triangle in the environment.", Status = LessonPlanStatus.Published },
            new LessonPlan { SchoolId = sid, Title = "Rhyme Time: Twinkle Twinkle", ProgramId = p["Playgroup"].Id, Date = today.AddDays(1), Objectives = "Recite with actions." });

        db.Tasks.AddRange(
            new TaskItem { SchoolId = sid, Title = "Review Term 2 invoices", DueDate = today.AddDays(3), AssigneeStaffId = staff[0].Id },
            new TaskItem { SchoolId = sid, Title = "Prepare annual day schedule", DueDate = today.AddDays(7), AssigneeStaffId = staff[1].Id });

        var times = new[] { new TimeOnly(8, 45), new TimeOnly(9, 2), new TimeOnly(9, 26), new TimeOnly(9, 30), new TimeOnly(12, 10) };
        for (var i = 0; i < 7; i++)
        {
            db.StaffAttendance.Add(new StaffAttendance
            {
                SchoolId = sid, StaffId = staff[i].Id, Date = today, Time = times[i % times.Length], MarkedBy = "System",
                Status = i < 5 ? AttendanceStatus.In : i < 6 ? AttendanceStatus.Out : AttendanceStatus.Leave,
            });
        }

        await db.SaveChangesAsync(ct);
        logger.LogInformation("Demo data seeded. Admin login: {Mobile} / {Password}", AdminMobile, AdminPassword);
    }

    private static Notice NewNotice(Guid sid, string title, string body, string author, DateTime at, bool important, bool archived, IEnumerable<Guid> programIds) => new()
    {
        SchoolId = sid, Title = title, Body = body, AuthorName = author, PostedAt = at, Important = important, Archived = archived,
        Programs = programIds.Select(id => new NoticeProgram { ProgramId = id }).ToList(),
    };

    private static CalendarEvent NewEvent(Guid sid, string title, DateOnly date, string description, string color, IEnumerable<Guid> programIds) => new()
    {
        SchoolId = sid, Title = title, Date = date, Description = description, Color = color,
        Programs = programIds.Select(id => new CalendarEventProgram { ProgramId = id }).ToList(),
    };

    private T Pick<T>(IReadOnlyList<T> items) => items[_rng.Next(items.Count)];
    private string Phone() => $"9{_rng.Next(100000000, 999999999)}";
}
