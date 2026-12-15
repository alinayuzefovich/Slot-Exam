using Application.Commands;
using Application.DTO;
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
    private readonly GetUserService _getUser;
    private readonly GetOwnerEventsService _ownerEvents;

    public UsersController(EditProfileCommandService editProfile, GetUserBookingsService userBookings,
        GetUserService getUser, GetOwnerEventsService ownerEvents)
    {
        _editProfile = editProfile;
        _userBookings = userBookings;
        _getUser = getUser;
        _ownerEvents = ownerEvents;
    }

    // GET: api/me
    [HttpGet]
    [ProducesResponseType(typeof(UserDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMyProfile(CancellationToken ct)
        => Ok(await _getUser.HandleAsync(new GetUserQuery(this.GetCurrentUserId()), ct));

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

    // GET: api/me/events (мероприятия организатора)
    [HttpGet("events")]
    [ProducesResponseType(typeof(IEnumerable<ShortEventInfoDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMyEvents(CancellationToken ct)
        => Ok(await _ownerEvents.HandleAsync(new GetOwnerEventsQuery(this.GetCurrentUserId()), ct));

    // GET: api/me/bookings
    [HttpGet("bookings")]
    [ProducesResponseType(typeof(IEnumerable<BookingDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMyBookings(CancellationToken ct)
        => Ok(await _userBookings.HandleAsync(new GetUserBookingsQuery(this.GetCurrentUserId()), ct));
}