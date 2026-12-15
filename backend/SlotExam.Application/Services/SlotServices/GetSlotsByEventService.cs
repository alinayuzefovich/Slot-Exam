using Application.Common;
using Application.DTO;
using Application.Querries;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class GetSlotsByEventService: IReturnService<GetSlotsByEventQuery, IEnumerable<FullSlotDto>>
{
    private ISlotRepository _slots;
    private IBookingRepository _bookings;

    public GetSlotsByEventService(ISlotRepository slots, IBookingRepository bookings)
    {
        _slots = slots;
        _bookings = bookings;
    }

    public async Task<IEnumerable<FullSlotDto>> HandleAsync(GetSlotsByEventQuery query, CancellationToken ct)
    {
        var slots = await _slots.GetByEventIdAsync(query.eventId, ct);
        var result = new List<FullSlotDto>();

        foreach (var slot in slots)
        {
            var bookings = await _bookings.GetBySlotIdAsync(slot.Id, ct);
            var isSlotBooked = bookings.Any(booking => booking.OwnerId == query.userId && booking.Status == BookingStatus.Active);
            
            result.Add(new FullSlotDto
                (
                    slot.Id,
                    slot.StartTime,
                    slot.EndTime,
                    slot.MaxCapacity,
                    slot.CurrentCapacity,
                    slot.IsFull,
                    isSlotBooked,
                    slot.IsPast,
                    slot.IsArchived,
                    slot.Location.ClassRoom
                ));    
        }

        return result;
    }
       
}
