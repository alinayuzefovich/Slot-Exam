using System;
using System.Collections.Generic;
using System.Diagnostics.Metrics;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Domain.Repositories;
using Domain.Aggregates;
using Application.Commands;
using Application.Common;
using Application.DTO;
using Application.Converters;
using Application.Querries;

namespace Application.Services;

public class AuthTelegramUserCommandService: IReturnService<AuthTelegramUserCommand,UserDto>
{
    private readonly IUserRepository _users;
    private readonly GetUserService _userService;

    public AuthTelegramUserCommandService(IUserRepository users, GetUserService userService)
    {
        _users = users;
        _userService = userService;
    }

    public async Task<UserDto> HandleAsync(AuthTelegramUserCommand command, CancellationToken ct)
    {
        var user = await _users.GetByTelegramIdAsync(command.telegramId, ct);

        if (user is null)
        {
            user = User.CreateUser(command.telegramId);
            await _users.AddAsync(user, ct);

            return user.ToUserDto();
        }

        return await _userService.HandleAsync(new GetUserQuery(user.Id), ct);
    }
}