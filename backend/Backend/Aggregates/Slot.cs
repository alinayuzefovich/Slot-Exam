using Domain.DomainEvents;
using Domain.ValueTypes;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Aggregates;

public class Slot: AggregateRoot
{
    public DateTime StartTime { get; private set; }
    public DateTime EndTime { get; private set; }
    public Guid StudyEventId { get; }
    public Location Location { get; private set; }
    public int CurrentCapacity { get; private set; }
    public int MaxCapacity { get; private set; }
    public bool IsArchived { get; private set; }
    public bool IsFull => CurrentCapacity >= MaxCapacity;
    public bool IsPast => DateTime.UtcNow > StartTime;

    private Slot(Guid id, Guid studyEventId, int capacity, DateTime startTime, DateTime endTime, Location l)
    {
        Id = id;
        MaxCapacity = capacity;
        StartTime = startTime;
        EndTime = endTime;
        StudyEventId = studyEventId;
        Location = l;
    }

    private Slot() { }

    public static Slot CreateSlot(Guid studyEventId, int capacity, DateTime startTime, DateTime endTime, Location location)
    {
        if (startTime <= DateTime.UtcNow)
            throw new ArgumentException("Время слота который вы пытаетесь создать уже прошло");

        if (startTime >= endTime)
            throw new ArgumentException("Время конца слота не может быть меньше начала");

        if (capacity <= 0)
            throw new ArgumentException("Нельзя создать слот с нулевой вместимостью");

        return new Slot(Guid.NewGuid(), studyEventId, capacity, startTime, endTime, location);
    }

    public void UpdateSlot(DateTime startTime, DateTime endTime, int capacity, string classroom)
    {
        if (startTime <= DateTime.UtcNow)
            throw new ArgumentException("Время слота который вы пытаетесь создать уже прошло");

        if (capacity <= 0)
            throw new ArgumentException("Нельзя создать слот с нулевой вместимостью");

        if (startTime >= endTime)
            throw new ArgumentException("Время конца слота не может быть меньше начала");

        StartTime = startTime;
        EndTime = endTime;

        if (CurrentCapacity > capacity)
            throw new InvalidOperationException("В слоте уже больше записей, чем мест");

        MaxCapacity = capacity;
        Location.SetClassroom(classroom);
    }

    public void ChangeClassroom(string? classroom)
    {
        if (IsPast || IsArchived)
            throw new InvalidOperationException("Аудиторию можно изменить только у предстоящего слота");
        Location.SetClassroom(classroom);
    }

    public Booking Book(Guid userId)
    {
        if (IsFull)
            throw new InvalidOperationException("SLOT_FULL: Этот слот уже занят");

        if (IsPast || IsArchived)
            throw new ArgumentException("Невозможно записаться, слот уже прошёл");

        var booking = Booking.CreateBooking(userId, Id);
        
        CurrentCapacity += 1;

        AddDomainEvent(new BookingConfirmedEvent(booking.Id, Id, userId, DateTime.UtcNow));

        return booking;
    }

    public void Archive() => IsArchived = true;

    public void CancelBooking()
    {
        if (CurrentCapacity == 0)
            throw new Exception("Нельзя отменить запись если нет записей");
        
        CurrentCapacity -= 1;

        AddDomainEvent(new BookingCancelledEvent(Id, DateTime.UtcNow));
    }
}
