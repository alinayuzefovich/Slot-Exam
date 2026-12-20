using Domain.DomainEvents;
using Domain.Enums;
using Domain.ValueTypes;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Aggregates;

public class StudyEvent: AggregateRoot
{
    public EventDescription Description { get; private set; }
    public StudyEventStatus Status { get; private set; }
    public Guid OwnerId { get; }
    public List<Guid> GroupIds { get; }


    private StudyEvent(Guid id, EventDescription description, Guid ownerId, List<Guid> attachedGroupsIds)
    {
        Id = id;
        Description = description;
        Status = StudyEventStatus.Draft;
        OwnerId = ownerId;
        GroupIds = attachedGroupsIds;
    }

    private StudyEvent() { }

    public static StudyEvent CreateEvent(EventDescription description, Guid ownerId, List<Guid>? attachedGroupsIds = null, Guid? id = null)
    {
        return new StudyEvent(id ?? Guid.NewGuid(), description, ownerId, attachedGroupsIds ?? []);
    }

    public Slot AddSlot(int capacity, DateTime startTime, DateTime endTime, string classRoom)
    {
        if (Status == StudyEventStatus.Cancelled)
            throw new InvalidOperationException("Невозможно добавить слот к отменённому мероприятию");

        var address = Description.Address;
        var slot = Slot.CreateSlot(Id, capacity, startTime, endTime,
            new Location(new Address(address.City, address.Street, address.HouseNumber), classRoom));

        AddDomainEvent(new SlotAddedEvent(slot.Id, Id, DateTime.UtcNow));

        return slot;
    }

    public void UpdateDescription(EventDescription description, Guid[]? groupIds)
    {
        Description = description;
        if (groupIds is not null && !GroupIds.SequenceEqual(groupIds))
        {
            GroupIds.Clear();
            GroupIds.AddRange(groupIds);
        }
    }

    public void PublishEvent()
    {
        if (Status == StudyEventStatus.Cancelled)
            throw new InvalidOperationException("Мероприятие отменено");
        AddDomainEvent(new StudyEventPublishedEvent(Id, DateTime.UtcNow));

        Status = StudyEventStatus.Active;
    }

    public void CancelEvent()
    {
        AddDomainEvent(new StudyEventCancelledEvent(Id, DateTime.UtcNow));

        Status = StudyEventStatus.Cancelled;
    }
}

