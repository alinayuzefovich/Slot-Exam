using Application.Commands;
using Application.DTO;
using Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace Web.Controllers;

public record EditSlotRequest(DateTime StartTime, DateTime EndTime, int Capacity, string Classroom);

[ApiController]
[Route("api/slots")]
public class SlotsController : ControllerBase
{
    private readonly DeleteSlotService _delete;
    private readonly BookSlotCommandService _book;
    private readonly EditSlotService _edit;

    public SlotsController(DeleteSlotService delete, BookSlotCommandService book, EditSlotService edit)
    {
        _delete = delete;
        _book = book;
        _edit = edit;
    }

    // PATCH: api/slots/{id}
    [HttpPatch("{id:guid}")]
    [ProducesResponseType(typeof(ShortSlotDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateSlot(Guid id, [FromBody] EditSlotRequest r, CancellationToken ct)
        => Ok(await _edit.HandleAsync(new EditSlotCommand(id, r.StartTime, r.EndTime, r.Capacity, r.Classroom), ct));

    // DELETE: api/slots/{id}
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteSlot(Guid id, CancellationToken ct)
    {
        await _delete.HandleAsync(new DeleteSlotCommand(id), ct);
        return NoContent();
    }

    // POST: api/slots/{id}/book
    [HttpPost("{id:guid}/book")]
    [ProducesResponseType(StatusCodes.Status201Created)]
    public async Task<IActionResult> BookSlot(Guid id, CancellationToken ct)
    {
        var bookingId = await _book.HandleAsync(new BookSlotCommand(this.GetCurrentUserId(), id), ct);
        return StatusCode(StatusCodes.Status201Created, new { bookingId });
    }
}