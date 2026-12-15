using Application.Querries;
using Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace Web.Controllers;

[ApiController]
[Route("api/universities")]
public class UniversitiesController : ControllerBase
{
    private readonly GetAllUniversitiesService _all;
    private readonly GetGroupsByUniversityService _groups;

    public UniversitiesController(GetAllUniversitiesService all, GetGroupsByUniversityService groups)
    {
        _all = all;
        _groups = groups;
    }

    // GET: api/universities
    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct) => Ok(await _all.HandleAsync(ct));

    // GET: api/universities/{id}/groups
    [HttpGet("{id:guid}/groups")]
    public async Task<IActionResult> GetGroups(Guid id, CancellationToken ct)
        => Ok(await _groups.HandleAsync(new GetGroupsByUniversityQuery(id), ct));
}