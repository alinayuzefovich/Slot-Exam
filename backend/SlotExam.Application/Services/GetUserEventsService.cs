using Application.Converters;
using Application.DTO;
using Application.Querries;
using Domain.Enums;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class GetUserEventsService
{
    private IUserRepository _users;
    private ISlotRepository _slots;
    private IStudyEventRepository _events;
    private IBookingRepository _bookings;

    public GetUserEventsService(IUserRepository users, ISlotRepository slots, IStudyEventRepository events)
    {
        _users = users;
        _slots = slots;
        _events = events;
    }

    public async Task<IEnumerable<ShortEventInfoDto>> Handle(GetUserEventsQuery query, CancellationToken ct)
    {
        var user = await _users.GetByIdAsync(query.userId, ct)
            ?? throw new ArgumentException($"Не существует юзера с id {query.userId}");
        var events = await _events.GetByGroupIdAsync(user.GroupId, ct);

        var result = new List<ShortEventInfoDto>();
     

        foreach (var e in events)
        {
            if (e.Status != StudyEventStatus.Active)
                continue;

            var owner = await _users.GetByIdAsync(e.OwnerId, ct);
            var slots = await _slots.GetByEventIdAsync(e.Id, ct);
            var bookingTasks = slots.Select(slot => _bookings.GetBySlotIdAsync(slot.Id, ct));
            var bookings = await Task.WhenAll(bookingTasks);

            result.Add(e.ToShortEventInfoDto(owner, user, slots, bookings.SelectMany(c => c)));
        }

        return result;
    }

}
