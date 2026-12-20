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

    public EditEventDescriptionService(IStudyEventRepository events)
    {
        _events = events;
    }

    public async Task HandleAsync(EditEventDescriptionCommand command, CancellationToken ct)
    {
        var e = await _events.GetByIdAsync(command.eventId, ct)
            ?? throw new KeyNotFoundException($"Нет события с id {command.eventId}");

        var newDescription = new EventDescription(command.title, command.descriprion, command.type, 
            new Address(command.city, command.street, command.houseNumber), command.cancelDeadlineHours);

        e.UpdateDescription(newDescription, command.groupIds);

        await _events.UpdateAsync(e, ct);
    }
}
