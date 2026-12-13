using Kridashala.Domain.Common;
using Kridashala.Domain.Enums;

namespace Kridashala.Domain.Entities;

public class Notice : TenantEntity
{
    public string Title { get; set; } = string.Empty;
    public string Body { get; set; } = string.Empty;
    public string AuthorName { get; set; } = string.Empty;
    public Guid? AuthorUserId { get; set; }
    public AppUser? AuthorUser { get; set; }
    public DateTime PostedAt { get; set; }
    public bool Important { get; set; }
    public bool Archived { get; set; }

    public ICollection<NoticeProgram> Programs { get; set; } = new List<NoticeProgram>();
}

public class NoticeProgram
{
    public Guid NoticeId { get; set; }
    public Notice Notice { get; set; } = null!;
    public Guid ProgramId { get; set; }
    public SchoolProgram Program { get; set; } = null!;
}

/// <summary>Timeline entry for every daily activity (attendance, diary, food, sleep, photos ...).</summary>
public class ActivityLog : TenantEntity
{
    public ActivityType Type { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Details { get; set; } = string.Empty;
    public string ByName { get; set; } = string.Empty;
    public Guid? ByUserId { get; set; }
    public AppUser? ByUser { get; set; }
    public DateTime OccurredAt { get; set; }
    public TimeOnly? FromTime { get; set; }
    public TimeOnly? ToTime { get; set; }

    public ICollection<ActivityLogChild> Children { get; set; } = new List<ActivityLogChild>();
    public ICollection<ActivityLogStaff> Staff { get; set; } = new List<ActivityLogStaff>();
    public ICollection<ActivityLogTag> Tags { get; set; } = new List<ActivityLogTag>();
    public ICollection<ActivityLogMedia> Media { get; set; } = new List<ActivityLogMedia>();
}

public class ActivityLogChild
{
    public Guid ActivityLogId { get; set; }
    public ActivityLog ActivityLog { get; set; } = null!;
    public Guid ChildId { get; set; }
    public Child Child { get; set; } = null!;
}

public class ActivityLogStaff
{
    public Guid ActivityLogId { get; set; }
    public ActivityLog ActivityLog { get; set; } = null!;
    public Guid StaffId { get; set; }
    public Staff Staff { get; set; } = null!;
}

public class ActivityLogTag
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ActivityLogId { get; set; }
    public ActivityLog ActivityLog { get; set; } = null!;
    public string Value { get; set; } = string.Empty;
    public int SortOrder { get; set; }
}

public class ActivityLogMedia
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ActivityLogId { get; set; }
    public ActivityLog ActivityLog { get; set; } = null!;
    public string Url { get; set; } = string.Empty;
    public string? FileName { get; set; }
    public int SortOrder { get; set; }
}

public class DiaryTemplate : TenantEntity
{
    public string Name { get; set; } = string.Empty;
    public string Body { get; set; } = string.Empty;
}

public class ParentNote : TenantEntity
{
    public Guid ChildId { get; set; }
    public Child Child { get; set; } = null!;
    public string Text { get; set; } = string.Empty;
    public DateTime SentAt { get; set; }
    public Guid? AuthorUserId { get; set; }
    public AppUser? AuthorUser { get; set; }
    public string? Reply { get; set; }
    public DateTime? RepliedAt { get; set; }
    public string? RepliedBy { get; set; }
}

/// <summary>Staff Connect thread (direct, group or broadcast).</summary>
public class Conversation : TenantEntity
{
    public ConversationKind Kind { get; set; }
    public string Title { get; set; } = string.Empty;
    public Guid? CreatedByUserId { get; set; }
    public AppUser? CreatedByUser { get; set; }

    public ICollection<ConversationParticipant> Participants { get; set; } = new List<ConversationParticipant>();
    public ICollection<ConversationMessage> Messages { get; set; } = new List<ConversationMessage>();
}

public class ConversationParticipant
{
    public Guid ConversationId { get; set; }
    public Conversation Conversation { get; set; } = null!;
    public Guid StaffId { get; set; }
    public Staff Staff { get; set; } = null!;
}

public class ConversationMessage
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ConversationId { get; set; }
    public Conversation Conversation { get; set; } = null!;
    public Guid? SenderUserId { get; set; }
    public AppUser? SenderUser { get; set; }
    public string SenderName { get; set; } = string.Empty;
    public string Text { get; set; } = string.Empty;
    public DateTime SentAt { get; set; }
}

public class Album : TenantEntity
{
    public string Name { get; set; } = string.Empty;
    public DateOnly Date { get; set; }

    public ICollection<AlbumProgram> Programs { get; set; } = new List<AlbumProgram>();
    public ICollection<AlbumPhoto> Photos { get; set; } = new List<AlbumPhoto>();
}

public class AlbumProgram
{
    public Guid AlbumId { get; set; }
    public Album Album { get; set; } = null!;
    public Guid ProgramId { get; set; }
    public SchoolProgram Program { get; set; } = null!;
}

public class AlbumPhoto
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid AlbumId { get; set; }
    public Album Album { get; set; } = null!;
    public string Url { get; set; } = string.Empty;
    public int SortOrder { get; set; }
}
