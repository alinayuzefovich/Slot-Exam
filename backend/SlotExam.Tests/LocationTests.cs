using Domain.ValueTypes;
using NUnit.Framework;

namespace SlotExam.Tests;

public class LocationTests
{
    [Test]
    public void SetClassroom_SurroundingSpaces_TrimsName()
    {
        var location = new Location(new Address("Екатеринбург", "Мира", "19"), "101");

        location.SetClassroom("  Б-202  ");

        Assert.That(location.ClassRoom, Is.EqualTo("Б-202"));
    }

    [Test]
    public void SetClassroom_NameTooLong_ThrowsAndPreservesPreviousName()
    {
        var location = new Location(new Address("Екатеринбург", "Мира", "19"), "101");
        var longName = new string('А', Location.ClassroomMaxLength + 1);

        Assert.Throws<ArgumentException>(() => location.SetClassroom(longName));

        Assert.That(location.ClassRoom, Is.EqualTo("101"));
    }
}
