using System.ComponentModel.DataAnnotations;
using Domain.Enums;
using Domain.ValueTypes;
using Domain.Repositories;
using Application.Commands;
using Application.DTO;
using Application.Querries;
using Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace Web.Controllers;

public record CreateSlotRequest(DateTime StartTime, DateTime EndTime, [Range(1, 100)] int Capacity, [StringLength(Location.ClassroomMaxLength)] string? Classroom);

public record CreateEventRequest([Required, StringLength(180)] string Title, [StringLength(2000)] string? Description,
    [RegularExpression("lab|colloquium|test|exam")] string Type, [Range(-1, 168)] int CancelDeadlineHours,
    [StringLength(100)] string? City, [Required, StringLength(100)] string Street,
    [StringLength(20)] string? HouseNumber,
    IEnumerable<Guid>? AttachedGroups, IEnumerable<CreateSlotRequest> Slots, string? GroupName, Guid? RequestId);

public record EditEventRequest([Required, StringLength(180)] string Title, [StringLength(2000)] string? Description,
    [RegularExpression("lab|colloquium|test|exam")] string Type, [Range(-1, 168)] int CancelDeadlineHours,
    [StringLength(100)] string? City, [Required, StringLength(100)] string Street,
    [StringLength(20)] string? HouseNumber, string? GroupName, Guid[]? AttachedGroups = null);

public record JoinEventRequest(string InviteCode);

public record AddSlotsRequest(IEnumerable<CreateSlotRequest> Slots);

[ApiController]
[Route("api/events")]
public class EventsController : ControllerBase
{
    private readonly EventAccess _access;
    private readonly IGroupRepository _groups;
    private readonly GetUserEventsService _userEvents;
    private readonly GetFullEventInfoService _fullInfo;
    private readonly CreateStudyEventService _create;
    private readonly EditEventDescriptionService _edit;
    private readonly PublishEventService _publish;
    private readonly CancelEventService _cancel;
    private readonly GetSlotsByEventService _slots;
    private readonly AddSlotsToEventService _addSlots;
    private readonly GetBookingsByEventService _eventBookings;

    public EventsController(
        EventAccess access, IGroupRepository groups,
        GetUserEventsService userEvents,
        GetFullEventInfoService fullInfo,
        CreateStudyEventService create,
        EditEventDescriptionService edit,
        PublishEventService publish,
        CancelEventService cancel,
        GetSlotsByEventService slots,
        AddSlotsToEventService addSlots,
        GetBookingsByEventService eventBookings)
    {
        _access = access;
        _groups = groups;
        _userEvents = userEvents;
        _fullInfo = fullInfo;
        _create = create;
        _edit = edit;
        _publish = publish;
        _cancel = cancel;
        _slots = slots;
        _addSlots = addSlots;
        _eventBookings = eventBookings;
    }

    private static IEnumerable<CreateSlotCommand> ToCommands(IEnumerable<CreateSlotRequest>? slots)
        => (slots ?? Enumerable.Empty<CreateSlotRequest>())
            .Select(s => new CreateSlotCommand(s.StartTime, s.EndTime, s.Capacity, s.Classroom ?? ""));

    private async Task<Guid?> ResolveGroup(string? name, CancellationToken ct)
        => string.IsNullOrWhiteSpace(name) ? null :
            (await _groups.GetByNameAsync(name.Trim(), ct))?.Id
                ?? throw new ArgumentException($"Группа «{name}» не найдена");

    private async Task<Guid[]?> ResolveGroups(string? name, IEnumerable<Guid>? ids, CancellationToken ct)
    {
        if (ids is null)
            return await ResolveGroup(name, ct) is Guid id ? [id] : null;

        var groups = ids.Distinct().ToArray();
        if (groups.Length == 0)
            throw new ArgumentException("Выберите хотя бы одну группу");
        foreach (var group in groups)
            if (await _groups.GetByIdAsync(group, ct) is null)
                throw new ArgumentException("Выбранная группа не найдена");
        return groups;
    }

    [HttpPost("join")]
    public async Task<IActionResult> Join([FromBody] JoinEventRequest request, CancellationToken ct)
    {
        if (!request.InviteCode.StartsWith("event_", StringComparison.Ordinal)
            || !Guid.TryParseExact(request.InviteCode[6..], "D", out var id))
            throw new ArgumentException("Проверьте код приглашения");

        return Ok(new { id = await _access.Join(id, this.GetCurrentUserId(), ct) });
    }

