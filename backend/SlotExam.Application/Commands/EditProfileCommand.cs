using Application.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Commands;

public record EditProfileCommand(Guid userId, string name, string surname, string groupName, string universityName, bool isNotificationsEnabled): IApplicationRequest;

