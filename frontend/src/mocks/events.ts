import type { Event } from "../types/event";

export const events: Event[] = [
  {
    id: 1,
    kind: "lab",
    title: "Защита ЛР №3. Базы данных",
    dateLabel: "12-13 ноября",
    group: "ФИИТ-201",
    teacher: "Иванов И. И.",
    organizer: "Петров П. С.",
    location: "Куйбышева/Тургенева",
    description:
      "Принесите зачётную книжку и ноутбук с запущенным проектом. Защита проходит по записи, опоздавшие сдают в конце окна.",
    cancelDeadlineHours: 12,
  },
  {
    id: 2,
    kind: "colloquium",
    title: "Алгоритмы и структуры данных",
    dateLabel: "16 ноября",
    group: "ФИИТ-201",
    teacher: "Петров П. П.",
    organizer: "Петров П. С.",
    location: "Аудитория 305",
    description: "Подготовьтесь к устным вопросам по пройденным темам.",
    cancelDeadlineHours: 24,
  },
  {
    id: 3,
    kind: "exam",
    title: "Математический анализ",
    dateLabel: "20 декабря",
    group: "ФИИТ-201",
    teacher: "Сидорова А. А.",
    organizer: "Петров П. С.",
    location: "Аудитория 532",
    description: "Принесите зачётную книжку.",
    cancelDeadlineHours: null,
  },
];
