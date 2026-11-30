using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.DomainEvents;

public record StudyEventCreatedEvent(Guid ownerId, Guid eventId, DateTime CreatedAt): IDomainEvent;