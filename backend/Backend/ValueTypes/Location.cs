using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.ValueTypes;

public class Location
{
    public Address Address { get; }
    public string ClassRoom { get; private set; }

    public Location (Address address, int classRoom)
        : this(address, classRoom.ToString()) { }

    public Location (Address address, string classRoom)
    {
        Address = address;
        ClassRoom = classRoom;
    }

    private Location() { }

    public void SetClassroom(string classroom) => ClassRoom = classroom;

    public string GetAddress()
    {
        return Address.ToString();
    }

    public override string ToString()
    {
        return Address.ToString() + $", ауд. {ClassRoom}";
    }
}
