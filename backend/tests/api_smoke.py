"""Run against a migrated, disposable PostgreSQL database and a running API."""

from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from functools import partial
import hashlib
import hmac
import json
import os
import subprocess
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from uuid import uuid4

BASE = os.environ.get("SLOTEXAM_TEST_API", "http://127.0.0.1:5089")
TOKEN = os.environ["Telegram__BotToken"]
SECRET = hmac.new(b"WebAppData", TOKEN.encode(), hashlib.sha256).digest()


def signed_init_data(user_id, age=0):
    fields = {
        "auth_date": str(int(datetime.now(timezone.utc).timestamp()) - age),
        "user": json.dumps({"id": user_id, "first_name": "Test"}, separators=(",", ":")),
    }
    check = "\n".join(f"{key}={value}" for key, value in sorted(fields.items()))
    return urlencode({**fields, "hash": hmac.new(SECRET, check.encode(), hashlib.sha256).hexdigest()})


def request(method, path, status, user=None, body=None, headers=None):
    request_headers = {"Content-Type": "application/json", **(headers or {})}
    if user is not None:
        request_headers["Authorization"] = f"tma {signed_init_data(user)}"
    req = Request(
        f"{BASE}/api{path}", method=method, headers=request_headers,
        data=json.dumps(body).encode() if body is not None else None,
    )
    try:
        response = urlopen(req, timeout=15)
    except HTTPError as exc:
        response = exc
    with response:
        payload = response.read()
        result = json.loads(payload) if payload else None
        expected = status if isinstance(status, tuple) else (status,)
        assert response.code in expected, (method, path, response.code, result)
        return response.code, result


def sql(statement):
    subprocess.run(["psql", "-X", "-v", "ON_ERROR_STOP=1", "-q", "-c", statement], check=True)


