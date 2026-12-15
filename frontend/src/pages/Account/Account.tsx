import type { endpoints } from "../../api/client";
import { ThemedIcon } from "../../components/ThemedIcon/ThemedIcon";
import { useEffect, useState } from "react";
import type { Profile } from "../../state/store";
import calendar from "../../assets/icons/welcome-calendar.svg";
import lock from "../../assets/icons/lock.svg";
import plane from "../../assets/icons/telegram.svg";
import { DesignIcon } from "../../components/DesignIcon/DesignIcon";
import { Modal } from "../../components/Modal/Modal";

export function Welcome({ onContinue }: { onContinue: () => void }) {
  return (
    <div className="welcome">
      <div className="welcome-body">
        <div className="brand">
          <ThemedIcon src={calendar} alt="" />
        </div>
        <div>
          <h1>SlotExam</h1>
          <p>
            Запись на сдачу без путаницы. Создавайте мероприятия и выбирайте
            удобное время.
          </p>
        </div>
        <div className="surface row">
          <ThemedIcon src={lock} alt="" />
          <p>
            В Telegram вход выполняется без пароля. Здесь можно попробовать все
            сценарии на учебных данных.
          </p>
        </div>
      </div>
      <div className="welcome-footer">
        <button className="primary-button telegram" onClick={onContinue}>
          <ThemedIcon src={plane} alt="" />
          Попробовать демоверсию
        </button>
        <p className="muted">Данные сохраняются только в этом браузере</p>
      </div>
    </div>
  );
}

