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
    private readonly IUserRepository _users;

    public GetBookingsByEventService(ISlotRepository slots, IBookingRepository bookings, IUserRepository users)
    {
        _slots = slots;
        _bookings = bookings;
        _users = users;
    }

    public async Task<IEnumerable<BookingDto>> HandleAsync(GetBookingsByEventQuery query, CancellationToken ct)
    {
        var slots = await _slots.GetByEventIdAsync(query.eventId, ct);
        var result = new List<BookingDto>();

        foreach (var slot in slots)
        {
            var bookings = await _bookings.GetBySlotIdAsync(slot.Id, ct);

            foreach (var booking in bookings)
            {
                var user = await _users.GetByIdAsync(booking.OwnerId, ct);
                result.Add(new BookingDto(booking.Id, query.eventId, slot.Id, booking.Status, slot.StartTime, slot.EndTime, booking.CommentText, user?.GetFullName()));
            }
        }

        return result;
    }
}
