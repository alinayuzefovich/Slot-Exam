using System.Text.Json.Serialization;
using Application.Services;
using Domain.Repositories;
using Infrastructure;
using Infrastructure.Repositories;
using Microsoft.EntityFrameworkCore;
using Web;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddExceptionHandler<ApplicationExceptionHandler>();
builder.Services.AddProblemDetails();

var frontendOrigins = builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? [];
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins(frontendOrigins).AllowAnyHeader().AllowAnyMethod()));
builder.Services.AddScoped<EventAccess>();

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("Default")));

builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<ISlotRepository, SlotRepository>();
builder.Services.AddScoped<IBookingRepository, BookingRepository>();
builder.Services.AddScoped<IUniversityRepository, UniversityRepository>();
builder.Services.AddScoped<IStudyEventRepository, StudyEventRepository>();
builder.Services.AddScoped<IGroupRepository, GroupRepository>();
builder.Services.AddScoped<EditSlotService>();

builder.Services.AddScoped<AuthTelegramUserCommandService>();
builder.Services.AddScoped<EditProfileCommandService>();
builder.Services.AddScoped<BookSlotCommandService>();
builder.Services.AddScoped<DeleteBookingService>();
builder.Services.AddScoped<DeleteSlotService>();
builder.Services.AddScoped<GetUserEventsService>();
builder.Services.AddScoped<GetFullEventInfoService>();
builder.Services.AddScoped<GetUserBookingsService>();
builder.Services.AddScoped<GetUserService>();
builder.Services.AddScoped<GetOwnerEventsService>();
builder.Services.AddScoped<CreateStudyEventService>();
builder.Services.AddScoped<EditEventDescriptionService>();
builder.Services.AddScoped<PublishEventService>();
builder.Services.AddScoped<CancelEventService>();
builder.Services.AddScoped<GetSlotsByEventService>();
builder.Services.AddScoped<AddSlotsToEventService>();
builder.Services.AddScoped<GetBookingsByEventService>();
builder.Services.AddScoped<RescheduleBookingService>();
builder.Services.AddScoped<GetAllUniversitiesService>();
builder.Services.AddScoped<GetGroupsByUniversityService>();

var app = builder.Build();

app.UseExceptionHandler();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors();
app.UseMiddleware<TelegramAuthentication>();

app.MapControllers();

app.Run();