export function AuthStatus({
  failed,
  onRetry,
  onDemo,
  message,
}: {
  failed?: boolean;
  onRetry: () => void;
  onDemo?: () => void;
  message?: string;
}) {
  return (
    <section className={`auth-page ${failed ? "auth-failed" : ""}`}>
      <div className="auth-content">
        <div className={failed ? "status-symbol danger-symbol" : "brand"}>
          <DesignIcon name={failed ? "cross" : "brand"} />
        </div>
        <div>
          <h1>{failed ? "Не удалось войти" : "SlotExam"}</h1>
          <p className="muted">
            {failed
              ? message || "Откройте приложение из Telegram: бот SlotExam, кнопка «Открыть». В обычном браузере вход не работает."
              : "Входим через Telegram"}
          </p>
        </div>
        {!failed && (
          <div
            className="spinner"
            role="status"
            aria-label="Входим через Telegram"
          />
        )}
      </div>
      {failed && (
        <footer className="auth-footer">
          <button className="primary-button" onClick={onRetry}>
            Повторить
          </button>
          {onDemo && (
            <button className="link-button demo-entry" onClick={onDemo}>
              Открыть демоверсию
            </button>
          )}
        </footer>
      )}
    </section>
  );
}
export function RoleSelect({
  value,
  onContinue,
  onBack,
}: {
  value: Profile["role"];
  onContinue: (role: Profile["role"]) => void;
  onBack: () => void;
}) {
  const [role, setRole] = useState(value);
  return (
    <section className="role-page">
      <div className="role-content">
        <h1>Расскажите о себе</h1>
        <fieldset className="role-options">
          <legend>Кто вы?</legend>
          {(["student", "teacher"] as const).map((r) => (
            <label
              className={`role-option ${role === r ? "selected" : ""}`}
              key={r}
            >
              <input
                type="radio"
                name="role"
                checked={role === r}
                onChange={() => setRole(r)}
              />
              <span>
                <strong>
                  {r === "student" ? "Студент" : "Преподаватель / Староста"}
                </strong>
                <small>
                  {r === "student"
                    ? "Записываюсь на сдачу по ссылке"
                    : "Создаю мероприятия и принимаю сдачу"}
                </small>
              </span>
            </label>
          ))}
        </fieldset>
      </div>
      <footer className="screen-footer">
        <button className="primary-button" onClick={() => onContinue(role)}>
          Продолжить
        </button>
      </footer>
      <button className="sr-only" onClick={onBack}>
        Назад к профилю
      </button>
    </section>
  );
}
type Props = {
  profile: Profile;
  onSave: (p: Profile) => void | Promise<void>;
  catalog?: Pick<ReturnType<typeof endpoints>, "universities" | "groups">;
  busy?: boolean;
  onBack: () => void;
  onRole?: () => void;
  onOrganizer?: () => void;
  onJoin?: () => void;
  onWelcome?: () => void;
  onboarding?: boolean;
  telegramId?: number;
};
export function Account({
  profile,
  onSave,
  onBack,
  onRole,
  onOrganizer,
  onJoin,
  onWelcome,
  onboarding,
  telegramId,
  catalog,
  busy,
}: Props) {
  const names = profile.fullName.trim().split(/\s+/);
  const [p, setP] = useState({
    ...profile,
    lastName: profile.lastName ?? names[0] ?? "",
    firstName: profile.firstName ?? names.slice(1).join(" "),
    institution: profile.institution ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const teacher = p.role === "teacher";
  const [submitError, setSubmitError] = useState("");
  const [universities, setUniversities] = useState<{ id: string; name: string }[]>([]);
  const [groups, setGroups] = useState<{ groupName: string }[]>([]);
  const universityId = universities.find((entry) => entry.name === p.institution)?.id;
  useEffect(() => {
    if (!catalog) return;
    const controller = new AbortController();
    void catalog.universities(controller.signal).then(setUniversities).catch(() => {});
    return () => controller.abort();
  }, [catalog]);
  useEffect(() => {
    if (!catalog || !universityId) return;
    const controller = new AbortController();
    void catalog.groups(universityId, controller.signal).then(setGroups).catch(() => {});
    return () => controller.abort();
  }, [catalog, universityId]);
  const update = (key: keyof typeof p, value: string) => {
    setP({ ...p, [key]: value });
    if (key === "institution") setGroups([]);
    setErrors({ ...errors, [key]: "" });
    setSaved(false);
  };
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setSubmitError("");
    const next: Record<string, string> = {};
    if (!p.lastName.trim()) next.lastName = "Укажите фамилию";
    if (!p.firstName.trim()) next.firstName = "Укажите имя";
    if (!p.institution.trim()) next.institution = "Укажите учебное заведение";
    if (!teacher && !p.group.trim()) next.group = "Укажите группу";
    setErrors(next);
    if (Object.keys(next).length) {
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLInputElement>('[aria-invalid="true"]')
          ?.focus(),
      );
      return;
    }
    try {
      await onSave({
      ...p,
      lastName: p.lastName.trim(),
      firstName: p.firstName.trim(),
      fullName: `${p.lastName.trim()} ${p.firstName.trim()}`,
      institution: p.institution.trim(),
      group: p.group.trim(),
      verified: teacher,
      });
      setSaved(true);
    } catch (e) {
      setSubmitError((e as Error).message);
    }
  }
  const form = (
    <form
      id="profile-form"
      className="profile-form"
      onSubmit={submit}
      noValidate
    >
      <div className="profile-fields">
        <div className="name-grid">
          {(["lastName", "firstName"] as const).map((key, i) => (
            <label key={key}>
              {i === 0 ? "Фамилия" : "Имя"}
              <input
                aria-label={i === 0 ? "Фамилия" : "Имя"}
                autoComplete={i === 0 ? "family-name" : "given-name"}
                maxLength={catalog ? 50 : 60}
                value={p[key]}
                placeholder={i === 0 ? "Иванова" : "Мария"}
                aria-invalid={!!errors[key]}
                aria-describedby={errors[key] ? `${key}-error` : undefined}
                onChange={(e) => update(key, e.target.value)}
              />
              {errors[key] && (
                <small className="field-error" id={`${key}-error`}>
                  {errors[key]}
                </small>
              )}
            </label>
          ))}
        </div>
        <label className="institution-field">
          Учебное заведение
          <input
            aria-label="Учебное заведение"
            list="institutions"
            autoComplete="organization"
            maxLength={160}
            value={p.institution}
            placeholder="Начните вводить название"
            aria-invalid={!!errors.institution}
            aria-describedby="institution-hint"
            onChange={(e) => update("institution", e.target.value)}
          />
          <small
            id="institution-hint"
            className={errors.institution ? "field-error" : "muted"}
          >
            {errors.institution || (catalog ? "Выберите учебное заведение из списка" : "Выберите из списка или впишите своё")}
          </small>
        </label>
        <datalist id="institutions">
          {(catalog ? universities.map((item) => item.name) : [
            "Уральский федеральный университет", "УрФУ", "Уральский государственный педагогический университет",
          ]).map((name) => <option key={name} value={name} />)}
        </datalist>
        {!teacher && (
          <label>
            Группа
            <input
              aria-label="Группа"
              list={catalog ? "profile-groups" : undefined}
              value={p.group}
              maxLength={80}
              placeholder="ФИИТ-201"
              aria-invalid={!!errors.group}
              aria-describedby="group-hint"
              onChange={(e) => update("group", e.target.value)}
            />
            {catalog && <datalist id="profile-groups">
              {groups.map(({ groupName }) => <option key={groupName} value={groupName} />)}
            </datalist>}
            <small
              id="group-hint"
              className={errors.group ? "field-error" : "muted"}
            >
              {errors.group || "Так, как вас записывают в списках"}
            </small>
          </label>
        )}
        <div className="profile-notifications">
          <div className="notification-option">
            <div>
              <strong>Уведомления в Telegram</strong>
              {!catalog && <p>
                {teacher
                  ? "Подтверждение создания мероприятия, напоминание за 24 часа и за 1 час, сообщение, если слоты закончились"
                  : "Подтверждение записи, напоминание за 24 часа и за 1 час, сообщение, если время изменили"}
              </p>}
            </div>
            <button
              className="switch"
              type="button"
              role="switch"
              aria-label="Уведомления в Telegram"
              aria-checked={p.notifications}
              onClick={() => {
                setP({ ...p, notifications: !p.notifications });
                setSaved(false);
              }}
            >
              <span />
            </button>
          </div>
          <p
            className={
              p.notifications ? "info-panel icon-panel" : "warning icon-panel"
            }
          >
            <DesignIcon name="info" />
            <span>
              {catalog ? "Приложение сохранит ваш выбор. Рассылка через бота пока недоступна." : p.notifications
                ? "Telegram попросит разрешение, чтобы бот мог вам писать. Это нужно один раз."
                : "Без уведомлений вы не получите напоминание о сдаче и не узнаете, что организатор поменял время. Включить можно в профиле."}
            </span>
          </p>
        </div>
        {Object.values(errors).some(Boolean) && (
          <p className="sr-only" role="alert">
            Проверьте отмеченные поля
          </p>
        )}
      </div>
      {submitError && <p role="alert" className="error">{submitError}</p>}
      <div className="profile-actions">
        <button className="primary-button" disabled={busy}>
          {onboarding ? "Продолжить" : "Сохранить изменения"}
        </button>
        {onboarding && (
          <p className="muted privacy-note">
            Изменить данные можно в профиле.
          </p>
        )}
      </div>
    </form>
  );
  if (onboarding)
    return (
      <Modal
        sheet
        className={`profile-sheet ${teacher ? "teacher-profile-sheet" : ""}`}
        title="Давайте познакомимся"
        onClose={onBack}
      >
        <p className="muted profile-intro">
          {teacher
            ? "Эти данные увидят студенты, когда вы создадите мероприятие."
            : "Эти данные увидит организатор в списке записавшихся."}
        </p>
        {form}
      </Modal>
    );
  return (
    <section className="profile-page">
      <h1>Профиль</h1>
      <div className="profile-identity">
        <div className="avatar">
          {(p.firstName || "В").slice(0, 1).toUpperCase()}
        </div>
        <strong>{profile.fullName || "Ваш профиль"}</strong>
        <p className="muted">
          {telegramId
            ? `Вход через Telegram · ID ${telegramId}`
            : catalog ? "Вход через Telegram" : "Демоверсия · локальный профиль"}
        </p>
      </div>
      <div className="surface profile-surface">{form}</div>
      {saved && (
        <p className="success-panel profile-toast icon-panel" role="status">
          <DesignIcon name="check" />
          <span>Изменения сохранены</span>
        </p>
      )}
      <details className="profile-demo-menu">
        <summary>{catalog ? "Действия профиля" : "Демоверсия · настройки роли"}</summary>
        {onRole && (
          <button className="secondary-button" onClick={onRole}>
            Изменить роль
          </button>
        )}
        {onOrganizer && (
          <button className="secondary-button" onClick={onOrganizer}>
            Мои мероприятия
          </button>
        )}
        <button className="link-button" onClick={onBack}>
          К мероприятиям
        </button>
        {onJoin && (
          <button className="secondary-button" onClick={onJoin}>
            Ввести код приглашения
          </button>
        )}
        {onWelcome && (
          <button className="secondary-button" onClick={onWelcome}>
            Вход в демоверсию
          </button>
        )}
        {!catalog && <small className="muted">
          Настройка уведомлений сохраняется в этом браузере. Отправка сообщений
          требует подключения бота.
        </small>}
      </details>
    </section>
  );
}
