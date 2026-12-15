using Domain.Aggregates;
using Domain.DomainEvents;
using Domain.Enums;
using NUnit.Framework;

namespace SlotExam.Tests;

public class StudyEventTests
{
    [Test]
    public void PublishEvent_DraftEvent_BecomesActive()
    {
        var studyEvent = CreateEvent();

        studyEvent.PublishEvent();

        Assert.That(studyEvent.Status, Is.EqualTo(StudyEventStatus.Active));
        Assert.That(studyEvent.Events.Single(), Is.TypeOf<StudyEventPublishedEvent>());
    }

    [Test]
    public void PublishEvent_CancelledEvent_ThrowsAndRemainsCancelled()
    {
        var studyEvent = CreateEvent();
        studyEvent.CancelEvent();
        studyEvent.ClearDomainEvents();

        Assert.Throws<InvalidOperationException>(() => studyEvent.PublishEvent());

        Assert.That(studyEvent.Status, Is.EqualTo(StudyEventStatus.Cancelled));
        Assert.That(studyEvent.Events, Is.Empty);
    }

    [Test]
    public void AddSlot_ValidData_CreatesSlotWithEventAddress()
    {
        var studyEvent = CreateEvent();
        var start = DateTime.UtcNow.AddDays(1);

        var slot = studyEvent.AddSlot(2, start, start.AddHours(1), "Б-202");

        Assert.That(slot.StudyEventId, Is.EqualTo(studyEvent.Id));
        Assert.That(slot.MaxCapacity, Is.EqualTo(2));
        Assert.That(slot.Location.Address.City, Is.EqualTo("Екатеринбург"));
        Assert.That(slot.Location.Address.Street, Is.EqualTo("Мира"));
        Assert.That(slot.Location.Address.HouseNumber, Is.EqualTo("19"));
        Assert.That(slot.Location.ClassRoom, Is.EqualTo("Б-202"));
        Assert.That(studyEvent.Events.Single(), Is.TypeOf<SlotAddedEvent>());
    }

    private static StudyEvent CreateEvent()
    {
        var address = new Address("Екатеринбург", "Мира", "19");
        var description = new EventDescription("Экзамен", "Математический анализ", "Экзамен", address);
        return StudyEvent.CreateEvent(description, Guid.NewGuid());
    }
}
