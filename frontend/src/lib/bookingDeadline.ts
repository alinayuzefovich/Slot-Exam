const hourForms: Record<string, string> = {
  one: "час",
  few: "часа",
  many: "часов",
};
const hourPlural = new Intl.PluralRules("ru-RU");

export function formatBookingDeadline(hours: number | null) {
  if (hours === null)
    return "Запись можно отменить или перенести без ограничения по времени.";
  const unit = hourForms[hourPlural.select(hours)] ?? "часа";
  return `Запись можно отменить или перенести не позднее чем за ${hours} ${unit} до сдачи.`;
}
