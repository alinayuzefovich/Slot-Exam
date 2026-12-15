using Application.Commands;
using Application.DTO;
using Application.Querries;
using Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace Web.Controllers;

public record CreateSlotRequest(DateTime StartTime, DateTime EndTime, int Capacity, string Classroom);

public record CreateEventRequest(string Title, string Description, string Type, int CancelDeadlineHours,
    string City, string Street, string HouseNumber,
    IEnumerable<Guid> AttachedGroups, IEnumerable<CreateSlotRequest> Slots);

public record EditEventRequest(string Title, string Description, string Type, int CancelDeadlineHours,
    string City, string Street, string HouseNumber);

public record AddSlotsRequest(IEnumerable<CreateSlotRequest> Slots);

[ApiController]
[Route("api/events")]
public class EventsController : ControllerBase
{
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
            .Select(s => new CreateSlotCommand(s.StartTime, s.EndTime, s.Capacity, s.Classroom));

    // GET: api/events (события группы текущего пользователя)
    [HttpGet]
    [ProducesResponseType(typeof(IEnumerable<ShortEventInfoDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetEvents(CancellationToken ct)
        => Ok(await _userEvents.HandleAsync(new GetUserEventsQuery(this.GetCurrentUserId()), ct));

    // POST: api/events
    [HttpPost]
    [ProducesResponseType(typeof(FullEventInfoDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateEvent([FromBody] CreateEventRequest r, CancellationToken ct)
    {
        var address = $"{r.City}, {r.Street}, {r.HouseNumber}";
        var dto = await _create.HandleAsync(new CreateStudyEventCommand(
            this.GetCurrentUserId(), r.Title, r.Description, r.Type, address, r.CancelDeadlineHours,
            r.City, r.Street, r.HouseNumber,
            r.AttachedGroups ?? Enumerable.Empty<Guid>(), ToCommands(r.Slots)), ct);

        return CreatedAtAction(nameof(GetEventById), new { id = dto.id }, dto);
    }

    // GET: api/events/{id}
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(FullEventInfoDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetEventById(Guid id, CancellationToken ct)
        => Ok(await _fullInfo.HandleAsync(new GetFullEventInfoQuery(id), ct));

    // PATCH: api/events/{id}
    [HttpPatch("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdateEvent(Guid id, [FromBody] EditEventRequest r, CancellationToken ct)
    {
        var address = $"{r.City}, {r.Street}, {r.HouseNumber}";
        await _edit.HandleAsync(new EditEventDescriptionCommand(
            id, r.Title, r.Description, r.Type, address, r.CancelDeadlineHours,
            r.City, r.Street, r.HouseNumber), ct);
        return NoContent();
    }


    // POST: api/events/{id}/publish
    [HttpPost("{id:guid}/publish")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> PublishEvent(Guid id, CancellationToken ct)
    {
        await _publish.HandleAsync(new PublishEventCommand(id), ct);
        return NoContent();
    }

    // POST: api/events/{id}/cancel
    [HttpPost("{id:guid}/cancel")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> CancelEvent(Guid id, CancellationToken ct)
    {
        await _cancel.HandleAsync(new CancelEventCommand(id), ct);
        return NoContent();
    }

    // GET: api/events/{id}/slots
    [HttpGet("{id:guid}/slots")]
    [ProducesResponseType(typeof(IEnumerable<FullSlotDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetEventSlots(Guid id, CancellationToken ct)
        => Ok(await _slots.HandleAsync(new GetSlotsByEventQuery(id, this.GetCurrentUserId()), ct));

    // POST: api/events/{id}/slots
    [HttpPost("{id:guid}/slots")]
    [ProducesResponseType(typeof(IEnumerable<ShortSlotDto>), StatusCodes.Status201Created)]
    public async Task<IActionResult> AddEventSlots(Guid id, [FromBody] AddSlotsRequest r, CancellationToken ct)
    {
        var result = await _addSlots.HandleAsync(new AddSlotsToEventCommand(id, ToCommands(r.Slots)), ct);
        return StatusCode(StatusCodes.Status201Created, result);
    }
    

    // GET: api/events/{id}/bookings
    [HttpGet("{id:guid}/bookings")]
    [ProducesResponseType(typeof(IEnumerable<BookingDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetEventBookings(Guid id, CancellationToken ct)
        => Ok(await _eventBookings.HandleAsync(new GetBookingsByEventQuery(id), ct));
}