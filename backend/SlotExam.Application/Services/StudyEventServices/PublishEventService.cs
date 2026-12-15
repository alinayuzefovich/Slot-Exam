using Application.Commands;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class PublishEventService
{
    private IStudyEventRepository _events;

    public PublishEventService(IStudyEventRepository events)
    {
        _events = events;
    }

    public async Task Handle(PublishEventCommand command, CancellationToken ct)
    {
        var e = await _events.GetByIdAsync(command.eventId, ct)
            ?? throw new Exception($"Нет события с id {command.eventId}");

        e.PublishEvent();

        await _events.UpdateAsync(e, ct);
    }
}
