using Domain.Aggregates;
using Domain.DomainEvents;
using Domain.ValueTypes;
using NUnit.Framework;

namespace SlotExam.Tests;

public class SlotTests
{
    [TestCase(0)]
    [TestCase(-1)]
    public void CreateSlot_NonPositiveCapacity_ThrowsArgumentException(int capacity)
    {
        var start = DateTime.UtcNow.AddDays(1);
        var location = new Location(new Address("Екатеринбург", "Мира", "19"), "101");

        Assert.Throws<ArgumentException>(() =>
            Slot.CreateSlot(Guid.NewGuid(), capacity, start, start.AddHours(1), location));
    }

    [Test]
    public void Book_FreeSlot_CreatesBookingAndOccupiesPlace()
    {
        var slot = CreateFutureSlot(capacity: 1);
        var userId = Guid.NewGuid();

        var booking = slot.Book(userId);

        Assert.That(booking.OwnerId, Is.EqualTo(userId));
        Assert.That(booking.SlotId, Is.EqualTo(slot.Id));
        Assert.That(booking.Status, Is.EqualTo(BookingStatus.Active));
        Assert.That(slot.CurrentCapacity, Is.EqualTo(1));
        Assert.That(slot.IsFull, Is.True);
        Assert.That(slot.Events.Single(), Is.TypeOf<BookingConfirmedEvent>());
    }

    [Test]
    public void Book_FullSlot_ThrowsAndDoesNotAddBooking()
    {
        var slot = CreateFutureSlot(capacity: 1);
        slot.Book(Guid.NewGuid());
        slot.ClearDomainEvents();

        Assert.Throws<InvalidOperationException>(() => slot.Book(Guid.NewGuid()));

        Assert.That(slot.CurrentCapacity, Is.EqualTo(1));
        Assert.That(slot.Events, Is.Empty);
    }

    [Test]
    public void Book_ArchivedSlot_ThrowsAndDoesNotOccupyPlace()
    {
        var slot = CreateFutureSlot(capacity: 1);
        slot.Archive();

        Assert.Throws<ArgumentException>(() => slot.Book(Guid.NewGuid()));

        Assert.That(slot.CurrentCapacity, Is.Zero);
        Assert.That(slot.Events, Is.Empty);
    }

    [Test]
    public void CancelBooking_OccupiedSlot_FreesPlace()
    {
        var slot = CreateFutureSlot(capacity: 1);
        slot.Book(Guid.NewGuid());
        slot.ClearDomainEvents();

        slot.CancelBooking();

        Assert.That(slot.CurrentCapacity, Is.Zero);
        Assert.That(slot.IsFull, Is.False);
        Assert.That(slot.Events.Single(), Is.TypeOf<BookingCancelledEvent>());
    }

    [Test]
    public void UpdateSlot_ValidChanges_UpdatesTimeCapacityAndClassroom()
    {
        var slot = CreateFutureSlot(capacity: 1);
        var newStart = DateTime.UtcNow.AddDays(2);
        var newEnd = newStart.AddHours(1);

        slot.UpdateSlot(newStart, newEnd, capacity: 3, classroom: "Б-202");

        Assert.That(slot.StartTime, Is.EqualTo(newStart));
        Assert.That(slot.EndTime, Is.EqualTo(newEnd));
        Assert.That(slot.MaxCapacity, Is.EqualTo(3));
        Assert.That(slot.Location.ClassRoom, Is.EqualTo("Б-202"));
    }

    private static Slot CreateFutureSlot(int capacity)
    {
        var start = DateTime.UtcNow.AddDays(1);
        var location = new Location(new Address("Екатеринбург", "Мира", "19"), "101");
        return Slot.CreateSlot(Guid.NewGuid(), capacity, start, start.AddHours(1), location);
    }
}
