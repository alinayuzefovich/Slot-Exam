using Application.Common;
using Application.Converters;
using Application.DTO;
using Application.Querries;
using Domain.Aggregates;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class GetOwnerEventsService: IReturnService<GetOwnerEventsQuery, IEnumerable<ShortEventInfoDto>>
{
    private IUserRepository _users;
    private IStudyEventRepository _events;
    private ISlotRepository _slots;
    private IBookingRepository _bookings;

    public GetOwnerEventsService(IUserRepository users, IStudyEventRepository events, ISlotRepository slots, IBookingRepository bookings)
    {
        _users = users;
        _events = events;
        _slots = slots;
        _bookings = bookings;
    }

    public async Task<IEnumerable<ShortEventInfoDto>> HandleAsync(GetOwnerEventsQuery query, CancellationToken ct)
    {
        var owner = await _users.GetByIdAsync(query.ownerId, ct)
            ?? throw new ArgumentException($"Нет пользователя с id {query.ownerId}");

        var events = await _events.GetByOwnerIdAsync(owner.Id, ct);
        var result = new List<ShortEventInfoDto>();

        foreach (var e in events)
        {
            var slots = await _slots.GetByEventIdAsync(e.Id, ct);
            var bookingTasks = slots.Select(slot => _bookings.GetBySlotIdAsync(slot.Id, ct));
            var bookings = new List<IEnumerable<Booking>>();

            foreach (var bookingTask in bookingTasks)
                bookings.Add(await bookingTask);

            result.Add(e.ToShortEventInfoDto(owner, owner, slots, bookings.SelectMany(c => c)));
        }

        return result;
    }
}
