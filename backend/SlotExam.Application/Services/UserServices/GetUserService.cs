using Application.DTO;
using Application.Querries;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class GetUserService
{
    private IGroupRepository _groups;
    private IUserRepository _users;
    private IUniversityRepository _universities;

    public GetUserService(IGroupRepository groups, IUserRepository users, IUniversityRepository universities)
    {
        _groups = groups;
        _users = users;
        _universities = universities;
    }

    public async Task<UserDto> Handle(GetUserQuery query, CancellationToken ct)
    {
        var user = await _users.GetByIdAsync(query.userId, ct)
            ?? throw new Exception($"Нет пользователя с Id {query.userId}");
        

        if (!user.IsProfileCorrect)
            return new UserDto(query.userId, default(long), null, null, null, true, false);

        var group = await _groups.GetByIdAsync(user.GroupId, ct) 
            ?? throw new Exception($"Нет группы с id {user.GroupId}");
        var university = await _universities.GetByIdAsync(group.UniversityId, ct)
            ?? throw new Exception($"Нет вуза с id {group.UniversityId}");

        return new UserDto(user.Id, user.TelegramId, user.GetFullName(), group.Name, university.Name, !user.IsProfileCorrect, user.IsNotificationsEnabled);
    }
}