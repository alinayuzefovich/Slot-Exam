using Application.Commands;
using Application.Common;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http.Headers;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class CancelEventService: INoReturnService<CancelEventCommand>
{
    private IStudyEventRepository _events;
    private readonly ISlotRepository _slots;
    private readonly IBookingRepository _bookings;

    public CancelEventService(IStudyEventRepository events, ISlotRepository slots, IBookingRepository bookings)
    {
        _events = events;
        _slots = slots;
        _bookings = bookings;
    }

    public async Task HandleAsync(CancelEventCommand command, CancellationToken ct)
    {
        var e = await _events.GetByIdAsync(command.eventId, ct)
            ?? throw new KeyNotFoundException($"Нет события с id {command.eventId}");

        foreach (var slot in await _slots.GetByEventIdAsync(e.Id, ct))
        {
            foreach (var booking in (await _bookings.GetBySlotIdAsync(slot.Id, ct))
                .Where(b => b.Status == BookingStatus.Active))
            {
                slot.CancelBooking();
                booking.Cancel();
            }
        }

        e.CancelEvent();

        await _events.UpdateAsync(e, ct);
    }
}
