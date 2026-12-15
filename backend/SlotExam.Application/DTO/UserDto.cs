using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.DTO;

public record UserDto(Guid id, long telegramId, string? fullName, string? groupName, string? universityName, bool needsProfile, bool isNotificationsEnabled, bool canCreateEvents, string? name, string? surname);