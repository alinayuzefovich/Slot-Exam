using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Application.Commands;
using Domain.Aggregates;
using Domain.ValueTypes;
using Application.Common;

namespace Application.Services;

public class EditProfileCommandService: INoReturnService<EditProfileCommand>
{
    private readonly IUserRepository _users;
    private readonly IGroupRepository _groups;
    private readonly IUniversityRepository _universities;

    public EditProfileCommandService(IUserRepository users, IGroupRepository groups, IUniversityRepository universities)
    {
        _groups = groups;
        _users = users;
        _universities = universities;
    }

    public async Task HandleAsync(EditProfileCommand command, CancellationToken ct)
    {
        var user = await _users.GetByIdAsync(command.userId, ct)
            ?? throw new KeyNotFoundException("Такого пользователя не существует");

        var fullName = new FullName(command.name, command.surname);


        var university = await _universities.GetByNameAsync(command.universityName, ct)
            ?? throw new KeyNotFoundException($"Университета с названием {command.universityName} нет в базе данных");

        var groups = await _groups.GetByUniversityIdAsync(university.Id, ct);
        var group = groups.FirstOrDefault(g => g.Name == command.groupName);

        if (group is null && !(user.IsCreator && string.IsNullOrWhiteSpace(command.groupName)))
            throw new KeyNotFoundException($"Нет группы с названием {command.groupName} в вузе {university.Name}");
        

        user.SetFullName(fullName);
        user.SetAffiliation(university.Id, group?.Id);
        user.IsNotificationsEnabled = command.isNotificationsEnabled;

        await _users.UpdateAsync(user, ct);
    }
}
