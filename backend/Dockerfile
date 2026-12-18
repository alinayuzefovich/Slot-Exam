# ---- build ----
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# сначала только csproj — чтобы слой restore кэшировался
COPY Web/SlotExam.Web.csproj Web/
COPY SlotExam.Application/SlotExam.Application.csproj SlotExam.Application/
COPY SlotExam.Infrastructure/SlotExam.Infrastructure.csproj SlotExam.Infrastructure/
COPY Backend/SlotExam.Domain.csproj Backend/
RUN dotnet restore Web/SlotExam.Web.csproj

COPY . .
RUN dotnet publish Web/SlotExam.Web.csproj -c Release -o /app/publish --no-restore

# ---- runtime ----
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
COPY --from=build /app/publish .
ENV ASPNETCORE_URLS=http://+:8080 \
    ASPNETCORE_ENVIRONMENT=Production
EXPOSE 8080
USER $APP_UID
ENTRYPOINT ["dotnet", "SlotExam.Web.dll"]
