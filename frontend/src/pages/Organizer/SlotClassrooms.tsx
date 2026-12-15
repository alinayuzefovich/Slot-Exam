import { useId, useState } from "react";
import { Modal } from "../../components/Modal/Modal";
import { formatDate, formatTimeRange } from "../../lib/formatDateTime";
import { classroomMaxLength, slotWindow } from "../../lib/slotLocation";
import type { Slot } from "../../types/slot";

export function SlotClassrooms({ slots, values, location, onChange }: {
  slots: Slot[];
  values: Record<string, string>;
  location: string;
  onChange: (key: string, value: string) => void;
}) {
  const listId = useId();
  const suggestions = [...new Set([location, ...Object.values(values)].map((value) => value.trim()).filter(Boolean))];

  return (
    <fieldset className="choice-field slot-classrooms">
      <legend>Аудитории по слотам</legend>
      <p className="muted">Если поле пустое, используется общее место мероприятия.</p>
      <datalist id={listId}>
        {suggestions.map((value) => <option key={value} value={value} />)}
      </datalist>
      {slots.map((slot) => {
        const key = slotWindow(slot);
        const time = `${formatDate(slot.startAt)}, ${formatTimeRange(slot.startAt, slot.endAt)}`;
        return (
          <label key={key}>
            {time}
            <input
              aria-label={`Аудитория слота ${time}`}
              value={values[key] ?? ""}
              placeholder={location}
              maxLength={classroomMaxLength}
              list={listId}
              onChange={(e) => onChange(key, e.target.value)}
            />
          </label>
        );
      })}
    </fieldset>
  );
}

export function ClassroomEditor({ slot, location, choices, busy, onClose, onSave }: {
  slot: Slot;
  location: string;
  choices: string[];
  busy?: boolean;
  onClose: () => void;
  onSave: (value: string) => Promise<void>;
}) {
  const [value, setValue] = useState(slot.classroom ?? "");
  const [error, setError] = useState("");
  const listId = useId();

  return (
    <Modal title="Изменить аудиторию" onClose={() => { if (!busy) onClose(); }}>
      <form onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        setError("");
        try {
          await onSave(value.trim());
          onClose();
        } catch (e) {
          setError((e as Error).message);
        }
      }}>
        <p>{formatDate(slot.startAt)} · {formatTimeRange(slot.startAt, slot.endAt)}</p>
        <label>
          Аудитория слота
          <input value={value} placeholder={location} maxLength={classroomMaxLength} list={listId}
            onChange={(e) => setValue(e.target.value)} />
        </label>
        <datalist id={listId}>
          {[...new Set([location, ...choices])].filter(Boolean).map((choice) => <option key={choice} value={choice} />)}
        </datalist>
        <p className="muted">Оставьте поле пустым, чтобы использовать общее место мероприятия.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary-button" disabled={busy}>Сохранить аудиторию</button>
        <button type="button" className="secondary-button" disabled={busy} onClick={onClose}>Назад</button>
      </form>
    </Modal>
  );
}
