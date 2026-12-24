using Domain.Aggregates;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Infrastructure.Configurations;

public class BookingConfiguration : IEntityTypeConfiguration<Booking>
{
    public void Configure(EntityTypeBuilder<Booking> builder)
    {
        builder.ToTable("bookings");

        builder.HasKey(b => b.Id);
        builder.Property(b => b.Id).ValueGeneratedNever();

        builder.Property(b => b.SlotId).IsRequired();
        builder.Property(b => b.OwnerId).IsRequired();
    
        builder.Property(b => b.Status)
            .HasConversion<string>()
            .HasMaxLength(20);
        
        builder.Property(b => b.CommentText)
            .HasColumnName("comment_text")
            .IsRequired()
            .HasMaxLength(200);
        
        builder.HasIndex(b => b.SlotId);
        builder.HasIndex(b => b.OwnerId);

        builder.Ignore(b => b.Events);
    }
}