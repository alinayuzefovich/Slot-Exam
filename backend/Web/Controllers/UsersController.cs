using Application.Commands;
using Application.Querries;
using Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace Web.Controllers;

public record UpdateProfileRequest(string Name, string Surname, string GroupName, string UniversityName, bool NotificationsEnabled);

[ApiController]
[Route("api/me")]
public class UsersController : ControllerBase
{
    private readonly EditProfileCommandService _editProfile;
    private readonly GetUserBookingsService _userBookings;

    public UsersController(EditProfileCommandService editProfile, GetUserBookingsService userBookings)
    {
        _editProfile = editProfile;
        _userBookings = userBookings;
    }

    // GET: api/me
    // TODO: в Application нет запроса "получить профиль" (GetUserProfileService)
    [HttpGet]
    public IActionResult GetMyProfile() => this.NotImplementedYet();

    // PATCH: api/me
    [HttpPatch]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> UpdateMyProfile([FromBody] UpdateProfileRequest request, CancellationToken ct)
    {
        await _editProfile.HandleAsync(
            new EditProfileCommand(this.GetCurrentUserId(), request.Name, request.Surname,
                request.GroupName, request.UniversityName, request.NotificationsEnabled),
            ct);
        return NoContent();
    }

    // GET: api/me/events
    // TODO: мероприятия ОРГАНИЗАТОРА. GetUserEventsService отдаёт события группы (см. GET api/events).
    [HttpGet("events")]
    public IActionResult GetMyEvents() => this.NotImplementedYet();

    // GET: api/me/bookings
    [HttpGet("bookings")]
    [ProducesResponseType(typeof(IEnumerable<BookingDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMyBookings(CancellationToken ct)
        => Ok(await _userBookings.HandleAsync(new GetUserBookingsQuery(this.GetCurrentUserId()), ct));
}