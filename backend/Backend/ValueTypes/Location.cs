using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.ValueTypes;

public class Location
{
    public const int ClassroomMaxLength = 80;

    public Address Address { get; }
    public string ClassRoom { get; private set; }

    public Location (Address address, int classRoom)
        : this(address, classRoom.ToString()) { }

    public Location (Address address, string classRoom)
    {
        Address = address;
        SetClassroom(classRoom);
    }

    private Location() { }

    public void SetClassroom(string? classroom)
    {
        var value = classroom?.Trim() ?? "";
        if (value.Length > ClassroomMaxLength)
            throw new ArgumentException($"Название аудитории должно быть не длиннее {ClassroomMaxLength} символов");
        ClassRoom = value;
    }

    public string GetAddress()
    {
        return Address.ToString();
    }

    public override string ToString()
    {
        return string.IsNullOrEmpty(ClassRoom) ? Address.ToString() : Address.ToString() + $", ауд. {ClassRoom}";
    }
}
