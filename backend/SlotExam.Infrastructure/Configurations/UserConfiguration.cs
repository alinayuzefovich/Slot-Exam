using Domain.Aggregates;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Configurations;

public class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.ToTable("users");

        builder.HasKey(u => u.Id);
        builder.Property(u => u.Id).ValueGeneratedNever();

        builder.Property(u => u.TelegramId).IsRequired();
        builder.HasIndex(u => u.TelegramId).IsUnique();

        builder.Property(u => u.GroupId);
        builder.Property(u => u.CreatedAt);
        builder.Property(u => u.IsCreator);
        builder.Property(u => u.IsNotificationsEnabled);

        builder.OwnsOne(u => u.FullName, n =>
        {
            n.Property(x => x.Name).HasColumnName("name").HasMaxLength(50);
            n.Property(x => x.Surname).HasColumnName("surname").HasMaxLength(50);
        });

        builder.Ignore(u => u.IsProfileCorrect);
        builder.Ignore(u => u.Events);
    }
}