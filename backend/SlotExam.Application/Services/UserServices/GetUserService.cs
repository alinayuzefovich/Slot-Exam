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
            return user.ToUserDto();

        var group = user.GroupId == Guid.Empty ? null : await _groups.GetByIdAsync(user.GroupId, ct);
        var universityId = user.UniversityId ?? group?.UniversityId;
        var university = universityId is Guid id ? await _universities.GetByIdAsync(id, ct) : null;

        return user.ToUserDto(group, university);
    }
}