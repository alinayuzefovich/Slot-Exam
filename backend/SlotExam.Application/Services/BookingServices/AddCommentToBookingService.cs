using Application.Commands;
using Application.Common;
using Domain.Aggregates;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class AddCommentToBookingService : INoReturnService<AddCommentToBookingCommand>
{
    private readonly IBookingRepository _bookings;

    public AddCommentToBookingService(IBookingRepository bookings)
    {
        _bookings = bookings;
    }

    public async Task HandleAsync(AddCommentToBookingCommand request, CancellationToken ct)
    {
        var booking = await _bookings.GetByIdAsync(request.bookingId, ct)
            ?? throw new KeyNotFoundException($"Нет записи с id {request.bookingId}");

        booking.ChangeComment(request.text);

        await _bookings.UpdateAsync(booking, ct);
    }
}
