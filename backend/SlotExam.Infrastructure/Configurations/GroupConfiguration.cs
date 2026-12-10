using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Configurations;

public class GroupConfiguration : IEntityTypeConfiguration<Group>
{
    public void Configure(EntityTypeBuilder<Group> builder)
    {
        builder.ToTable("groups");

        builder.HasKey(g => g.Id);
        builder.Property(g => g.Id).ValueGeneratedNever();

        builder.Property(g => g.Name).IsRequired().HasMaxLength(100);
        builder.Property(g => g.UniversityId).IsRequired();

        builder.HasIndex(g => g.Name).IsUnique();
        builder.HasIndex(g => g.UniversityId);

        builder.HasOne<University>()
            .WithMany()
            .HasForeignKey(g => g.UniversityId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}