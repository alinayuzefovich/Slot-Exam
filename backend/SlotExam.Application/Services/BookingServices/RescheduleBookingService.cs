using Application.Commands;
using Application.Common;
using Domain.Repositories;
using SlotExam.Application;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class RescheduleBookingService: IReturnService<RescheduleBookingCommand, Guid>
{
    private BookSlotCommandService bookSlotCommandService;
    private DeleteBookingService deleteBookingService;

    private readonly IBookingRepository _bookings;
    private readonly ISlotRepository _slots;


    public RescheduleBookingService(BookSlotCommandService bookSlotCommandService, DeleteBookingService deleteBookingService, IBookingRepository bookings, ISlotRepository slots)
    {
        this.bookSlotCommandService = bookSlotCommandService;
        this.deleteBookingService = deleteBookingService;
        _bookings = bookings;
        _slots = slots;
    }

    public async Task<Guid> HandleAsync(RescheduleBookingCommand command, CancellationToken ct)
    {
        var oldBooking = await _bookings.GetByIdAsync(command.oldBookingId, ct)
            ?? throw new KeyNotFoundException($"Не существует записи с id {command.oldBookingId}");

        if (oldBooking.Status != BookingStatus.Active)
            throw new InvalidOperationException("Запись уже отменена");

        var oldSlot = await _slots.GetByIdAsync(oldBooking.SlotId, ct);
        var newSlot = await _slots.GetByIdAsync(command.newSlotId, ct);

        if (newSlot is null || oldSlot?.StudyEventId != newSlot.StudyEventId || oldSlot.Id == newSlot.Id)
            throw new ArgumentException("Выберите другое время этого мероприятия");

        await deleteBookingService.HandleAsync(new DeleteBookingCommand(command.oldBookingId), ct);
        return await bookSlotCommandService.HandleAsync(new BookSlotCommand(oldBooking.OwnerId, command.newSlotId), ct);
    }
}
