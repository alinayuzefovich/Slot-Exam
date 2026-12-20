using Application.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Commands;

public record EditEventDescriptionCommand(Guid eventId, string title, string descriprion, string type, string address, int cancelDeadlineHours,
    string city, string street, string houseNumber, Guid[]? groupIds = null): IApplicationRequest;