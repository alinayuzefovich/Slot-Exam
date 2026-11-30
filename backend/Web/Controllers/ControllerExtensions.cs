using Microsoft.AspNetCore.Mvc;

namespace Web.Controllers;

public static class ControllerExtensions
{
    // ВРЕМЕННО: id текущего пользователя берём из заголовка X-User-Id.
    // Когда появится авторизация, заменить на чтение из токена (claims).
    public static Guid GetCurrentUserId(this ControllerBase controller)
    {
        if (controller.Request.Headers.TryGetValue("X-User-Id", out var value)
            && Guid.TryParse(value, out var id))
            return id;

        throw new UnauthorizedAccessException("Не передан корректный заголовок X-User-Id");
    }

    public static IActionResult NotImplementedYet(this ControllerBase controller)
        => controller.StatusCode(StatusCodes.Status501NotImplemented);
}