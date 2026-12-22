using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Domain.DomainEvents;

namespace Domain.Aggregates;

public class Booking: AggregateRoot
{
    public Guid SlotId { get; private set; }
    public Guid OwnerId { get; private set; }
    public BookingStatus Status { get; private set; }
    public string CommentText { get; private set; }

    private Booking(Guid id, Guid ownerId, Guid slotId)
    {
        Id = id;
        OwnerId = ownerId;
        SlotId = slotId;
        CommentText = string.Empty;
    }

    private Booking() { }

    public void Cancel() => Status = BookingStatus.Cancelled;

    public void ChangeComment(string text) 
    {
        if (text.Length > 200)
            throw new ArgumentException("Слишком длинный комментарий");

        AddDomainEvent(new CommentAddedEvent(Id, DateTime.UtcNow));

        CommentText = text;
    }

    public static Booking CreateBooking(Guid ownerId, Guid slotId)
    {
        return new Booking(Guid.NewGuid(), ownerId, slotId);
    }
}
