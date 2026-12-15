using Application.Common;
using Domain.Repositories;
using SlotExam.Application;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class DeleteBookingService: INoReturnService<DeleteBookingCommand>
{
    private IBookingRepository _bookings;
    private ISlotRepository _slots;
    private IStudyEventRepository _events;

    public DeleteBookingService(IBookingRepository bookings, ISlotRepository slots, IStudyEventRepository events)
    {
        _slots = slots;
        _bookings = bookings;
        _events = events;
    }

    public async Task HandleAsync(DeleteBookingCommand command, CancellationToken ct)
    {
        var booking = await _bookings.GetByIdAsync(command.bookingId, ct)
            ?? throw new KeyNotFoundException($"Нет записи с id {command.bookingId}");
        var slot = await _slots.GetByIdAsync(booking.SlotId, ct)
            ?? throw new KeyNotFoundException($"Нет слота с id {booking.SlotId}");
        var e = await _events.GetByIdAsync(slot.StudyEventId, ct)
            ?? throw new KeyNotFoundException($"Нет события с id {slot.StudyEventId}");

        if (booking.Status == BookingStatus.Cancelled)
            return;

        if (!command.organizer && (slot.IsPast ||
            (slot.StartTime - DateTime.UtcNow).TotalHours < e.Description.DeadlineHours))
            throw new InvalidOperationException("Нельзя отменить бронь после истечения дедлайна");

        slot.CancelBooking();

        booking.Cancel();
        await _slots.UpdateAsync(slot, ct);
    }
}
