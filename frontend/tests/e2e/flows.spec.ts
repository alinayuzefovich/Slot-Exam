import { test, expect } from "@playwright/test";
async function choose(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.getByRole("button", { name: /Лабораторная Защита/ }).click();
  await page.getByRole("button", { name: "Выбрать время" }).click();
  await page.getByRole("button", { name: /10:20–10:35/ }).click();
}
test("booking, reload, reschedule and cancellation", async ({ page }) => {
  await choose(page);
  await page.getByRole("button", { name: "Записаться", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Вы записаны", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "К моим записям" }).click();
  await page.reload();
  await expect(page.getByText("Активна", { exact: true })).toHaveCount(1);
  await page.getByRole("button", { name: "Перенести", exact: true }).click();
  await page.getByRole("button", { name: /10:40–10:55/ }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Перенести", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Вы записаны", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "К моим записям" }).click();
  await expect(page.getByText(/12 ноября, 10:40–10:55/)).toBeVisible();
  await page.getByRole("button", { name: "Отменить", exact: true }).click();
  await page
    .getByRole("button", { name: "Отменить запись", exact: true })
    .click();
  await expect(page.getByText("Отменена", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("Отменена", { exact: true })).toBeVisible();
});
test("dialog escape and browser back preserve capacity", async ({ page }) => {
  await choose(page);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /10:20–10:35 Свободно · 3 из 3/ }),
  ).toBeVisible();
  await page.goBack();
  await page.goBack();
  await expect(
    page.getByRole("heading", { name: "Мероприятия", exact: true }),
  ).toBeVisible();
});
test("last-place conflict remains recoverable", async ({ page }) => {
  await choose(page);
  await page.evaluate(() => {
    const key = "slot-exam.figma-demo.v1";
    const d = JSON.parse(localStorage.getItem(key)!);
    for (let n = 0; n < 3; n++)
      d.bookings.push({
        id: 90000 + n,
        slotId: 2,
        name: "Другой студент",
        mine: false,
        status: "active",
      });
    localStorage.setItem(key, JSON.stringify(d));
  });
  await page.getByRole("button", { name: "Записаться", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Этот слот уже занят" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Выбрать другое время", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: /10:20–10:35 Мест нет/ }),
  ).toBeDisabled();
});
test("teacher creates event, invalid schedule blocked, manages slots", async ({
  page,
}) => {
  await page.goto("/#page=role");
  await page.getByLabel(/Преподаватель/).check();
  await page.getByRole("button", { name: "Продолжить", exact: true }).click();
  await page.getByLabel("Фамилия", { exact: true }).fill("Смирнова");
  await page.getByLabel("Имя", { exact: true }).fill("Анна Павловна");
  await page.getByLabel("Учебное заведение", { exact: true }).fill("УрФУ");
  await expect(page.getByLabel("Группа", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Продолжить", exact: true }).click();
  await page.getByRole("button", { name: "Создать мероприятие" }).click();
  await page.getByLabel("Название", { exact: true }).fill("Защита проекта");
  await page.getByLabel("Группы").fill("202");
  await page.getByRole("button", { name: "ФТ-202", exact: true }).click();
  await expect(page.getByRole("button", { name: "Убрать группу ФТ-201" })).toBeVisible();
  await page.getByLabel("Аудитория или место").fill("Ауд. 314");
  await page.getByRole("button", { name: "Далее", exact: true }).click();
  await page.getByLabel("Конец", { exact: true }).fill("10:05");
  await expect(
    page.getByRole("button", { name: "Далее", exact: true }),
  ).toBeDisabled();
  await page.getByLabel("Конец", { exact: true }).fill("13:00");
  await page.getByRole("button", { name: "Далее", exact: true }).click();
  const classrooms = page.getByLabel(/Аудитория слота/);
  await classrooms.nth(0).fill("Ауд. 101");
  await classrooms.nth(1).fill("Ауд. 202");
  await page.reload();
  await expect(classrooms.nth(1)).toHaveValue("Ауд. 202");
  await page.getByRole("button", { name: "Опубликовать" }).click();
  await expect(
    page.getByRole("heading", { name: "Мероприятие опубликовано" }),
  ).toBeVisible();
  const invitation = await page.getByLabel("Ссылка для студентов").inputValue();
  await page.getByRole("button", { name: "Открыть мероприятие" }).click();
  const settings = page.getByRole("tab", { name: "Настройки" });
  await settings.click();
  await expect(page.getByRole("button", { name: "Убрать группу ФТ-202" })).toBeVisible();
  await page.getByLabel("Название", { exact: true }).fill("Защита проекта 2");
  await page.getByRole("button", { name: "Сохранить настройки" }).click();
  await page.reload();
  await settings.click();
  await expect(page.getByRole("button", { name: "Убрать группу ФТ-202" })).toBeVisible();
  await page.getByRole("button", { name: "Убрать группу ФТ-201" }).click();
  await page.getByRole("button", { name: "ФТ-203", exact: true }).click();
  await page.getByRole("button", { name: "Сохранить настройки" }).click();
  await page.reload();
  await settings.click();
  await expect(page.getByRole("button", { name: "Убрать группу ФТ-201" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Убрать группу ФТ-203" })).toBeVisible();
  await page.getByRole("tab", { name: "Слоты", exact: true }).click();
  await expect(page.getByRole("button", { name: /Убрать слот/ })).toHaveCount(
    9,
  );
  await expect(page.getByText("Ауд. 202", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Изменить аудиторию слота 10:20/ }).click();
  await page.getByLabel("Аудитория слота", { exact: true }).fill("Ауд. 305");
  await page.getByRole("button", { name: "Сохранить аудиторию" }).click();
  await expect(page.getByText("Ауд. 305", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: /Убрать слот/ })
    .first()
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Убрать слот", exact: true })
    .click();
  await expect(page.getByRole("button", { name: /Убрать слот/ })).toHaveCount(
    8,
  );

  await page.goto(invitation);
  await page.getByRole("button", { name: "Выбрать время" }).click();
  const movedRoom = page.getByRole("button", { name: /10:20–10:35.*Ауд. 305/ });
  await movedRoom.click();
  await expect(page.getByRole("dialog").getByText("Ауд. 305")).toBeVisible();
  await page.getByRole("button", { name: "Записаться", exact: true }).click();
  await expect(page.getByText("Ауд. 305", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "К моим записям" }).click();
  await expect(page.getByText("Ауд. 305", { exact: true })).toBeVisible();
});
test("320px layouts and all local images load", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  for (const route of ["events", "bookings", "welcome", "profile"]) {
    await page.goto(`/#page=${route}`);
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    expect(
      await page
        .locator("img")
        .evaluateAll((imgs) =>
          imgs.every(
            (i) =>
              (i as HTMLImageElement).complete &&
              (i as HTMLImageElement).naturalWidth > 0,
          ),
        ),
    ).toBeTruthy();
  }
});

test("onboarding validates fields, notifications and profile survive reload", async ({
  page,
}) => {
  await page.goto("/#page=role");
  await page.getByRole("button", { name: "Продолжить", exact: true }).click();
  await page.getByRole("button", { name: "Продолжить", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("Проверьте отмеченные поля");
  await expect(
    page.getByText("Укажите фамилию", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Фамилия", { exact: true }).fill("Иванова");
  await page.getByLabel("Имя", { exact: true }).fill("Мария");
  await page.getByLabel("Учебное заведение", { exact: true }).fill("УрФУ");
  const group = page.getByRole("combobox", { name: "Группа", exact: true });
  await expect(group).toHaveValue("");
  await group.fill("фиит");
  await expect(page.getByText("Группа не найдена")).toBeVisible();
  await group.fill("фт-20");
  await expect(page.getByRole("option")).toHaveCount(3);
  await group.fill("202");
  await page.getByRole("option", { name: "ФТ-202" }).click();
  await expect(group).toHaveValue("ФТ-202");
  await page.getByRole("switch").click();
  await expect(page.getByText(/Без уведомлений вы не получите/)).toBeVisible();
  await page.getByRole("button", { name: "Продолжить", exact: true }).click();
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Профиль", exact: true })
    .click();
  await expect(page.getByLabel("Фамилия", { exact: true })).toHaveValue(
    "Иванова",
  );
  await expect(page.getByRole("switch")).toHaveAttribute(
    "aria-checked",
    "false",
  );
  await expect(group).toHaveValue("ФТ-202");
  await page.getByLabel("Имя", { exact: true }).fill("Мария Анна");
  await page.getByRole("button", { name: "Сохранить изменения" }).click();
  await expect(page.getByRole("status")).toHaveText("Изменения сохранены");
  await page.reload();
  await expect(page.getByLabel("Имя", { exact: true })).toHaveValue(
    "Мария Анна",
  );
});

async function ownerFixture(page: import("@playwright/test").Page) {
  await page.goto("/");
  await page.evaluate(() => {
    const key = "slot-exam.figma-demo.v1";
    const d = JSON.parse(localStorage.getItem(key)!);
    d.profile = {
      ...d.profile,
      fullName: "Смирнова Анна",
      lastName: "Смирнова",
      firstName: "Анна",
      institution: "УрФУ",
      role: "teacher",
      verified: true,
    };
    d.owned = [1];
    d.bookings.push({
      id: 90001,
      slotId: 2,
      name: "Мария Иванова",
      mine: true,
      status: "active",
    });
    localStorage.setItem(key, JSON.stringify(d));
  });
  await page.reload();
}

test("creator restores draft after reload and after leaving the wizard", async ({
  page,
}) => {
  await ownerFixture(page);
  await page.goto("/#page=create");
  await page.getByLabel("Название", { exact: true }).fill("Черновик экзамена");
  await page.getByLabel("Аудитория или место").fill("314");
  await page.getByRole("button", { name: "Далее", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(
        () => JSON.parse(localStorage.getItem("slot-exam.creator-draft")!).step,
      ),
    )
    .toBe(2);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Расписание", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Назад", exact: false }).click();
  await expect(page.getByLabel("Название", { exact: true })).toHaveValue(
    "Черновик экзамена",
  );
});

test("removing an occupied slot preserves cancelled booking history", async ({
  page,
}) => {
  await ownerFixture(page);
  await page.goto("/#page=manage&event=1");
  await page.getByRole("tab", { name: "Слоты", exact: true }).click();
  await page
    .getByRole("button", { name: "Убрать слот 10:20–10:35", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Убрать слот", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Убрать слот 10:20–10:35", exact: true }),
  ).toHaveCount(0);
  await page.goto("/#page=bookings");
  await expect(page.getByText("Отменена", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Организатор убрал слот", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByText(/12 ноября, 10:20–10:35/)).toBeVisible();
});

test("settings, helpers and event cancellation are connected", async ({
  page,
}) => {
  await ownerFixture(page);
  await page.goto("/#page=manage&event=1");
  await page.getByRole("tab", { name: "Помощники", exact: true }).click();
  await page.getByLabel("Фамилия и имя помощника").fill("Иванов Иван");
  await page.getByRole("button", { name: "Добавить помощника" }).click();
  await expect(page.getByText("Иванов Иван", { exact: true })).toBeVisible();
  await page.getByRole("tab", { name: "Настройки", exact: true }).click();
  await page.getByLabel("Название", { exact: true }).fill("Защита проекта");
  await page.getByRole("button", { name: "Сохранить настройки" }).click();
  await expect(
    page.getByRole("heading", { name: "Защита проекта", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Отменить мероприятие", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Отменить мероприятие", exact: true })
    .click();
  await page.goto("/#page=bookings");
  await expect(
    page.getByText("Мероприятие отменено организатором"),
  ).toBeVisible();
  await page.goto("/#page=events");
  await expect(
    page.getByRole("button", { name: /Лабораторная Защита проекта/ }),
  ).toHaveCount(0);
});

test("invalid authentication is recoverable through demo entry", async ({
  page,
}) => {
  await page.goto("/#page=auth-error");
  await expect(
    page.getByRole("heading", { name: "Не удалось войти" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Повторить", exact: true }).click();
  await expect(
    page.getByRole("status", { name: "Входим через Telegram" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Не удалось войти" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Открыть демоверсию" }).click();
  await expect(
    page.getByRole("heading", { name: "Мероприятия", exact: true }),
  ).toBeVisible();
});

test("past bookings stay in history and past/current slots cannot be selected", async ({
  page,
}) => {
  await ownerFixture(page);
  await page.evaluate(() => {
    const key = "slot-exam.figma-demo.v1";
    const d = JSON.parse(localStorage.getItem(key)!);
    const slot = d.slots.find((s: { id: number }) => s.id === 5);
    slot.startAt = "2026-10-15T04:40:00Z";
    slot.endAt = "2026-10-15T04:55:00Z";
    d.bookings.push({
      id: 90002,
      slotId: 5,
      name: "Мария Иванова",
      mine: true,
      status: "active",
    });
    localStorage.setItem(key, JSON.stringify(d));
  });
  await page.reload();
  await page.goto("/#page=bookings");
  await expect(page.locator(".history-card")).toContainText(
    "Алгоритмы и структуры данных",
  );
  await expect(page.locator(".history-card")).toContainText("Прошла");
  await page.goto("/#page=slots&event=2");
  await expect(
    page.getByRole("button", { name: /09:40–09:55 Время прошло/ }),
  ).toBeDisabled();
  await page.goto("/#page=slots&event=1&booking=90001");
  await expect(
    page.getByRole("button", { name: /10:20–10:35 Ваш текущий слот/ }),
  ).toBeDisabled();
});

test("organizer filters records by day and occupied slots", async ({
  page,
}) => {
  await ownerFixture(page);
  await page.goto("/#page=manage&event=1");
  await expect(page.locator(".record-group")).toHaveCount(7);
  await expect(page.locator(".record-person").first()).toContainText("Иванов А. · ФТ-201");
  await page.getByRole("tab", { name: "Слоты" }).click();
  await expect(page.locator(".manage-slot").first()).toContainText("Иванов А. · ФТ-201");
  await page.getByRole("tab", { name: "Записи" }).click();
  await page.getByText("Фильтры записей", { exact: true }).click();
  await page.getByLabel("День записей").selectOption({ label: "13 ноября" });
  await expect(page.locator(".record-group")).toHaveCount(2);
  await expect(page.locator(".record-group").first()).toContainText(
    "13 ноября",
  );
  await page.getByLabel("Только занятые").check();
  await expect(page.locator(".record-group")).toHaveCount(0);
  await expect(
    page.getByText("Нет записей по выбранным фильтрам."),
  ).toBeVisible();
});

test("schedule previews and totals update for each day", async ({ page }) => {
  await ownerFixture(page);
  await page.goto("/#page=create");
  await page.getByLabel("Название", { exact: true }).fill("Два дня");
  await page.getByLabel("Аудитория или место").fill("314");
  await page.getByRole("button", { name: "Далее", exact: true }).click();
  await expect(page.locator(".schedule-preview")).toContainText("9 слотов");
  await page
    .getByRole("button", { name: "Добавить день", exact: true })
    .click();
  await expect(page.locator(".schedule-preview")).toHaveCount(2);
  await expect(page.locator(".schedule-total")).toContainText(
    "Всего слотов: 18, мест: 54",
  );
  await page
    .getByRole("button", { name: "Увеличить число мест, день 1", exact: true })
    .click();
  await expect(page.locator(".schedule-total")).toContainText(
    "Всего слотов: 18, мест: 63",
  );
});

test("student manages a booking directly from the event", async ({ page }) => {
  await choose(page);
  await page.getByRole("button", { name: "Записаться", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Вы записаны" })).toBeVisible();
  const openEvent = async () => {
    await page.goto("/#page=events");
    await page.getByRole("button", { name: /Лабораторная Защита/ }).click();
  };
  await openEvent();
  const booking = page.getByRole("region", { name: "Моя запись" });
  await expect(booking).toContainText("10:20–10:35");
  await booking.getByText("Перенести").click();
  await page.getByRole("button", { name: /10:40–10:55/ }).click();
  await page.getByRole("dialog").getByText("Перенести", { exact: true }).click();
  await expect(page.getByRole("heading", { name: "Вы записаны" })).toBeVisible();
  await openEvent();
  await expect(booking).toContainText("10:40–10:55");
  await booking.getByText("Отменить").click();
  await page.getByText("Не отменять").click();
  await booking.getByText("Отменить").click();
  await page.getByRole("button", { name: "Отменить запись", exact: true }).click();
  await expect(page.getByText("Запись отменена, место освобождено")).toBeVisible();
  await openEvent();
  await expect(page.getByRole("button", { name: "Выбрать время" })).toBeVisible();
});
