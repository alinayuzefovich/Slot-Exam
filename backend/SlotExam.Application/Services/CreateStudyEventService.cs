using Application.Commands;
using Application.Converters;
using Application.DTO;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class CreateStudyEventService
{
    private IStudyEventRepository _events;
    private IUserRepository _users;

    public CreateStudyEventService(IStudyEventRepository events, IUserRepository users)
    {
        _events = events;
        _users = users;
    }

    public async Task<FullEventInfoDto> Handle(CreateStudyEventCommand command, CancellationToken ct)
    {
        var owner = await _users.GetByIdAsync(command.creatorId, ct)
            ?? throw new Exception();

        var newEvent = owner.CreateEvent(command.description, command.address, command.attachedGroups);
        await _events.AddAsync(newEvent, ct);

        return newEvent.ToFullEventInfoDto(owner, 0);
    }

}
