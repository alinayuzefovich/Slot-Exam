import { chromium } from "@playwright/test";
import { seed, generateSlots } from "../src/state/store.ts";
import fs from "node:fs";
import path from "node:path";
const base = process.env.SLOTEXAM_REVIEW_URL || "http://127.0.0.1:4179";
const output = path.resolve("../docs/screenshots/figma-2026-12-07");
fs.mkdirSync(output, { recursive: true });
const references = JSON.parse(
  fs.readFileSync("../docs/design-reference/screens.json", "utf8"),
);
const browser = await chromium.launch({ headless: true });
const results = [];
function fixture(kind) {
  const d = seed();
  d.profile = {
    ...d.profile,
    fullName: "Иванова Мария",
    firstName: "Мария",
    lastName: "Иванова",
    institution: "УрФУ",
  };
  if (kind === "empty") {
    d.events = [];
    d.slots = [];
    d.bookings = [];
  }
  if (kind === "teacher") {
    d.profile = {
      ...d.profile,
      fullName: "Смирнова Анна Павловна",
      firstName: "Анна Павловна",
      lastName: "Смирнова",
      role: "teacher",
      verified: true,
    };
    d.owned = [1, 2];
    d.slots = [
      ...generateSlots(
        [
          {
            date: "2026-11-12",
            start: "10:00",
            end: "12:00",
            duration: 15,
            gap: 5,
            capacity: 3,
          },
          {
            date: "2026-11-13",
            start: "14:00",
            end: "15:00",
            duration: 15,
            gap: 5,
            capacity: 3,
          },
        ],
        1,
      ),
      ...d.slots
        .filter((s) => s.eventId !== 1)
        .map((s) => ({ ...s, id: s.id + 100 })),
    ];
    d.bookings = [];
    let counter = 1;
    const names = [
      "Иванов А.",
      "Петрова М.",
      "Сидоров К.",
      "Кузнецова Е.",
      "Смирнов Д.",
      "Орлова Н.",
      "Фёдоров И.",
      "Волкова А.",
      "Морозов П.",
      "Новикова С.",
      "Егоров В.",
      "Попова Л.",
      "Соколов Т.",
      "Лебедева О.",
    ];
    for (const [i, s] of d.slots.filter((s) => s.eventId === 1).entries())
      for (let n = 0; n < [3, 3, 2, 2, 1, 1, 1, 1, 0][i]; n++)
        d.bookings.push({
          id: counter++,
          slotId: s.id,
          name: names.shift(),
          mine: false,
          status: "active",
        });
  }
  if (kind === "booked") {
    d.bookings.push({
      id: 99001,
      slotId: 2,
      name: d.profile.fullName,
      mine: true,
      status: "active",
    });
    d.events.push({
      ...d.events[0],
      id: 4,
      title: "Дискретная математика",
      kind: "test",
    });
    d.slots.push({
      id: 90,
      eventId: 4,
      startAt: "2026-10-15T07:00:00Z",
      endAt: "2026-10-15T07:15:00Z",
      capacity: 1,
      booked: 1,
    });
    d.bookings.push({
      id: 99002,
      slotId: 90,
      name: d.profile.fullName,
      mine: true,
      status: "active",
    });
  }
  return d;
}
for (const ref of references) {
  const name = ref.name;
  let kind = name.startsWith("Teacher/")
    ? "teacher"
    : name.includes("MyBookings/List") ||
        name.includes("MyBookings/Cancel") ||
        name.includes("After-Cancel") ||
        name.includes("Booking/Success")
      ? "booked"
      : name.endsWith("/Empty")
        ? "empty"
        : "";
  if (name.includes("Profile-Saved")) kind = "empty";
  const data = fixture(kind);
  if (name === "Teacher/Events/Empty") data.owned = [];
  if (name.startsWith("Onboarding/") && !name.includes("Profile-Saved")) {
    data.profile = {
      ...data.profile,
      fullName: "",
      firstName: "",
      lastName: "",
      institution: "",
    };
  }
  const teacherForm = name.includes("Teacher-Form");
  if (teacherForm) data.profile.role = "teacher";
  if (name.includes("Profile-Form-Error")) data.profile.group = "";
  let route = "events";
  if (name === "Student/Profile") route = "profile";
  if (name.startsWith("Auth/"))
    route = name.includes("Loading") ? "auth" : "auth-error";
  if (name.includes("Role-Select")) route = "role";
  if (name.includes("Profile-Form") || teacherForm)
    route = "onboarding&role=" + (teacherForm ? "teacher" : "student");
  if (name.includes("Booking/Slots")) route = "slots&event=1";
  if (name.includes("Booking/Confirm")) route = "confirm&event=1&slot=2";
  if (name.includes("Booking/Success")) route = "success&event=1&slot=2";
  if (name.includes("Error-SlotFull")) route = "conflict&event=1&slot=1";
  if (name.includes("Events/Details")) route = "details&event=1";
  if (name.includes("MyBookings")) route = "bookings";
  if (name.startsWith("Teacher/Events")) route = "organizer";
  if (name.startsWith("Teacher/CreateEvent")) route = "create";
  if (name.endsWith("/Published")) route = "published&event=1";
  if (name.startsWith("Teacher/Event/")) route = "manage&event=1";
  const context = await browser.newContext({
    viewport: { width: 390, height: ref.height },
    deviceScaleFactor: 1,
    timezoneId: "Asia/Yekaterinburg",
    locale: "ru-RU",
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(
    ({ data, name }) => {
      localStorage.setItem("slot-exam.figma-demo.v1", JSON.stringify(data));
      if (name.includes("Step2"))
        localStorage.setItem(
          "slot-exam.creator-draft",
          JSON.stringify({
            step: 2,
            form: {
              title: "Защита ЛР №3. Базы данных",
              kind: "lab",
              group: "ФИИТ-201",
              location: "Аудитория 532",
              description: "",
              cancelDeadlineHours: 12,
            },
            days: [
              {
                date: "2026-11-12",
                start: "10:00",
                end: name.includes("Error") ? "10:05" : "13:00",
                duration: 15,
                gap: 5,
                capacity: 3,
              },
            ],
          }),
        );
    },
    { data, name },
  );
  await page.goto(`${base}/#page=${route}`);
  await page.evaluate(() => document.fonts.ready);
  if (name.includes("Profile-Form-Error"))
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
  if (name.includes("NotificationsOff")) await page.getByRole("switch").click();
  if (name.includes("Profile-Saved")) {
    await page.goto(`${base}/#page=onboarding&role=student`);
    await page.getByRole("button", { name: "Продолжить", exact: true }).click();
  }
  if (name.includes("MyBookings/Cancel"))
    await page.getByRole("button", { name: "Отменить", exact: true }).click();
  if (name.includes("After-Cancel")) {
    await page.getByRole("button", { name: "Отменить", exact: true }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Отменить запись", exact: true })
      .click();
  }
  if (name.includes("Teacher/Event/Slots"))
    await page.getByRole("tab", { name: "Слоты", exact: true }).click();
  if (name.includes("Records-Remove"))
    await page
      .getByRole("button", { name: "Снять", exact: true })
      .first()
      .click();
  if (name.includes("Slots-Delete"))
    await page
      .getByRole("button", { name: /Убрать слот/ })
      .first()
      .click();
  await page
    .locator("img")
    .evaluateAll((imgs) =>
      Promise.all(imgs.map((i) => i.decode().catch(() => {}))),
    );
  const geometry = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth > innerWidth,
    images: [...document.images]
      .filter((i) => i.getBoundingClientRect().width > 0)
      .map((i) => ({
        file: i.getAttribute("src"),
        loaded: i.complete && i.naturalWidth > 0,
        width: i.getBoundingClientRect().width,
        height: i.getBoundingClientRect().height,
        naturalWidth: i.naturalWidth,
        naturalHeight: i.naturalHeight,
      })),
  }));
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement)
      document.activeElement.blur();
  });
  const widths = [];
  for (const width of [320, 430]) {
    await page.setViewportSize({ width, height: ref.height });
    widths.push({
      width,
      overflow: await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
    });
  }
  await page.setViewportSize({ width: 390, height: ref.height });
  const file = ref.file.replace(".svg", ".png");
  await page.screenshot({ path: path.join(output, file) });
  results.push({ ...ref, screenshot: file, errors, widths, ...geometry });
  console.log(
    name,
    errors.length || geometry.overflow || geometry.images.some((i) => !i.loaded)
      ? "FAIL"
      : "OK",
  );
  await context.close();
}
await browser.close();
fs.writeFileSync(
  path.join(output, "verification.json"),
  JSON.stringify(results, null, 2),
);
fs.writeFileSync(
  path.join(output, "index.html"),
  `<!doctype html><html lang="ru"><meta charset="utf-8"><title>SlotExam · сверка всех экранов</title><style>body{background:#e2e3e8;color:#172230;margin:0;padding:28px;font:16px system-ui}article{background:white;padding:20px;margin:0 0 24px;border-radius:16px}h1{font-size:28px}h2{font-size:18px}section{display:flex;gap:24px;align-items:start}figure{margin:0;width:390px}img{width:390px;display:block;border:1px solid #ddd}figcaption{padding:8px 0;color:#566}p{max-width:900px;line-height:1.5}</style><h1>SlotExam — все экраны из Figma</h1><p>Слева — локальный векторный разбор .fig, справа — работающий интерфейс. Данные, даты и длинный текст динамические. На Linux используется Roboto; Figma содержит SF Pro. Дублирующий экран ошибок объединён с общим состоянием формы.</p>${results.map((r) => `<article><h2>${r.name} · ${r.id}</h2><section><figure><figcaption>Макет</figcaption><img src="../../design-reference/${r.file}"></figure><figure><figcaption>Реализация</figcaption><img src="${r.screenshot}"></figure></section></article>`).join("")}</html>`,
);
if (
  results.some(
    (r) =>
      r.errors.length ||
      r.overflow ||
      r.widths.some((w) => w.overflow) ||
      r.images.some((i) => !i.loaded),
  )
)
  process.exitCode = 1;
