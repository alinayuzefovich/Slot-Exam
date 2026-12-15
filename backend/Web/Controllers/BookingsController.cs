using Application.Commands;
using Application.Services;
using Microsoft.AspNetCore.Mvc;
using SlotExam.Application; // DeleteBookingCommand

namespace Web.Controllers;

public record RescheduleRequest(Guid NewSlotId);

[ApiController]
[Route("api/bookings")]
public class BookingsController : ControllerBase
{
    private readonly DeleteBookingService _delete;
    private readonly RescheduleBookingService _reschedule;

    public BookingsController(DeleteBookingService delete, RescheduleBookingService reschedule)
    {
        _delete = delete;
        _reschedule = reschedule;
    }

    // DELETE: api/bookings/{id}
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> CancelBooking(Guid id, CancellationToken ct)
    {
        await _delete.HandleAsync(new DeleteBookingCommand(id), ct);
        return NoContent();
    }

    // POST: api/bookings/{id}/reschedule
    [HttpPost("{id:guid}/reschedule")]
    public async Task<IActionResult> RescheduleBooking(Guid id, [FromBody] RescheduleRequest request, CancellationToken ct)
    {
        var newBookingId = await _reschedule.HandleAsync(new RescheduleBookingCommand(id, request.NewSlotId), ct);
        return Ok(new { bookingId = newBookingId });
    }
}