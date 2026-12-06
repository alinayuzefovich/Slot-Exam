using Application.Commands;
using Domain.Repositories;
using SlotExam.Application;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class RescheduleBookingService
{
    private BookSlotCommandService bookSlotCommandService;
    private DeleteBookingService deleteBookingService;

    private ISlotRepository _slots;
    private IBookingRepository _bookings;


    public RescheduleBookingService(BookSlotCommandService bookSlotCommandService, DeleteBookingService deleteBookingService, ISlotRepository slots, IBookingRepository bookings)
    {
        this.bookSlotCommandService = bookSlotCommandService;
        this.deleteBookingService = deleteBookingService;
        _slots = slots;
        _bookings = bookings;
    }

    public async Task<Guid> Handle(RescheduleBookingCommand command, CancellationToken ct)
    {
        var oldBooking = await _bookings.GetByIdAsync(command.oldBookingId, ct)
            ?? throw new Exception($"Не существует записи с id {command.oldBookingId}");

        var newBookingId = await bookSlotCommandService.HandleAsync(new BookSlotCommand(oldBooking.OwnerId, command.newSlotId), ct);

        await deleteBookingService.Handle(new DeleteBookingCommand(command.oldBookingId), ct);

        return newBookingId;
    }
}
