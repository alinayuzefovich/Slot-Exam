using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Entities;

public class Group: Entity
{
    public Guid UniversityId { get; }
    public string Name { get; }
    

    private Group(Guid id, string name, Guid universityId)
    {
        Id = id;
        Name = name;
        UniversityId = universityId;
    }

    private Group() { }

    public static Group CreateGroup(string name, Guid universityId)
    {
        return new Group(Guid.NewGuid(), name, universityId);
    }
}
