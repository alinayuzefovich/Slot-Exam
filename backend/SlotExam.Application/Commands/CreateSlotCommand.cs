using Application.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Commands;

public record CreateSlotCommand(DateTime startTime, DateTime endTime, int capacity, string classroom): IApplicationRequest;