    // GET: api/events (события группы текущего пользователя)
    [HttpGet]
    [ProducesResponseType(typeof(IEnumerable<ShortEventInfoDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetEvents(CancellationToken ct)
        => Ok(await _userEvents.HandleAsync(new GetUserEventsQuery(this.GetCurrentUserId()), ct));

    // POST: api/events
    [HttpPost]
    [ProducesResponseType(typeof(FullEventInfoDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateEvent([FromBody] CreateEventRequest r, [FromQuery] bool publish, CancellationToken ct)
    {
        var address = $"{r.City}, {r.Street}, {r.HouseNumber}";
        var groups = await ResolveGroups(r.GroupName, r.AttachedGroups, ct) ?? [];
        var slots = ToCommands(r.Slots).ToArray();
        if (slots.Length is < 1 or > 1000)
            throw new ArgumentException("Добавьте от 1 до 1000 слотов");
        ValidateSchedule(slots, []);
        var userId = this.GetCurrentUserId();
        if (r.RequestId == Guid.Empty)
            throw new ArgumentException("Некорректный идентификатор запроса");
        var eventId = r.RequestId ?? Guid.NewGuid();
        var dto = await _access.Change(eventId, async () =>
        {
            if (await _access.Exists(eventId, ct))
            {
                await _access.RequireOwner(eventId, userId, ct);
                return await _fullInfo.HandleAsync(new GetFullEventInfoQuery(eventId), ct);
            }

            var created = await _create.HandleAsync(new CreateStudyEventCommand(
                userId, r.Title.Trim(), r.Description ?? "", r.Type, address, r.CancelDeadlineHours,
                r.City ?? "", r.Street.Trim(), r.HouseNumber ?? "", groups, slots, eventId), ct);
            if (publish)
                await _publish.HandleAsync(new PublishEventCommand(created.id), ct);
            return publish ? created with { status = StudyEventStatus.Active } : created;
        }, ct);

        return CreatedAtAction(nameof(GetEventById), new { id = dto.id }, dto);
    }

    // GET: api/events/{id}
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(FullEventInfoDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetEventById(Guid id, CancellationToken ct)
    {
        await _access.RequireRead(id, this.GetCurrentUserId(), ct);
        return Ok(await _fullInfo.HandleAsync(new GetFullEventInfoQuery(id), ct));
    }

    // PATCH: api/events/{id}
    [HttpPatch("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdateEvent(Guid id, [FromBody] EditEventRequest r, CancellationToken ct)
    {
        var address = $"{r.City}, {r.Street}, {r.HouseNumber}";
        return await ChangeOwned(id, async () =>
        {
            var groups = await ResolveGroups(r.GroupName, r.AttachedGroups, ct);
            await _edit.HandleAsync(new EditEventDescriptionCommand(
                id, r.Title.Trim(), r.Description ?? "", r.Type, address, r.CancelDeadlineHours,
                r.City ?? "", r.Street.Trim(), r.HouseNumber ?? "", groups), ct);
            return NoContent();
        }, ct);
    }


    // POST: api/events/{id}/publish
    [HttpPost("{id:guid}/publish")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> PublishEvent(Guid id, CancellationToken ct)
        => await ChangeOwned(id, async () =>
        {
            await _publish.HandleAsync(new PublishEventCommand(id), ct);
            return NoContent();
        }, ct);

    // POST: api/events/{id}/cancel
    [HttpPost("{id:guid}/cancel")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> CancelEvent(Guid id, CancellationToken ct)
        => await ChangeOwned(id, async () =>
        {
            await _cancel.HandleAsync(new CancelEventCommand(id), ct);
            return NoContent();
        }, ct);

    // GET: api/events/{id}/slots
    [HttpGet("{id:guid}/slots")]
    [ProducesResponseType(typeof(IEnumerable<FullSlotDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetEventSlots(Guid id, CancellationToken ct)
    {
        var userId = this.GetCurrentUserId();
        await _access.RequireRead(id, userId, ct);
        return Ok(await _slots.HandleAsync(new GetSlotsByEventQuery(id, userId), ct));
    }

    // POST: api/events/{id}/slots
    [HttpPost("{id:guid}/slots")]
    [ProducesResponseType(typeof(IEnumerable<ShortSlotDto>), StatusCodes.Status201Created)]
    public async Task<IActionResult> AddEventSlots(Guid id, [FromBody] AddSlotsRequest r, CancellationToken ct)
        => await ChangeOwned(id, async () =>
        {
            var slots = ToCommands(r.Slots).ToArray();
            var existing = await _slots.HandleAsync(new GetSlotsByEventQuery(id, this.GetCurrentUserId()), ct);
            if (slots.Length < 1 || existing.Count(s => !s.isArchived) + slots.Length > 1000)
                throw new ArgumentException("В расписании может быть от 1 до 1000 слотов");
            ValidateSchedule(slots, existing.Where(s => !s.isArchived).Select(s => (s.startTime, s.endTime)));
            var result = await _addSlots.HandleAsync(new AddSlotsToEventCommand(id, slots), ct);
            return StatusCode(StatusCodes.Status201Created, result);
        }, ct);
    

    // GET: api/events/{id}/bookings
    [HttpGet("{id:guid}/bookings")]
    [ProducesResponseType(typeof(IEnumerable<BookingDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetEventBookings(Guid id, CancellationToken ct)
    {
        await _access.RequireOwner(id, this.GetCurrentUserId(), ct);
        return Ok(await _eventBookings.HandleAsync(new GetBookingsByEventQuery(id), ct));
    }

    private Task<IActionResult> ChangeOwned(Guid id, Func<Task<IActionResult>> change, CancellationToken ct)
        => _access.Change(id, async () =>
        {
            await _access.RequireOwner(id, this.GetCurrentUserId(), ct);
            return await change();
        }, ct);

    private static void ValidateSchedule(IEnumerable<CreateSlotCommand> slots, IEnumerable<(DateTime start, DateTime end)> existing)
    {
        var windows = existing.ToList();
        foreach (var slot in slots)
        {
            if (slot.startTime.Kind != DateTimeKind.Utc || slot.endTime.Kind != DateTimeKind.Utc)
                throw new ArgumentException("Передайте время в формате UTC");
            if (windows.Any(w => w.start < slot.endTime && slot.startTime < w.end))
                throw new ArgumentException("Время слотов пересекается");
            windows.Add((slot.startTime, slot.endTime));
        }
    }
}