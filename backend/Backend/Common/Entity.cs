using System;
using System.Collections.Generic;
using System.Linq;
using System.Numerics;
using System.Text;
using System.Threading.Tasks;

public abstract class Entity
{
    public Guid Id { get; protected set; }

    public static bool operator ==(Entity? left, Entity? right) => Equals(left, right);

    public static bool operator !=(Entity? left, Entity? right) => !(left == right);

    public override bool Equals(object? obj) => obj is Entity entity && Id == entity.Id;

    public override int GetHashCode() => Id.GetHashCode();
}
