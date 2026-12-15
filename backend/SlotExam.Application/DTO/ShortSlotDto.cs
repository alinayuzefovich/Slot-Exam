using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.DTO;

public record ShortSlotDto(Guid id, DateTime startTime, DateTime endTime, int capacity, string? classroom);