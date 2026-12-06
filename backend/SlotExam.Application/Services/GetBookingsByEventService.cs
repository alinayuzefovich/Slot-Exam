using Application.Querries;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection.Metadata;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class GetBookingsByEventService
{
    private IBookingRepository _bookings;
    private IStudyEventRepository _events;
    private ISlotRepository _slots;

    public GetBookingsByEventService(ISlotRepository slots, IStudyEventRepository events, IBookingRepository bookings)
    {
        _slots = slots;
        _bookings = bookings;
        _events = events;
    }

    public async Task<IEnumerable<BookingDto>> Handle(GetBookingsByEventQuery query, CancellationToken ct)
    {
        var slots = await _slots.GetByEventIdAsync(query.eventId, ct);
        var bookingsBySlotId = slots.ToDictionary(slot => slot, slot => _bookings.GetBySlotIdAsync(slot.Id, ct)));
        var result = new List<BookingDto>();

        foreach (var slot in bookingsBySlotId.Keys)
        {
            var bookings = await Task.WhenAll(bookingsBySlotId[slot]);

            foreach (var booking in bookings.SelectMany(c => c))
                result.Add(new BookingDto(booking.Id, query.eventId, slot.Id, booking.Status, slot.StartTime, slot.EndTime));
        }

        return result;
    }
}
