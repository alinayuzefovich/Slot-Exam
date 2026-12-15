using Application.Commands;
using Application.Common;
using Application.Converters;
using Application.DTO;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class CreateStudyEventService: IReturnService<CreateStudyEventCommand, FullEventInfoDto>
{
    private IStudyEventRepository _events;
    private IUserRepository _users;
    private ISlotRepository _slots;

    public CreateStudyEventService(IStudyEventRepository events, IUserRepository users, ISlotRepository slots)
    {
        _events = events;
        _users = users;
        _slots = slots;
    }

    public async Task<FullEventInfoDto> HandleAsync(CreateStudyEventCommand command, CancellationToken ct)
    {
        var owner = await _users.GetByIdAsync(command.creatorId, ct)
            ?? throw new KeyNotFoundException($"Нет пользователся с id {command.creatorId}");

        var newEvent = owner.CreateEvent(new EventDescription(command.title, command.description, command.type,
            new Address(command.city, command.street, command.houseNumber), command.cancelDeadlineHours), command.attachedGroups, command.eventId);

        foreach (var slotCommand in command.createSlotCommands)
        {
            var newSlot = newEvent.AddSlot(slotCommand.capacity, slotCommand.startTime, slotCommand.endTime, slotCommand.classroom);

            await _slots.AddAsync(newSlot, ct);
        }

        await _events.AddAsync(newEvent, ct);

        return newEvent.ToFullEventInfoDto(owner, 0);
    }

}
