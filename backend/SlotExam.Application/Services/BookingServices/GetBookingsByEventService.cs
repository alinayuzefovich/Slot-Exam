using Application.Querries;
using Domain.Aggregates;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection.Metadata;
using System.Text;
using System.Threading.Tasks;
using Application.DTO;
using Application.Common;

namespace Application.Services;

public class GetBookingsByEventService: IReturnService<GetBookingsByEventQuery, IEnumerable<BookingDto>>
{
    private IBookingRepository _bookings;
    private ISlotRepository _slots;

    public GetBookingsByEventService(ISlotRepository slots, IBookingRepository bookings)
    {
        _slots = slots;
        _bookings = bookings;
    }

    public async Task<IEnumerable<BookingDto>> HandleAsync(GetBookingsByEventQuery query, CancellationToken ct)
    {
        var slots = await _slots.GetByEventIdAsync(query.eventId, ct);
        var bookingsBySlot = slots.ToDictionary(slot => slot, slot => _bookings.GetBySlotIdAsync(slot.Id, ct));
        var result = new List<BookingDto>();

        foreach (var slot in bookingsBySlot.Keys)
        {
            var bookings = await bookingsBySlot[slot];

            foreach (var booking in bookings)
                result.Add(new BookingDto(booking.Id, query.eventId, slot.Id, booking.Status, slot.StartTime, slot.EndTime));
        }

        return result;
    }
}
