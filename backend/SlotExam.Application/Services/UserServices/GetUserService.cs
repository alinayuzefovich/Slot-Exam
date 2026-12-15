using Application.Common;
using Application.Converters;
using Application.DTO;
using Application.Querries;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class GetUserService: IReturnService<GetUserQuery, UserDto>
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

    public async Task<UserDto> HandleAsync(GetUserQuery query, CancellationToken ct)
    {
        var user = await _users.GetByIdAsync(query.userId, ct)
            ?? throw new KeyNotFoundException($"Нет пользователя с id {query.userId}");
        

        if (!user.IsProfileCorrect)
            return new UserDto(query.userId, default(long), null, null, null, true, false);

        var group = await _groups.GetByIdAsync(user.GroupId, ct) 
            ?? throw new KeyNotFoundException($"Нет группы с id {user.GroupId}");
        var university = await _universities.GetByIdAsync(group.UniversityId, ct)
            ?? throw new KeyNotFoundException($"Нет вуза с id {group.UniversityId}");

        return user.ToUserDto(group, university);
    }
}