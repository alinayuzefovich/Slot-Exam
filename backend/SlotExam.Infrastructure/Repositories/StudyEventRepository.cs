using Domain.Aggregates;
using Domain.Repositories;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Repositories;

public class StudyEventRepository : IStudyEventRepository
{
    private readonly AppDbContext _db;

    public StudyEventRepository(AppDbContext db) => _db = db;

    public Task<StudyEvent?> GetByIdAsync(Guid id, CancellationToken ct)
        => _db.StudyEvents.FirstOrDefaultAsync(e => e.Id == id, ct);

    public async Task<IEnumerable<StudyEvent>> GetByGroupIdAsync(Guid groupId, CancellationToken ct)
        => await _db.StudyEvents.Where(e => e.GroupIds.Contains(groupId)).ToListAsync(ct);

    public async Task<IEnumerable<StudyEvent>> GetByOwnerIdAsync(Guid ownerId, CancellationToken ct)
        => await _db.StudyEvents.Where(e => e.OwnerId == ownerId).ToListAsync(ct);

    public async Task AddAsync(StudyEvent entity, CancellationToken ct)
    {
        await _db.StudyEvents.AddAsync(entity, ct);
        await _db.SaveChangesAsync(ct);
    }

    public async Task UpdateAsync(StudyEvent studyEvent, CancellationToken ct)
    {
        // Событие уже отслеживается контекстом (загружено из него же), достаточно сохранить.
        // Update() не вызываем: он пометил бы изменёнными все поля, включая вложенные объекты.
        await _db.SaveChangesAsync(ct);
    }

    public async Task DeleteAsync(StudyEvent entity, CancellationToken ct)
    {
        _db.StudyEvents.Remove(entity);
        await _db.SaveChangesAsync(ct);
    }
}