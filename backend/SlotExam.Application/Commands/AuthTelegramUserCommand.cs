using Application.Common;

namespace Application.Commands;

public record AuthTelegramUserCommand(long telegramId): IApplicationRequest;