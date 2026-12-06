using Application.Commands;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class CancelEventService
{
    private IStudyEventRepository _events;

    public CancelEventService(IStudyEventRepository events)
    {
        _events = events;
    }

    public async Task Handle(CancelEventCommand command, CancellationToken ct)
    {
        var e = await _events.GetByIdAsync(command.eventId, ct)
            ?? throw new Exception($"Нет события с id {command.eventId}");

        e.CancelEvent();

        await _events.UpdateAsync(e, ct);
    }
}
