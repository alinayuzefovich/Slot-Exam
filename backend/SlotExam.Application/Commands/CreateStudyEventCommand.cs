using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Commands;

public record CreateStudyEventCommand(Guid creatorId, EventDescription description, IEnumerable<Guid> attachedGroups);
