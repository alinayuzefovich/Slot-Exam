using Application.Commands;
using Domain.Repositories;
using Application.Services;
using Microsoft.AspNetCore.Mvc;
using SlotExam.Application; // DeleteBookingCommand

namespace Web.Controllers;

public record RescheduleRequest(Guid NewSlotId);
public record UpdateCommentRequest(string Text);

[ApiController]
[Route("api/bookings")]
public class BookingsController : ControllerBase
{
    private readonly EventAccess _access;
    private readonly IBookingRepository _bookings;
    private readonly DeleteBookingService _delete;
    private readonly RescheduleBookingService _reschedule;
    private readonly AddCommentToBookingService _comment;
    
    public BookingsController(DeleteBookingService delete, RescheduleBookingService reschedule,
        EventAccess access, IBookingRepository bookings, AddCommentToBookingService comment)
    {
        _access = access;
        _bookings = bookings;
        _delete = delete;
        _reschedule = reschedule;
        _comment = comment;
    }
    
    // PATCH: api/bookings/{id}/comment
    [HttpPatch("{id:guid}/comment")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> ChangeComment(Guid id, [FromBody] UpdateCommentRequest request, CancellationToken ct)
        => await ChangeBooking(id, allowOrganizer: false, async _ =>
        {
            await _comment.HandleAsync(new AddCommentToBookingCommand(id, request.Text ?? string.Empty), ct);
            return NoContent();
        }, ct);
    
    // DELETE: api/bookings/{id}
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> CancelBooking(Guid id, CancellationToken ct)
        => await ChangeBooking(id, allowOrganizer: true, async organizer =>
        {
            await _delete.HandleAsync(new DeleteBookingCommand(id, organizer), ct);
            return NoContent();
        }, ct);

    // POST: api/bookings/{id}/reschedule
    [HttpPost("{id:guid}/reschedule")]
    public async Task<IActionResult> RescheduleBooking(Guid id, [FromBody] RescheduleRequest request, CancellationToken ct)
        => await ChangeBooking(id, allowOrganizer: false, async _ =>
        {
            var newBookingId = await _reschedule.HandleAsync(new RescheduleBookingCommand(id, request.NewSlotId), ct);
            return Ok(new { bookingId = newBookingId });
        }, ct);

    private async Task<IActionResult> ChangeBooking(Guid id, bool allowOrganizer,
        Func<bool, Task<IActionResult>> change, CancellationToken ct)
    {
        var eventId = await _access.EventOfBooking(id, ct);
        var userId = this.GetCurrentUserId();
        return await _access.Change(eventId, async () =>
        {
            var booking = await _bookings.GetByIdAsync(id, ct);
            if (booking?.OwnerId == userId)
                return await change(false);
            if (!allowOrganizer)
                throw new KeyNotFoundException("Запись не найдена");
            await _access.RequireOwner(eventId, userId, ct);
            return await change(true);
        }, ct);
    }
}
