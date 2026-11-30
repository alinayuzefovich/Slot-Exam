using Application.DTO;
using Application.Querries;
using Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace Web.Controllers;

[ApiController]
[Route("api/events")]
public class EventsController : ControllerBase
{
    private readonly GetUserEventsService _userEvents;
    private readonly GetFullEventInfoService _fullInfo;

    public EventsController(GetUserEventsService userEvents, GetFullEventInfoService fullInfo)
    {
        _userEvents = userEvents;
        _fullInfo = fullInfo;
    }

    // GET: api/events  (события группы текущего пользователя)
    [HttpGet]
    [ProducesResponseType(typeof(IEnumerable<ShortEventInfoDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetEvents(CancellationToken ct)
        => Ok(await _userEvents.Handle(new GetUserEventsQuery(this.GetCurrentUserId()), ct));

    // GET: api/events/{id}
    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(FullEventInfoDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetEventById(Guid id, CancellationToken ct)
        => Ok(await _fullInfo.Handle(new GetFullEventInfoQuery(id), ct));

    // ---- Ниже в Application пока нет сервисов ----

    // POST: api/events
    [HttpPost]
    public IActionResult CreateEvent() => this.NotImplementedYet();

    // PATCH: api/events/{id}
    [HttpPatch("{id:guid}")]
    public IActionResult UpdateEvent(Guid id) => this.NotImplementedYet();

    // POST: api/events/join
    [HttpPost("join")]
    public IActionResult JoinEvent([FromBody] string inviteCode) => this.NotImplementedYet();

    // POST: api/events/{id}/publish
    [HttpPost("{id:guid}/publish")]
    public IActionResult PublishEvent(Guid id) => this.NotImplementedYet();

    // POST: api/events/{id}/cancel
    [HttpPost("{id:guid}/cancel")]
    public IActionResult CancelEvent(Guid id) => this.NotImplementedYet();

    // GET: api/events/{id}/slots
    [HttpGet("{id:guid}/slots")]
    public IActionResult GetEventSlots(Guid id) => this.NotImplementedYet();

    // POST: api/events/{id}/slots
    [HttpPost("{id:guid}/slots")]
    public IActionResult AddEventSlots(Guid id) => this.NotImplementedYet();

    // POST: api/events/slots/preview
    [HttpPost("slots/preview")]
    public IActionResult PreviewSlots() => this.NotImplementedYet();

    // GET: api/events/{id}/bookings
    [HttpGet("{id:guid}/bookings")]
    public IActionResult GetEventBookings(Guid id) => this.NotImplementedYet();
}