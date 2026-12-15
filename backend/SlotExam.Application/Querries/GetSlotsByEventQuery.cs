using Application.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Querries;

public record GetSlotsByEventQuery(Guid eventId, Guid userId): IApplicationRequest;
