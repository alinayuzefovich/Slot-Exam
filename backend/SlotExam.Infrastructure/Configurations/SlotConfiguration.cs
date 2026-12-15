using Domain.Aggregates;
using Domain.ValueTypes;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Configurations;

public class SlotConfiguration : IEntityTypeConfiguration<Slot>
{
    public void Configure(EntityTypeBuilder<Slot> builder)
    {
        builder.ToTable("slots");

        builder.HasKey(s => s.Id);
        builder.Property(s => s.Id).ValueGeneratedNever();

        builder.Property(s => s.StudyEventId).IsRequired();
        builder.Property(s => s.StartTime).IsRequired();
        builder.Property(s => s.EndTime).IsRequired();
        builder.Property(s => s.MaxCapacity).IsRequired();
        builder.Property(s => s.CurrentCapacity).IsRequired();

        builder.OwnsOne(s => s.Location, l =>
        {
            l.Property(x => x.ClassRoom).HasColumnName("classroom").HasMaxLength(Location.ClassroomMaxLength);

            l.OwnsOne(x => x.Address, a =>
            {
                a.Property(x => x.City).HasColumnName("city").HasMaxLength(100);
                a.Property(x => x.Street).HasColumnName("street").HasMaxLength(100);
                a.Property(x => x.HouseNumber).HasColumnName("house_number").HasMaxLength(20);
            });
        });

        builder.HasIndex(s => s.StudyEventId);

        builder.Ignore(s => s.IsFull);
        builder.Ignore(s => s.IsPast);
        builder.Ignore(s => s.Events);
    }
}