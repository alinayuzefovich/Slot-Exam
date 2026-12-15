using Microsoft.AspNetCore.Mvc;

namespace Web.Controllers;

public record AuthResponse(Guid UserId);

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    [HttpPost("telegram")]
    public AuthResponse AuthTelegram() => new(this.GetCurrentUserId());
}
