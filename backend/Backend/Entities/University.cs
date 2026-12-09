using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities;

public class University: Entity
{
    public string Name { get; }

    private University(Guid id, string name)
    {
        Id = id;
        Name = name;
    }

    private University() { }

    public static University CreateUniversity(string name)
    {
        if (name == null)
            throw new ArgumentNullException("Имя вуза не может быть нулевым");

        return new University(Guid.NewGuid(), name);
    }
}
