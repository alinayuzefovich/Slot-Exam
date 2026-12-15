using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Application.Common;

public interface IOnlyReturnService<TOutput>
{
    Task<TOutput> HandleAsync(CancellationToken ct);
}

public interface INoReturnService<TRequest>
    where TRequest : IApplicationRequest
{
    Task HandleAsync(TRequest request, CancellationToken ct);
}

public interface IReturnService<TRequest, TOutput>
    where TRequest: IApplicationRequest
{
    Task<TOutput> HandleAsync(TRequest request, CancellationToken ct);
}