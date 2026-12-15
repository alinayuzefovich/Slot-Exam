using Domain.Aggregates;
using Domain.Enums;
using Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace Web;

public sealed class EventAccess(AppDbContext db)
{
    public Task<bool> Exists(Guid eventId, CancellationToken ct)
        => db.StudyEvents.AnyAsync(e => e.Id == eventId, ct);

    public Task<StudyEvent> RequireOwner(Guid eventId, Guid userId, CancellationToken ct)
        => FindEvent(eventId, e => e.OwnerId == userId, ct);

    public Task<StudyEvent> RequireRead(Guid eventId, Guid userId, CancellationToken ct)
        => FindEvent(eventId, e => e.OwnerId == userId || e.Status != StudyEventStatus.Draft && (
            db.EventInvitations.Any(i => i.EventId == e.Id && i.UserId == userId) ||
            db.Users.Any(u => u.Id == userId && e.GroupIds.Contains(u.GroupId)) ||
            db.Bookings.Any(b => b.OwnerId == userId &&
                db.Slots.Any(s => s.Id == b.SlotId && s.StudyEventId == e.Id))), ct);

    public async Task<Guid> Join(Guid eventId, Guid userId, CancellationToken ct)
    {
        await FindEvent(eventId, e => e.Status == StudyEventStatus.Active || e.OwnerId == userId, ct);
        await db.Database.ExecuteSqlInterpolatedAsync(
            $"INSERT INTO event_invitations (\"EventId\", \"UserId\") VALUES ({eventId}, {userId}) ON CONFLICT DO NOTHING", ct);
        return eventId;
    }

    public async Task<Guid> EventOfSlot(Guid slotId, CancellationToken ct)
        => await db.Slots.Where(s => s.Id == slotId && !s.IsArchived)
            .Select(s => (Guid?)s.StudyEventId).SingleOrDefaultAsync(ct)
            ?? throw new KeyNotFoundException("Слот не найден");

    public async Task<Guid> EventOfBooking(Guid bookingId, CancellationToken ct)
        => await (from booking in db.Bookings
                  join slot in db.Slots on booking.SlotId equals slot.Id
                  where booking.Id == bookingId
                  select (Guid?)slot.StudyEventId).SingleOrDefaultAsync(ct)
            ?? throw new KeyNotFoundException("Запись не найдена");

    // Serialize writes to one schedule across API instances. Services share this DbContext and transaction.
    public async Task<T> Change<T>(Guid eventId, Func<Task<T>> change, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await db.Database.ExecuteSqlInterpolatedAsync($"SELECT pg_advisory_xact_lock(hashtextextended({eventId.ToString()}, 0))", ct);
        var result = await change();
        await transaction.CommitAsync(ct);
        return result;
    }

    private async Task<StudyEvent> FindEvent(Guid id,
        System.Linq.Expressions.Expression<Func<StudyEvent, bool>> visible, CancellationToken ct)
        => await db.StudyEvents.Where(e => e.Id == id).Where(visible).SingleOrDefaultAsync(ct)
            ?? throw new KeyNotFoundException("Мероприятие не найдено");
}
