using Domain.Aggregates;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Configurations;

public class StudyEventConfiguration : IEntityTypeConfiguration<StudyEvent>
{
    public void Configure(EntityTypeBuilder<StudyEvent> builder)
    {
        builder.ToTable("study_events");

        builder.HasKey(e => e.Id);
        builder.Property(e => e.Id).ValueGeneratedNever();

        builder.Property(e => e.OwnerId).IsRequired();
        builder.Property(e => e.Status).HasConversion<string>().HasMaxLength(20);

        // List<Guid> хранится одной колонкой-массивом (PostgreSQL uuid[])
        builder.Property(e => e.GroupIds).HasColumnType("uuid[]");

        builder.OwnsOne(e => e.Description, d =>
        {
            d.Property(x => x.Title).HasColumnName("title").HasMaxLength(200);
            d.Property(x => x.Description).HasColumnName("description").HasMaxLength(2000);
            d.Property(x => x.Type).HasColumnName("type").HasMaxLength(50);
            d.Property(x => x.DeadlineHours).HasColumnName("deadline_hours");

            d.OwnsOne(x => x.Address, a =>
            {
                a.Property(x => x.City).HasColumnName("city").HasMaxLength(100);
                a.Property(x => x.Street).HasColumnName("street").HasMaxLength(100);
                a.Property(x => x.HouseNumber).HasColumnName("house_number").HasMaxLength(20);
            });
        });

        builder.HasIndex(e => e.OwnerId);

        builder.Ignore(e => e.Events);
    }
}