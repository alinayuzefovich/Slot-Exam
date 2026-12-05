using System.Collections.Concurrent;
using Domain.Aggregates;
using Domain.Repositories;

namespace Infrastructure.Repositories;

public class InMemoryUserRepository : IUserRepository
{
    private readonly ConcurrentDictionary<Guid, User> _users = new();

    public Task<User?> GetByIdAsync(Guid id, CancellationToken ct)
        => Task.FromResult(_users.GetValueOrDefault(id));

    public Task<User?> GetByTelegramIdAsync(long telegramId, CancellationToken ct)
        => Task.FromResult(_users.Values.FirstOrDefault(u => u.TelegramId == telegramId));

    public Task AddAsync(User user, CancellationToken ct)
    {
        _users[user.Id] = user;
        return Task.CompletedTask;
    }

    public Task UpdateAsync(User user, CancellationToken ct)
    {
        _users[user.Id] = user;
        return Task.CompletedTask;
    }
    
    public Task DeleteAsync(User user, CancellationToken ct)
    {
        _users.TryRemove(user.Id, out _);
        return Task.CompletedTask;
    }
}