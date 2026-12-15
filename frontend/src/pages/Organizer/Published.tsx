import { useState } from "react";
import type { Event } from "../../types/event";
import type { Slot } from "../../types/slot";
import { DesignIcon } from "../../components/DesignIcon/DesignIcon";
import { eventLink } from "../../lib/eventLink";
export function Published({
  event,
  slots,
  onOpen,
  onBack,
}: {
  event: Event;
  slots: Slot[];
  onOpen: () => void;
  onBack: () => void;
}) {
  const [message, setMessage] = useState("");
  const link = eventLink(event.id);
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setMessage("Ссылка скопирована");
    } catch {
      setMessage("Выделите ссылку в поле и скопируйте вручную");
    }
  }
  async function share() {
    try {
      if (navigator.share)
        await navigator.share({ title: event.title, url: link });
      else await copy();
    } catch (e) {
      if ((e as Error).name !== "AbortError")
        setMessage("Не удалось поделиться. Скопируйте ссылку.");
    }
  }
  return (
    <section className="published-page">
      <div className="published-content">
        <div className="status-symbol success-symbol">
          <DesignIcon name="success" />
        </div>
        <div className="published-heading">
          <h1>Мероприятие опубликовано</h1>
          <p>
            Отправьте ссылку студентам в чат группы. По ней откроется запись.
          </p>
        </div>
        <div className="surface published-card">
          <h2>{event.title}</h2>
          <p>
            {slots.length} слотов · {slots.reduce((n, s) => n + s.capacity, 0)}{" "}
            мест
          </p>
          <label className="sr-only" htmlFor="published-link">
            Ссылка для студентов
          </label>
          <textarea
            id="published-link"
            className="published-link"
            value={link}
            readOnly
            onFocus={(e) => e.target.select()}
          />
          <div className="row">
            <button className="secondary-button" onClick={copy}>
              <DesignIcon name="copy" />
              Копировать
            </button>
            <button className="secondary-button" onClick={share}>
              <DesignIcon name="share" />
              Поделиться
            </button>
          </div>
          {typeof event.id === "number" && <small className="muted">Демоссылка работает в этом браузере.</small>}
        </div>
        {message && (
          <p className="success-panel" role="status">
            {message}
          </p>
        )}
      </div>
      <footer className="published-actions">
        <button className="primary-button" onClick={onOpen}>
          Открыть мероприятие
        </button>
        <button className="secondary-button neutral-button" onClick={onBack}>
          К списку
        </button>
      </footer>
    </section>
  );
}
