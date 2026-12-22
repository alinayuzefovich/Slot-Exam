using Domain.Aggregates;
using Domain.Repositories;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Repositories;

public class BookingRepository : IBookingRepository
{
    private readonly AppDbContext _db;

    public BookingRepository(AppDbContext db) => _db = db;

    public Task<Booking?> GetByIdAsync(Guid id, CancellationToken ct)
        => _db.Bookings.FirstOrDefaultAsync(b => b.Id == id, ct);

    public async Task<IEnumerable<Booking>> GetByIdsAsync(IEnumerable<Guid> ids, CancellationToken ct)
    {
        var idList = ids.ToList();
        return await _db.Bookings.Where(b => idList.Contains(b.Id)).ToListAsync(ct);
    }

    public async Task<IEnumerable<Booking>> GetByUserIdAsync(Guid userId, CancellationToken ct)
        => await _db.Bookings.Where(b => b.OwnerId == userId).ToListAsync(ct);

    public async Task<IEnumerable<Booking>> GetBySlotIdAsync(Guid slotId, CancellationToken ct)
        => await _db.Bookings.Where(b => b.SlotId == slotId).ToListAsync(ct);

    public async Task AddAsync(Booking entity, CancellationToken ct)
    {
        await _db.Bookings.AddAsync(entity, ct);
        await _db.SaveChangesAsync(ct);
    }

    public async Task UpdateAsync(Booking entity, CancellationToken ct)
    {
        await _db.SaveChangesAsync(ct);
    }

    public async Task DeleteAsync(Booking entity, CancellationToken ct)
    {
        _db.Bookings.Remove(entity);
        await _db.SaveChangesAsync(ct);
    }
}