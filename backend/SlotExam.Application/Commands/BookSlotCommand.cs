using Application.Common;

namespace Application.Commands;

public record BookSlotCommand(Guid UserId, Guid SlotId): IApplicationRequest;
