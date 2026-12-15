using Application.Common;
using Application.DTO;
using Domain.Repositories;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Services;

public class GetAllUniversitiesService: IOnlyReturnService<IEnumerable<UniversityDto>>
{
    private IUniversityRepository _universities;

    public GetAllUniversitiesService(IUniversityRepository universities)
    {
        _universities = universities;
    }

    public async Task<IEnumerable<UniversityDto>> HandleAsync(CancellationToken ct)
    {
        var universities = await _universities.GetAllAsync(ct);

        return universities.Select(u => new UniversityDto(u.Id, u.Name));
    }
}
