using Application.Commands;
using Application.Common;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http.Headers;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class CancelEventService: INoReturnService<CancelEventCommand>
{
    private IStudyEventRepository _events;

    public CancelEventService(IStudyEventRepository events)
    {
        _events = events;
    }

    public async Task HandleAsync(CancelEventCommand command, CancellationToken ct)
    {
        var e = await _events.GetByIdAsync(command.eventId, ct)
            ?? throw new KeyNotFoundException($"Нет события с id {command.eventId}");

        e.CancelEvent();

        await _events.UpdateAsync(e, ct);
    }
}
