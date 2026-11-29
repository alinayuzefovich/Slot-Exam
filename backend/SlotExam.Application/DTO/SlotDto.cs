using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.DTO;

public record SlotDto(Guid slotId, DateTime startTime, DateTime endTime, int totalCapacity, int currentCapacity, bool isFull, bool isMine, bool isPast);