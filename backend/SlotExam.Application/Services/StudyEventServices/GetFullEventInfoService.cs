using Application.Common;
using Application.Converters;
using Application.DTO;
using Application.Querries;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class GetFullEventInfoService: IReturnService<GetFullEventInfoQuery, FullEventInfoDto>
{
    private IStudyEventRepository _events;
    private IUserRepository _users;
    private ISlotRepository _slots;

    public GetFullEventInfoService(IStudyEventRepository events, IUserRepository users, ISlotRepository slots)
    {
        _events = events;
        _users = users;
        _slots = slots;
    }

    public async Task<FullEventInfoDto> HandleAsync(GetFullEventInfoQuery query, CancellationToken ct)
    {
        var studyEvent = await _events.GetByIdAsync(query.eventId, ct)
            ?? throw new KeyNotFoundException($"Нет события с id {query.eventId}");
        var owner = await _users.GetByIdAsync(studyEvent.OwnerId, ct)
            ?? throw new KeyNotFoundException($"Нет пользователя с id {studyEvent.OwnerId}");
        var slots = await _slots.GetByEventIdAsync(query.eventId, ct);

        var totalFreeSlots = 0;

        foreach (var slot in slots)
        {
            totalFreeSlots += slot.MaxCapacity - slot.CurrentCapacity;
        }

        return studyEvent.ToFullEventInfoDto(owner, totalFreeSlots);
    }
}
