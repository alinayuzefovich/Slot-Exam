using Domain.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;

namespace Domain.Repositories;

public interface IUniversityRepository: IRepository<University>
{
    Task<IEnumerable<University>> GetAll(CancellationToken ct);
}
