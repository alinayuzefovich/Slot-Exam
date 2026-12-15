using Application.Commands;
using Application.Converters;
using Application.DTO;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class EditSlotService
{
    private ISlotRepository _slots;
    private IStudyEventRepository _events;

    public EditSlotService(ISlotRepository slots, IStudyEventRepository events)
    {
        _slots = slots; 
        _events = events;
    }

    public async Task<ShortSlotDto> Handle(EditSlotCommand command, CancellationToken ct)
    {
        var slot = await _slots.GetByIdAsync(command.slotId, ct)
            ?? throw new Exception();

        slot.UpdateSlot(command.startTime, command.endTime, command.capacity, command.classroom);

        await _slots.UpdateAsync(slot, ct);

        return slot.ToShortSlotDto();
    }
}
