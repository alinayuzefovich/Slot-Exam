using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;

namespace Web;

public class ApplicationExceptionHandler : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext ctx, Exception ex, CancellationToken ct)
    {
        var (status, title) = ex switch
        {
            UnauthorizedAccessException => (StatusCodes.Status401Unauthorized, "Не авторизован"),
            KeyNotFoundException        => (StatusCodes.Status404NotFound, "Не найдено"),
            ArgumentException           => (StatusCodes.Status400BadRequest, "Проверьте введённые данные"),
            InvalidOperationException   => (StatusCodes.Status409Conflict, "Конфликт"),
            _                           => (StatusCodes.Status500InternalServerError, "Ошибка сервера")
        };

        ctx.Response.StatusCode = status;
        await ctx.Response.WriteAsJsonAsync(
            new ProblemDetails { Status = status, Title = title, Detail = status == 500 ? null : ex.Message }, ct);
        return true;
    }
}