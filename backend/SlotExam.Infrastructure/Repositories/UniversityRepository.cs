using Domain.Entities;
using Domain.Repositories;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Repositories;

public class UniversityRepository : IUniversityRepository
{
    private readonly AppDbContext _db;

    public UniversityRepository(AppDbContext db) => _db = db;

    public Task<University?> GetByIdAsync(Guid id, CancellationToken ct)
        => _db.Universities.FirstOrDefaultAsync(u => u.Id == id, ct);

    public async Task<IEnumerable<University>> GetAllAsync(CancellationToken ct)
        => await _db.Universities.ToListAsync(ct);

    public async Task<University> GetByNameAsync(string name, CancellationToken ct)
        => await _db.Universities.FirstOrDefaultAsync(u => u.Name == name, ct)
           ?? throw new KeyNotFoundException($"Университет «{name}» не найден");

    public async Task AddAsync(University entity, CancellationToken ct)
    {
        await _db.Universities.AddAsync(entity, ct);
        await _db.SaveChangesAsync(ct);
    }

    public async Task DeleteAsync(University entity, CancellationToken ct)
    {
        _db.Universities.Remove(entity);
        await _db.SaveChangesAsync(ct);
    }
}