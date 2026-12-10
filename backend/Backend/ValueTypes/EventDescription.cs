using Domain.ValueTypes;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

public class EventDescription
{
    public string Title { get; }
    public string Description { get; }
    public string Type { get; }
    public int DeadlineHours { get; }
    public Address Address { get; }

    public EventDescription(string title, string description, string type, Address address, int deadlineHours=-1)
    {
        Title = title;
        Description = description;
        Type = type;
        DeadlineHours = deadlineHours;
        Address = address;
    }

    private EventDescription() { }
}
