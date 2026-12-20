using Application.Commands;
using Application.Common;
using Application.DTO;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Diagnostics.Metrics;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class EditEventDescriptionService: INoReturnService<EditEventDescriptionCommand>
{
    private IStudyEventRepository _events;
    private IBookingRepository _bookings;
    private ISlotRepository _slots;
    private IUserRepository _users;

    public EditEventDescriptionService(IStudyEventRepository events, IBookingRepository bookings,\
        ISlotRepository slots, IUserRepository users)
    {
        _events = events;
        _bookings = bookings;
        _slots = slots;
        _users = users;
    }

    public async Task HandleAsync(EditEventDescriptionCommand command, CancellationToken ct)
    {
        var e = await _events.GetByIdAsync(command.eventId, ct)
            ?? throw new KeyNotFoundException($"Нет события с id {command.eventId}");

        var newDescription = new EventDescription(command.title, command.descriprion, command.type, 
            new Address(command.city, command.street, command.houseNumber), command.cancelDeadlineHours);

        var slots = await _slots.GetByEventIdAsync(command.eventId, ct);
        
        foreach (var groupId in e.GroupIds)
        {
            if (command.groupIds is null || !command.groupIds.Contains(groupId))
            {
                foreach (var slot in slots)
                {
                    var bookings = await _bookings.GetBySlotIdAsync(slot.Id, ct);

                    foreach (var booking in bookings)
                    {
                        var owner = await _users.GetByIdAsync(booking.OwnerId, ct)
                            ?? throw new KeyNotFoundException($"Нет пользователя с id {booking.OwnerId}");

                        if (owner.GroupId == groupId)
                        {
                            booking.Cancel();
                            slot.CancelBooking();
                        }
                    }

                    await _slots.UpdateAsync(slot, ct); 
                }
            }
        }
        e.UpdateDescription(newDescription, command.groupIds);

        await _events.UpdateAsync(e, ct);
    }
}