def main():
    key = uuid4()
    ids = [(key.int % 1_000_000_000) * 10 + i for i in range(1, 5)]
    teacher, student_one, student_two, outsider = ids
    auth = partial(request, "GET", "/me", 200)
    assert auth(teacher)[1]["needsProfile"]
    sql(f'UPDATE users SET "IsCreator" = true WHERE "TelegramId" = {teacher};')
    assert auth(teacher)[1]["canCreateEvents"]

    university_id, other_group_id = uuid4(), uuid4()
    university = f"Test {key}"
    group = f"Group {key}"
    other_group = f"Other {key}"
    sql(f"""
        INSERT INTO universities ("Id", "Name") VALUES ('{university_id}', '{university}');
        INSERT INTO groups ("Id", "Name", "UniversityId") VALUES
            ('{key}', '{group}', '{university_id}'), ('{other_group_id}', '{other_group}', '{university_id}');
    """)
    for user in ids:
        request("PATCH", "/me", 204, user, {
            "name": "Имя", "surname": "Фамилия", "universityName": university,
            "groupName": "" if user == teacher else other_group, "notificationsEnabled": True,
        })
        profile = auth(user)[1]
        assert not profile["needsProfile"] and profile["isNotificationsEnabled"]

    request("GET", "/me", 401, headers={"X-User-Id": str(key)})
    request("GET", "/me", 401, headers={"Authorization": f"tma {signed_init_data(teacher, 90000)}"})
    request("GET", "/me", 401, headers={"Authorization": f"tma {signed_init_data(teacher)}0"})

    start = datetime.now(timezone.utc) + timedelta(days=2)

    def slot(offset, room=""):
        return {
            "startTime": (start + timedelta(minutes=offset)).isoformat().replace("+00:00", "Z"),
            "endTime": (start + timedelta(minutes=offset + 15)).isoformat().replace("+00:00", "Z"),
            "capacity": 1, "classroom": room,
        }

    event = {
        "title": f"Сдача {key}", "description": "", "type": "lab", "requestId": str(uuid4()),
        "street": "Главный корпус", "groupName": group, "cancelDeadlineHours": 12,
        "slots": [slot(0, "Ауд. 101"), slot(20, "Ауд. 202"), slot(40)],
    }
    request("POST", "/events?publish=true", 409, outsider, event)
    _, created = request("POST", "/events?publish=true", 201, teacher, event)
    assert created["status"] == "Active"
    assert request("POST", "/events?publish=true", 201, teacher, event)[1]["id"] == created["id"]
    request("POST", "/events?publish=true", 404, outsider, event)
    assert created["cancelDeadlineHours"] == 12
    path = f'/events/{created["id"]}'

    multi = {k: v for k, v in event.items() if k != "groupName"}
    both = [str(key), str(other_group_id)]
    multi["requestId"] = str(uuid4())
    _, extra = request("POST", "/events?publish=true", 201, teacher, {**multi, "attachedGroups": both})
    extra_path = f'/events/{extra["id"]}'
    request("GET", extra_path, 200, outsider)
    request("PATCH", extra_path, 204, teacher, {**multi, "title": "Новое название"})
    assert request("GET", extra_path, 200, teacher)[1]["groupIds"] == both
    request("PATCH", extra_path, 204, teacher, {**multi, "attachedGroups": [str(key)]})
    request("GET", extra_path, 404, outsider)
    request("PATCH", extra_path, 204, teacher, {**multi, "attachedGroups": both + both})
    assert request("GET", extra_path, 200, outsider)[1]["groupIds"] == both
    for invalid in ([], [str(uuid4())]):
        request("PATCH", extra_path, 400, teacher, {**multi, "attachedGroups": invalid})
    request("POST", f"{extra_path}/cancel", 204, teacher)

    request("GET", path, 404, outsider)
    request("POST", f"{path}/cancel", 404, outsider)
    settings = {key: value for key, value in event.items() if key != "slots"}
    request("PATCH", path, 204, teacher, {**settings, "description": "Возьмите зачётную книжку"})
    assert request("GET", path, 200, teacher)[1]["description"] == "Возьмите зачётную книжку"
    for student in (student_one, student_two):
        request("POST", "/events/join", 200, student, {"inviteCode": f'event_{created["id"]}'})
        request("POST", "/events/join", 200, student, {"inviteCode": f'event_{created["id"]}'})
    assert any(e["eventId"] == created["id"] for e in request("GET", "/events", 200, student_one)[1])

    slots = sorted(request("GET", f"{path}/slots", 200, teacher)[1], key=lambda item: item["startTime"])
    first, second, third = (f'/slots/{item["slotId"]}' for item in slots)
    assert [item["classroom"] for item in slots] == ["Ауд. 101", "Ауд. 202", ""]
    request("PATCH", f"{first}/classroom", 404, student_one, {"classroom": "Ауд. 505"})
    request("PATCH", f"{first}/classroom", 400, teacher, {"classroom": "X" * 81})
    request("PATCH", f"{first}/classroom", 200, teacher, {"classroom": "  Ауд. 505, лабораторный корпус  "})
    request("PATCH", f"{second}/classroom", 200, teacher, {"classroom": ""})
    student_slots = sorted(request("GET", f"{path}/slots", 200, student_one)[1], key=lambda item: item["startTime"])
    assert [item["classroom"] for item in student_slots] == ["Ауд. 505, лабораторный корпус", "", ""]
    request("POST", f"{first}/book", 404, outsider)
    request("DELETE", first, 404, student_one)
    request("POST", f"{path}/slots", 400, teacher, {"slots": [slot(5)]})
    request("GET", f"{path}/bookings", 404, student_one)

    def book(user):
        return user, request("POST", f"{first}/book", (201, 409), user)

    with ThreadPoolExecutor(max_workers=2) as pool:
        results = sorted(pool.map(book, (student_one, student_two)), key=lambda entry: entry[1][0])
    assert [entry[1][0] for entry in results] == [201, 409], results
    winner, (_, booked) = results[0]
    other = results[1][0]
    booking = f'/bookings/{booked["bookingId"]}'
    assert results[1][1][1]["detail"].startswith("SLOT_FULL:")
    request("DELETE", booking, 404, other)
    request("POST", f"{third}/book", 409, winner)
    request("POST", f"{second}/book", 201, other)
    request("POST", f"{booking}/reschedule", 409, winner, {"newSlotId": slots[1]["slotId"]})
    records = request("GET", f"{path}/bookings", 200, teacher)[1]
    assert len(records) == 2 and all(b["participantGroup"] == other_group for b in records)
    mine = request("GET", "/me/bookings", 200, winner)[1]
    assert len(mine) == 1 and mine[0]["status"] == "Active" and mine[0]["slotId"] == slots[0]["slotId"]
    request("POST", f"{booking}/reschedule", 200, winner, {"newSlotId": slots[2]["slotId"]})
    request("PATCH", f"{third}/classroom", 200, teacher, {"classroom": "Ауд. 888"})
    student_slots = request("GET", f"{path}/slots", 200, winner)[1]
    assert any(item["isMine"] and item["classroom"] == "Ауд. 888" for item in student_slots)
    request("DELETE", third, 204, teacher)
    request("POST", f"{path}/cancel", 204, teacher)
    assert all(b["status"] == "Cancelled" for b in request("GET", f"{path}/bookings", 200, teacher)[1])
    request("POST", f"{first}/book", 409, winner)
    print("API smoke passed")


if __name__ == "__main__":
    main()
