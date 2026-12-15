using Domain.DomainEvents;
using Domain.Entities;
using Domain.ValueTypes;

namespace Domain.Aggregates;

public class User: AggregateRoot
{
    public long TelegramId { get; }
    public FullName? FullName { get; private set; }
    public Guid? UniversityId { get; private set; }
    public Guid GroupId { get; private set; }
    public DateTime CreatedAt { get; private set; }
    public bool IsCreator { get; private set; }
    public bool IsNotificationsEnabled { get; set; }
    public bool IsProfileCorrect => FullName != null && (GroupId != Guid.Empty || IsCreator && UniversityId.HasValue);

    private User(Guid id, long telegramId, bool isCreator = false, bool isNotificationEnabled = false,
        FullName? fullName=null, Guid groupId=default(Guid))
    {
        Id = id;
        TelegramId = telegramId;
        FullName = fullName;
        GroupId = groupId;
        CreatedAt = DateTime.UtcNow;
        IsCreator = isCreator;
        IsNotificationsEnabled = isNotificationEnabled;
    }

    private User() { }

    public static User CreateUser(long telegramId)
    {
        return new User(Guid.NewGuid(), telegramId);
    }

    public void SetAffiliation(Guid universityId, Guid? groupId)
    {
        if (groupId is null && !IsCreator)
            throw new ArgumentException("Укажите группу");
        UniversityId = universityId;
        GroupId = groupId ?? Guid.Empty;
    }

    public void SetFullName(FullName name)
    {
        if (name == null)
            throw new ArgumentNullException("Имя пользователя не может быть пустым");

        FullName = name;
    }

    public string? GetFullName()
    {
        return FullName != null ? FullName.ToString() : null;
    }

    public StudyEvent CreateEvent(EventDescription description, IEnumerable<Guid> attachedGroupIds, Guid? eventId = null)
    {
        var studyEvent = StudyEvent.CreateEvent(description, Id, attachedGroupIds.ToList(), eventId);

        if (!IsCreator)
            throw new InvalidOperationException("Нет прав организатора");

        AddDomainEvent(new StudyEventCreatedEvent(Id, studyEvent.Id, DateTime.UtcNow));

        return studyEvent;
    }
}