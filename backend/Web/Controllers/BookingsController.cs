using Application.Services;
using Microsoft.AspNetCore.Mvc;
using SlotExam.Application; // здесь лежит DeleteBookingCommand

namespace Web.Controllers;

[ApiController]
[Route("api/bookings")]
public class BookingsController : ControllerBase
{
    private readonly DeleteBookingService _delete;

    public BookingsController(DeleteBookingService delete) => _delete = delete;

    // DELETE: api/bookings/{id}
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> CancelBooking(Guid id, CancellationToken ct)
    {
        await _delete.Handle(new DeleteBookingCommand(id), ct);
        return NoContent();
    }

    // POST: api/bookings/{id}/reschedule
    // TODO: нужен RescheduleBookingService (отменить старую бронь и занять новый слот в одной операции)
    [HttpPost("{id:guid}/reschedule")]
    public IActionResult RescheduleBooking(Guid id, [FromBody] Guid newSlotId) => this.NotImplementedYet();
}