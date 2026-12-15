using Application.DTO;
using Domain.Aggregates;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Runtime.CompilerServices;
using System.Text;
using System.Threading.Tasks;

namespace Application.Converters;

public static class ShortSlotDtoConverter
{
    public static ShortSlotDto ToShortSlotDto(this Slot slot)
    {
        return new ShortSlotDto(slot.Id, slot.StartTime, slot.EndTime, slot.MaxCapacity, slot.Location.ClassRoom);
    }
}
