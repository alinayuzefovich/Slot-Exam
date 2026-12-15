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

    private IBookingRepository _bookings;


    public RescheduleBookingService(BookSlotCommandService bookSlotCommandService, DeleteBookingService deleteBookingService, IBookingRepository bookings)
    {
        this.bookSlotCommandService = bookSlotCommandService;
        this.deleteBookingService = deleteBookingService;
        _bookings = bookings;
    }

    public async Task<Guid> HandleAsync(RescheduleBookingCommand command, CancellationToken ct)
    {
        var oldBooking = await _bookings.GetByIdAsync(command.oldBookingId, ct)
            ?? throw new KeyNotFoundException($"Не существует записи с id {command.oldBookingId}");

        var newBookingId = await bookSlotCommandService.HandleAsync(new BookSlotCommand(oldBooking.OwnerId, command.newSlotId), ct);

        await deleteBookingService.HandleAsync(new DeleteBookingCommand(command.oldBookingId), ct);

        return newBookingId;
    }
}
