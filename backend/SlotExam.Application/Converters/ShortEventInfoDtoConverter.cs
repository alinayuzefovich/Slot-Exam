using Application.DTO;
using Domain.Aggregates;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Converters;

public static class ShortEventInfoDtoConverter
{
    public static ShortEventInfoDto ToShortEventInfoDto(this StudyEvent e, User owner, User user, IEnumerable<Slot> slots, IEnumerable<Booking> bookings)
    {
        var description = e.Description;
        var nextSlot = slots.Where(slot => !slot.IsArchived && !slot.IsPast).MinBy(slot => slot.StartTime);
        var isOwnedByUser = bookings.Any(booking => booking.OwnerId == user.Id && booking.Status == BookingStatus.Active);
        var freeSlotsCount = slots.Where(slot => !slot.IsArchived && !slot.IsPast).Sum(slot => slot.MaxCapacity - slot.CurrentCapacity);


        return new ShortEventInfoDto(e.Id,
            description.Title,
            description.Type,
            e.Status,
            owner.GetFullName(),
            nextSlot?.StartTime,
            isOwnedByUser,
            freeSlotsCount
            );
    }
}
