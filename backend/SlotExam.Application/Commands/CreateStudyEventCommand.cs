using Application.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Commands;

public record CreateStudyEventCommand(Guid creatorId, string title, string description, string type, string address, int cancelDeadlineHours,
    string city, string street, string houseNumber, IEnumerable<Guid> attachedGroups, IEnumerable<CreateSlotCommand> createSlotCommands, Guid? eventId = null): IApplicationRequest;
