using System.ComponentModel.DataAnnotations;
using Application.Commands;
using Domain.ValueTypes;
using Domain.Enums;
using Domain.Aggregates;
using Application.DTO;
using Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace Web.Controllers;

public record EditSlotRequest(DateTime StartTime, DateTime EndTime, [Range(1, 100)] int Capacity, [StringLength(Location.ClassroomMaxLength)] string Classroom);

public record ChangeClassroomRequest([StringLength(Location.ClassroomMaxLength)] string? Classroom);

[ApiController]
[Route("api/slots")]
public class SlotsController : ControllerBase
{
    private readonly EventAccess _access;
    private readonly DeleteSlotService _delete;
    private readonly BookSlotCommandService _book;
    private readonly EditSlotService _edit;

    public SlotsController(DeleteSlotService delete, BookSlotCommandService book, EditSlotService edit, EventAccess access)
    {
        _access = access;
        _delete = delete;
        _book = book;
        _edit = edit;
    }

    // PATCH: api/slots/{id}
    [HttpPatch("{id:guid}")]
    [ProducesResponseType(typeof(ShortSlotDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateSlot(Guid id, [FromBody] EditSlotRequest r, CancellationToken ct)
        => await ChangeSlot(id, true, async _ =>
        {
            if (r.StartTime.Kind != DateTimeKind.Utc || r.EndTime.Kind != DateTimeKind.Utc)
                throw new ArgumentException("Передайте время в формате UTC");
            return Ok(await _edit.HandleAsync(new EditSlotCommand(id, r.StartTime, r.EndTime, r.Capacity, r.Classroom), ct));
        }, ct);

    [HttpPatch("{id:guid}/classroom")]
    [ProducesResponseType(typeof(ShortSlotDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateClassroom(Guid id, [FromBody] ChangeClassroomRequest request, CancellationToken ct)
        => await ChangeSlot(id, true, async studyEvent =>
        {
            if (studyEvent.Status == StudyEventStatus.Cancelled)
                throw new InvalidOperationException("Мероприятие отменено");

            return Ok(await _edit.ChangeClassroomAsync(id, request.Classroom, ct));
        }, ct);

    // DELETE: api/slots/{id}
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteSlot(Guid id, CancellationToken ct)
        => await ChangeSlot(id, true, async _ =>
        {
            await _delete.HandleAsync(new DeleteSlotCommand(id), ct);
            return NoContent();
        }, ct);

    // POST: api/slots/{id}/book
    [HttpPost("{id:guid}/book")]
    [ProducesResponseType(StatusCodes.Status201Created)]
    public async Task<IActionResult> BookSlot(Guid id, CancellationToken ct)
        => await ChangeSlot(id, false, async _ =>
        {
            var bookingId = await _book.HandleAsync(new BookSlotCommand(this.GetCurrentUserId(), id), ct);
            return StatusCode(StatusCodes.Status201Created, new { bookingId });
        }, ct);

    private async Task<IActionResult> ChangeSlot(Guid id, bool owner, Func<StudyEvent, Task<IActionResult>> change, CancellationToken ct)
    {
        var eventId = await _access.EventOfSlot(id, ct);
        var userId = this.GetCurrentUserId();
        return await _access.Change(eventId, async () =>
        {
            await _access.EventOfSlot(id, ct);
            var studyEvent = owner
                ? await _access.RequireOwner(eventId, userId, ct)
                : await _access.RequireRead(eventId, userId, ct);
            return await change(studyEvent);
        }, ct);
    }
}
