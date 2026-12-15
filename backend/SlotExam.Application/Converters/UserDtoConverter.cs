using Application.DTO;
using Domain.Aggregates;
using Domain.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Runtime.CompilerServices;
using System.Text;
using System.Threading.Tasks;

namespace Application.Converters;

public static class UserDtoConverter
{
    public static UserDto ToUserDto(this User user, Group? userGroup = null, University? university = null)
    {
        return new UserDto(user.Id, user.TelegramId,
            user.GetFullName(), userGroup?.Name, university?.Name, !user.IsProfileCorrect, user.IsNotificationsEnabled,
            user.IsCreator, user.FullName?.Name, user.FullName?.Surname);
    }
}
