using Application.Commands;
using Application.Common;
using Application.Converters;
using Application.DTO;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection.Metadata;
using System.Runtime.CompilerServices;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class AddSlotsToEventService: IReturnService<AddSlotsToEventCommand, IEnumerable<ShortSlotDto>>
{
    private ISlotRepository _slots;
    private IStudyEventRepository _events;

    public AddSlotsToEventService(ISlotRepository slots, IStudyEventRepository events) 
    {
        _slots = slots;
        _events = events;
    }

    public async Task<IEnumerable<ShortSlotDto>> HandleAsync(AddSlotsToEventCommand command, CancellationToken ct)
    {
        var e = await _events.GetByIdAsync(command.eventId, ct)
            ?? throw new Exception();
        var result = new List<ShortSlotDto>();   

        foreach (var slotCommand in command.slotCommands)
        {
            var newSlot = e.AddSlot(slotCommand.capacity, slotCommand.startTime, slotCommand.endTime, slotCommand.classroom);

            result.Add(newSlot.ToShortSlotDto());
            await _slots.AddAsync(newSlot, ct);
        }

        return result;
    }
}
