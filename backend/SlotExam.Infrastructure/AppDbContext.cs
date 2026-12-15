using Domain.Aggregates;
using Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Booking> Bookings => Set<Booking>();
    public DbSet<Slot> Slots => Set<Slot>();
    public DbSet<University> Universities => Set<University>();
    public DbSet<Group> Groups => Set<Group>();
    public DbSet<StudyEvent> StudyEvents => Set<StudyEvent>();
    
    public DbSet<EventInvitation> EventInvitations => Set<EventInvitation>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<EventInvitation>(entity =>
        {
            entity.ToTable("event_invitations");
            entity.HasKey(i => new { i.EventId, i.UserId });
            entity.HasIndex(i => i.UserId);
            entity.HasOne<StudyEvent>().WithMany().HasForeignKey(i => i.EventId);
            entity.HasOne<User>().WithMany().HasForeignKey(i => i.UserId);
        });
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }
}