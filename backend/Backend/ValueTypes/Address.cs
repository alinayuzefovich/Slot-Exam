using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

public class Address
{
    public string City { get; }
    public string Street { get; }
    public string HouseNumber { get; }

    public Address(string city, string street, string houseNumber)
    {
        City = city;
        Street = street;
        HouseNumber = houseNumber;
    }

    private Address() { }

    public override string ToString()
    {
        return string.Join(", ", new[]
        {
            string.IsNullOrWhiteSpace(City) ? null : $"г. {City}",
            string.IsNullOrWhiteSpace(Street) ? null : string.IsNullOrWhiteSpace(City) ? Street : $"ул. {Street}",
            string.IsNullOrWhiteSpace(HouseNumber) ? null : $"д. {HouseNumber}"
        }.OfType<string>());
    }
}
