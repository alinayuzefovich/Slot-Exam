using Application.DTO;
using Application.Querries;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http.Headers;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class GetGroupsByUniversityService
{
    private IGroupRepository _groups;
    private IUniversityRepository _universities;

    public GetGroupsByUniversityService(IGroupRepository groups, IUniversityRepository universities)
    {
        _groups = groups;
        _universities = universities;
    }

    public async Task<IEnumerable<GroupDto>> Handle(GetGroupsByUniversityQuery query, CancellationToken ct)
    {
        var groups = await _groups.GetByUniversityIdAsync(query.universityId, ct);
        var result = new List<GroupDto>();

        foreach (var group in groups)
        {
            var university = await _universities.GetByIdAsync(group.UniversityId, ct)
                ?? throw new Exception("");


            result.Add(new GroupDto(group.Id, group.Name, university.Name));
        }

        return result;
    }
}
