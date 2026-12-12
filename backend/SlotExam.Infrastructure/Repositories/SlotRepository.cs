using Domain.Aggregates;
using Domain.Repositories;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Repositories;

public class SlotRepository : ISlotRepository
{
    private readonly AppDbContext _db;

    public SlotRepository(AppDbContext db) => _db = db;
    
    public async Task UpdateAsync(Slot slot, CancellationToken ct)
    {
        await _db.SaveChangesAsync(ct);
    }
    
    public Task<Slot?> GetByIdAsync(Guid id, CancellationToken ct)
        => _db.Slots.FirstOrDefaultAsync(s => s.Id == id, ct);

    public async Task<IEnumerable<Slot>> GetByIdsAsync(IEnumerable<Guid> ids, CancellationToken ct)
    {
        var idList = ids.ToList();
        return await _db.Slots.Where(s => idList.Contains(s.Id)).ToListAsync(ct);
    }

    public async Task<IEnumerable<Slot>> GetByEventIdAsync(Guid eventId, CancellationToken ct)
        => await _db.Slots.Where(s => s.StudyEventId == eventId).ToListAsync(ct);

    public async Task AddAsync(Slot entity, CancellationToken ct)
    {
        await _db.Slots.AddAsync(entity, ct);
        await _db.SaveChangesAsync(ct);
    }

    public async Task DeleteAsync(Slot entity, CancellationToken ct)
    {
        _db.Slots.Remove(entity);
        await _db.SaveChangesAsync(ct);
    }
}