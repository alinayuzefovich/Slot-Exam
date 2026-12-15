using Application.Commands;
using Application.Common;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class DeleteSlotService: INoReturnService<DeleteSlotCommand>
{
    private ISlotRepository _slots;
    private IBookingRepository _bookings;

    public DeleteSlotService(ISlotRepository slots, IBookingRepository bookings)
    {
        _slots = slots;
        _bookings = bookings;
    }

    public async Task HandleAsync(DeleteSlotCommand command, CancellationToken ct)
    {
        var slot = await _slots.GetByIdAsync(command.slotId, ct)
            ?? throw new KeyNotFoundException($"Не существует слота с id {command.slotId}");
        
        var bookings = await _bookings.GetBySlotIdAsync(command.slotId, ct);
        
        foreach (var booking in bookings.Where(b => b.Status == BookingStatus.Active))
        {
            slot.CancelBooking();
            booking.Cancel();
        }

        slot.Archive();
        await _slots.UpdateAsync(slot, ct);
    }
}

