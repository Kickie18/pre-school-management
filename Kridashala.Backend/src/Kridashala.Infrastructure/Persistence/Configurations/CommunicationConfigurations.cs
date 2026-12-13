using Kridashala.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Kridashala.Infrastructure.Persistence.Configurations;

internal sealed class NoticeConfiguration : IEntityTypeConfiguration<Notice>
{
    public void Configure(EntityTypeBuilder<Notice> b)
    {
        b.ToTable("Notices");
        b.Property(x => x.Title).HasMaxLength(200).IsRequired();
        b.Property(x => x.Body).HasColumnType("nvarchar(max)").IsRequired();
        b.Property(x => x.AuthorName).HasMaxLength(150);
        b.HasIndex(x => new { x.SchoolId, x.Archived, x.PostedAt });
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
        b.HasOne(x => x.AuthorUser).WithMany().HasForeignKey(x => x.AuthorUserId);
    }
}

internal sealed class NoticeProgramConfiguration : IEntityTypeConfiguration<NoticeProgram>
{
    public void Configure(EntityTypeBuilder<NoticeProgram> b)
    {
        b.ToTable("NoticePrograms");
        b.HasKey(x => new { x.NoticeId, x.ProgramId });
        b.HasOne(x => x.Notice).WithMany(n => n.Programs).HasForeignKey(x => x.NoticeId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(x => x.Program).WithMany().HasForeignKey(x => x.ProgramId);
    }
}

internal sealed class ActivityLogConfiguration : IEntityTypeConfiguration<ActivityLog>
{
    public void Configure(EntityTypeBuilder<ActivityLog> b)
    {
        b.ToTable("ActivityLogs");
        b.Property(x => x.Title).HasMaxLength(300).IsRequired();
        b.Property(x => x.Details).HasMaxLength(4000);
        b.Property(x => x.ByName).HasMaxLength(150);
        b.HasIndex(x => new { x.SchoolId, x.OccurredAt });
        b.HasIndex(x => new { x.SchoolId, x.Type });
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
        b.HasOne(x => x.ByUser).WithMany().HasForeignKey(x => x.ByUserId);
        b.HasMany(x => x.Tags).WithOne(t => t.ActivityLog).HasForeignKey(t => t.ActivityLogId).OnDelete(DeleteBehavior.Cascade);
        b.HasMany(x => x.Media).WithOne(m => m.ActivityLog).HasForeignKey(m => m.ActivityLogId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class ActivityLogChildConfiguration : IEntityTypeConfiguration<ActivityLogChild>
{
    public void Configure(EntityTypeBuilder<ActivityLogChild> b)
    {
        b.ToTable("ActivityLogChildren");
        b.HasKey(x => new { x.ActivityLogId, x.ChildId });
        b.HasIndex(x => x.ChildId);
        b.HasOne(x => x.ActivityLog).WithMany(l => l.Children).HasForeignKey(x => x.ActivityLogId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(x => x.Child).WithMany().HasForeignKey(x => x.ChildId);
    }
}

internal sealed class ActivityLogStaffConfiguration : IEntityTypeConfiguration<ActivityLogStaff>
{
    public void Configure(EntityTypeBuilder<ActivityLogStaff> b)
    {
        b.ToTable("ActivityLogStaff");
        b.HasKey(x => new { x.ActivityLogId, x.StaffId });
        b.HasOne(x => x.ActivityLog).WithMany(l => l.Staff).HasForeignKey(x => x.ActivityLogId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(x => x.Staff).WithMany().HasForeignKey(x => x.StaffId);
    }
}

internal sealed class ActivityLogTagConfiguration : IEntityTypeConfiguration<ActivityLogTag>
{
    public void Configure(EntityTypeBuilder<ActivityLogTag> b)
    {
        b.ToTable("ActivityLogTags");
        b.Property(x => x.Value).HasMaxLength(200).IsRequired();
    }
}

internal sealed class ActivityLogMediaConfiguration : IEntityTypeConfiguration<ActivityLogMedia>
{
    public void Configure(EntityTypeBuilder<ActivityLogMedia> b)
    {
        b.ToTable("ActivityLogMedia");
        b.Property(x => x.Url).HasColumnType("nvarchar(max)").IsRequired();
        b.Property(x => x.FileName).HasMaxLength(260);
    }
}

internal sealed class DiaryTemplateConfiguration : IEntityTypeConfiguration<DiaryTemplate>
{
    public void Configure(EntityTypeBuilder<DiaryTemplate> b)
    {
        b.ToTable("DiaryTemplates");
        b.Property(x => x.Name).HasMaxLength(100).IsRequired();
        b.Property(x => x.Body).HasMaxLength(4000).IsRequired();
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
    }
}

internal sealed class ParentNoteConfiguration : IEntityTypeConfiguration<ParentNote>
{
    public void Configure(EntityTypeBuilder<ParentNote> b)
    {
        b.ToTable("ParentNotes");
        b.Property(x => x.Text).HasMaxLength(2000).IsRequired();
        b.Property(x => x.Reply).HasMaxLength(2000);
        b.Property(x => x.RepliedBy).HasMaxLength(150);
        b.HasIndex(x => new { x.SchoolId, x.SentAt });
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
        b.HasOne(x => x.Child).WithMany().HasForeignKey(x => x.ChildId);
        b.HasOne(x => x.AuthorUser).WithMany().HasForeignKey(x => x.AuthorUserId);
    }
}

internal sealed class ConversationConfiguration : IEntityTypeConfiguration<Conversation>
{
    public void Configure(EntityTypeBuilder<Conversation> b)
    {
        b.ToTable("Conversations");
        b.Property(x => x.Title).HasMaxLength(200).IsRequired();
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
        b.HasOne(x => x.CreatedByUser).WithMany().HasForeignKey(x => x.CreatedByUserId);
        b.HasMany(x => x.Messages).WithOne(m => m.Conversation).HasForeignKey(m => m.ConversationId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class ConversationParticipantConfiguration : IEntityTypeConfiguration<ConversationParticipant>
{
    public void Configure(EntityTypeBuilder<ConversationParticipant> b)
    {
        b.ToTable("ConversationParticipants");
        b.HasKey(x => new { x.ConversationId, x.StaffId });
        b.HasOne(x => x.Conversation).WithMany(c => c.Participants).HasForeignKey(x => x.ConversationId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(x => x.Staff).WithMany().HasForeignKey(x => x.StaffId);
    }
}

internal sealed class ConversationMessageConfiguration : IEntityTypeConfiguration<ConversationMessage>
{
    public void Configure(EntityTypeBuilder<ConversationMessage> b)
    {
        b.ToTable("ConversationMessages");
        b.Property(x => x.SenderName).HasMaxLength(150);
        b.Property(x => x.Text).HasMaxLength(4000).IsRequired();
        b.HasIndex(x => new { x.ConversationId, x.SentAt });
        b.HasOne(x => x.SenderUser).WithMany().HasForeignKey(x => x.SenderUserId);
    }
}

internal sealed class AlbumConfiguration : IEntityTypeConfiguration<Album>
{
    public void Configure(EntityTypeBuilder<Album> b)
    {
        b.ToTable("Albums");
        b.Property(x => x.Name).HasMaxLength(200).IsRequired();
        b.HasOne(x => x.School).WithMany().HasForeignKey(x => x.SchoolId);
        b.HasMany(x => x.Photos).WithOne(p => p.Album).HasForeignKey(p => p.AlbumId).OnDelete(DeleteBehavior.Cascade);
    }
}

internal sealed class AlbumProgramConfiguration : IEntityTypeConfiguration<AlbumProgram>
{
    public void Configure(EntityTypeBuilder<AlbumProgram> b)
    {
        b.ToTable("AlbumPrograms");
        b.HasKey(x => new { x.AlbumId, x.ProgramId });
        b.HasOne(x => x.Album).WithMany(a => a.Programs).HasForeignKey(x => x.AlbumId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne(x => x.Program).WithMany().HasForeignKey(x => x.ProgramId);
    }
}

internal sealed class AlbumPhotoConfiguration : IEntityTypeConfiguration<AlbumPhoto>
{
    public void Configure(EntityTypeBuilder<AlbumPhoto> b)
    {
        b.ToTable("AlbumPhotos");
        b.Property(x => x.Url).HasColumnType("nvarchar(max)").IsRequired();
    }
}
