using Microsoft.AspNetCore.Mvc;

namespace Web.Controllers;

public static class ControllerExtensions
{
    public static Guid GetCurrentUserId(this ControllerBase controller)
        => controller.HttpContext.Items[TelegramAuthentication.UserIdKey] is Guid id
            ? id
            : throw new UnauthorizedAccessException();
}
