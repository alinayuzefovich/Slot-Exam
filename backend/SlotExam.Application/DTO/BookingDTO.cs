using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.DTO;

public record BookingDto(Guid id, Guid eventId, Guid slotId, BookingStatus status, DateTime startAt, DateTime endAt, string comment, string? participantName = null, string? participantGroup = null);
