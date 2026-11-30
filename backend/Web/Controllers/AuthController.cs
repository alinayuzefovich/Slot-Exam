using Application.Commands;
using Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace Web.Controllers;

public record AuthTelegramRequest(long TelegramId);
public record AuthResponse(Guid UserId);

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly AuthTelegramUserCommandService _auth;

    public AuthController(AuthTelegramUserCommandService auth) => _auth = auth;

    // POST: api/auth/telegram
    [HttpPost("telegram")]
    [ProducesResponseType(typeof(AuthResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> AuthTelegram([FromBody] AuthTelegramRequest request, CancellationToken ct)
    {
        var user = await _auth.HandleAsync(new AuthTelegramUserCommand(request.TelegramId), ct);
        return Ok(new AuthResponse(user.Id));
    }
}