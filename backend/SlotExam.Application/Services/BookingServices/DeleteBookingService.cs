using Domain.Repositories;
using SlotExam.Application;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class DeleteBookingService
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

    public async Task Handle(DeleteBookingCommand command, CancellationToken ct)
    {
        var booking = await _bookings.GetByIdAsync(command.bookingId, ct)
            ?? throw new ArgumentException($"Нет записа с id {command.bookingId}");
        var slot = await _slots.GetByIdAsync(booking.SlotId, ct)
            ?? throw new Exception();
        var e = await _events.GetByIdAsync(slot.StudyEventId, ct);

        if ((slot.StartTime - DateTime.UtcNow).TotalHours < e.Description.DeadlineHours)
            throw new Exception("Нельзя отменить бронь после истечения дедлайна");

        slot.CancelBooking();

        await _bookings.DeleteAsync(booking, ct);
    }
}
