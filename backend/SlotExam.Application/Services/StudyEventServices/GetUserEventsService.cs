using Application.Common;
using Application.Converters;
using Application.DTO;
using Application.Querries;
using Domain.Aggregates;
using Domain.Enums;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class GetUserEventsService: IReturnService<GetUserEventsQuery, IEnumerable<ShortEventInfoDto>>
{
    private IUserRepository _users;
    private ISlotRepository _slots;
    private IStudyEventRepository _events;
    private IBookingRepository _bookings;

    public GetUserEventsService(IUserRepository users, ISlotRepository slots, IStudyEventRepository events, IBookingRepository bookings)
    {
        _users = users;
        _slots = slots;
        _events = events;
        _bookings = bookings;
    }

    public async Task<IEnumerable<ShortEventInfoDto>> HandleAsync(GetUserEventsQuery query, CancellationToken ct)
    {
        var user = await _users.GetByIdAsync(query.userId, ct)
            ?? throw new KeyNotFoundException($"Нет пользователя с id {query.userId}");
        var events = await _events.GetVisibleToAsync(user.Id, user.GroupId, ct);

        var result = new List<ShortEventInfoDto>();
     
        foreach (var e in events)
        {
            if (e.Status != StudyEventStatus.Active)
                continue;

            var owner = await _users.GetByIdAsync(e.OwnerId, ct)
                ?? throw new KeyNotFoundException($"Нет пользователя с id {e.OwnerId}");
            var slots = await _slots.GetByEventIdAsync(e.Id, ct);
            var bookingTasks = slots.Select(slot => _bookings.GetBySlotIdAsync(slot.Id, ct));
            var bookings = new List<IEnumerable<Booking>>();

            foreach (var bookingTask in bookingTasks)
                bookings.Add(await bookingTask);

            result.Add(e.ToShortEventInfoDto(owner, user, slots, bookings.SelectMany(c => c)));
        }

        return result;
    }

}
