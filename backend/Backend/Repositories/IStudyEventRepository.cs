using Domain.Aggregates;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Repositories;

public interface IStudyEventRepository: IRepository<StudyEvent>
{
    Task<IEnumerable<StudyEvent>> GetVisibleToAsync(Guid userId, Guid groupId, CancellationToken ct);
    Task<IEnumerable<StudyEvent>> GetByOwnerIdAsync(Guid ownerId, CancellationToken ct);
    Task UpdateAsync(StudyEvent studyEvent, CancellationToken ct);
}

