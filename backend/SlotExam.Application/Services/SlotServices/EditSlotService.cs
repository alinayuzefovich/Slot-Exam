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

public class EditSlotService: IReturnService<EditSlotCommand, ShortSlotDto>
{
    private ISlotRepository _slots;

    public EditSlotService(ISlotRepository slots)
    {
        _slots = slots; 
    }

    public async Task<ShortSlotDto> ChangeClassroomAsync(Guid id, string? classroom, CancellationToken ct)
    {
        var slot = await _slots.GetByIdAsync(id, ct)
            ?? throw new KeyNotFoundException("Слот не найден");
        slot.ChangeClassroom(classroom);
        await _slots.UpdateAsync(slot, ct);
        return slot.ToShortSlotDto();
    }

    public async Task<ShortSlotDto> HandleAsync(EditSlotCommand command, CancellationToken ct)
    {
        var slot = await _slots.GetByIdAsync(command.slotId, ct)
            ?? throw new KeyNotFoundException($"Нет слота с id {command.slotId}");

        slot.UpdateSlot(command.startTime, command.endTime, command.capacity, command.classroom);

        await _slots.UpdateAsync(slot, ct);

        return slot.ToShortSlotDto();
    }
}
