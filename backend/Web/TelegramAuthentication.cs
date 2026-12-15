using System.Data;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Application.Commands;
using Application.Services;
using Infrastructure;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;

namespace Web;

public class TelegramAuthentication(RequestDelegate next, IConfiguration configuration)
{
    public const string UserIdKey = "TelegramUserId";

    public async Task InvokeAsync(HttpContext context, AuthTelegramUserCommandService auth, AppDbContext db)
    {
        if (context.Request.Path.StartsWithSegments("/api"))
        {
            var header = context.Request.Headers.Authorization.ToString();
            var token = configuration["Telegram:BotToken"];
            if (string.IsNullOrWhiteSpace(token) || !header.StartsWith("tma ", StringComparison.OrdinalIgnoreCase)
                || !TryValidate(header[4..], token, DateTimeOffset.UtcNow, out var telegramId))
                throw new UnauthorizedAccessException("Откройте приложение заново из Telegram");

            var ct = context.RequestAborted;
            var user = await db.Users.AsNoTracking().SingleOrDefaultAsync(u => u.TelegramId == telegramId, ct);
            if (user is null)
            {
                await using var tx = await db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted, ct);
                await db.Database.ExecuteSqlInterpolatedAsync($"SELECT pg_advisory_xact_lock({telegramId})", ct);
                context.Items[UserIdKey] = (await auth.HandleAsync(new AuthTelegramUserCommand(telegramId), ct)).id;
                await tx.CommitAsync(ct);
            }
            else
                context.Items[UserIdKey] = user.Id;
        }

        await next(context);
    }

    private static bool TryValidate(string raw, string token, DateTimeOffset now, out long telegramId)
    {
        telegramId = 0;
        var fields = QueryHelpers.ParseQuery(raw);
        if (fields.Values.Any(values => values.Count != 1)
            || !fields.Remove("hash", out var hash)
            || !fields.TryGetValue("auth_date", out var date)
            || !long.TryParse(date, out var timestamp)
            || timestamp < now.AddHours(-24).ToUnixTimeSeconds()
            || timestamp > now.AddMinutes(1).ToUnixTimeSeconds()
            || !fields.TryGetValue("user", out var user))
            return false;

        var check = string.Join('\n', fields.OrderBy(x => x.Key, StringComparer.Ordinal)
            .Select(x => $"{x.Key}={x.Value}"));
        var secret = HMACSHA256.HashData("WebAppData"u8, Encoding.UTF8.GetBytes(token));
        var expected = HMACSHA256.HashData(secret, Encoding.UTF8.GetBytes(check));

        try
        {
            if (!CryptographicOperations.FixedTimeEquals(expected, Convert.FromHexString(hash.ToString())))
                return false;

            using var json = JsonDocument.Parse(user.ToString());
            return json.RootElement.ValueKind == JsonValueKind.Object
                && json.RootElement.TryGetProperty("id", out var id)
                && id.ValueKind == JsonValueKind.Number
                && id.TryGetInt64(out telegramId)
                && telegramId > 0;
        }
        catch (Exception ex) when (ex is FormatException or JsonException)
        {
            return false;
        }
    }
}
