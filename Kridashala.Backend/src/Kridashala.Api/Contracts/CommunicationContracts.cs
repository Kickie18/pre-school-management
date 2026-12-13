using System.ComponentModel.DataAnnotations;
using Kridashala.Domain.Enums;

namespace Kridashala.Api.Contracts;

public record ParentNoteDto(Guid Id, Guid ChildId, string ChildName, Guid? ProgramId, string ProgramName, string ParentName, string Text, DateTime SentAt,
    string? Reply, DateTime? RepliedAt, string? RepliedBy);

public record ReplyRequest([Required, StringLength(2000)] string Text);

public record CreateParentNoteRequest(Guid ChildId, [Required, StringLength(2000)] string Text);

public record ConversationSummaryDto(Guid Id, ConversationKind Kind, string Title, IReadOnlyList<Guid> StaffIds, string? LastMessage, DateTime? LastMessageAt, int MessageCount);

public record MessageDto(Guid Id, string From, bool Mine, string Text, DateTime SentAt);

public record ConversationDto(Guid Id, ConversationKind Kind, string Title, IReadOnlyList<Guid> StaffIds, IReadOnlyList<string> StaffNames, IReadOnlyList<MessageDto> Messages);

public record CreateConversationRequest(ConversationKind Kind, [Required, MinLength(1)] List<Guid> StaffIds, string? GroupName, [Required, StringLength(4000)] string Message);

public record SendMessageRequest([Required, StringLength(4000)] string Text);

public record NoticeDto(Guid Id, string Title, string Body, IReadOnlyList<Guid> ProgramIds, IReadOnlyList<string> ProgramNames, string Author, DateTime PostedAt, bool Important, bool Archived);

public record SaveNoticeRequest([Required, StringLength(200)] string Title, [Required] string Body, [Required, MinLength(1, ErrorMessage = "Select at least one program")] List<Guid> ProgramIds, bool Important);

public record PatchNoticeRequest(bool? Important, bool? Archived);

public record AlbumDto(Guid Id, string Name, DateOnly Date, IReadOnlyList<Guid> ProgramIds, IReadOnlyList<string> Photos);

public record CreateAlbumRequest([Required, StringLength(200)] string Name, DateOnly? Date, List<Guid>? ProgramIds, [Required, MinLength(1)] List<string> Photos);
