using Application.Commands;
using Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace Web.Controllers;

[ApiController]
[Route("api/slots")]
public class SlotsController : ControllerBase
{
    private readonly DeleteSlotService _delete;
    private readonly BookSlotCommandService _book;

    public SlotsController(DeleteSlotService delete, BookSlotCommandService book)
    {
        _delete = delete;
        _book = book;
    }

    // PATCH: api/slots/{id} (пока нет сервиса)
    [HttpPatch("{id:guid}")]
    public IActionResult UpdateSlot(Guid id) => this.NotImplementedYet();

    // DELETE: api/slots/{id}
    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> DeleteSlot(Guid id, CancellationToken ct)
    {
        await _delete.Handle(new DeleteSlotCommand(id), ct);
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