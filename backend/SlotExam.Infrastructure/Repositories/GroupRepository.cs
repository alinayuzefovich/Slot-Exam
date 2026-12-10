using Domain.Entities;
using Domain.Repositories;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Repositories;

public class GroupRepository : IGroupRepository
{
    private readonly AppDbContext _db;

    public GroupRepository(AppDbContext db) => _db = db;

    public Task<Group?> GetByIdAsync(Guid id, CancellationToken ct)
        => _db.Groups.FirstOrDefaultAsync(g => g.Id == id, ct);

    public Task<Group?> GetByNameAsync(string name, CancellationToken ct)
        => _db.Groups.FirstOrDefaultAsync(g => g.Name == name, ct);

    public async Task<IEnumerable<Group>> GetByUniversityIdAsync(Guid universityId, CancellationToken ct)
        => await _db.Groups.Where(g => g.UniversityId == universityId).ToListAsync(ct);

    public async Task AddAsync(Group entity, CancellationToken ct)
    {
        await _db.Groups.AddAsync(entity, ct);
        await _db.SaveChangesAsync(ct);
    }

    public async Task DeleteAsync(Group entity, CancellationToken ct)
    {
        _db.Groups.Remove(entity);
        await _db.SaveChangesAsync(ct);
    }
}