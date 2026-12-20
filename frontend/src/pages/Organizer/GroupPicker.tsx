import { useRef, useState } from "react";
import { groupSelection, type Group } from "../../lib/groups";
import "./GroupPicker.css";

export function GroupPicker({ options, selected, onChange }: {
  options: Group[];
  selected: string[];
  onChange: (selection: ReturnType<typeof groupSelection>) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const matches = options.filter(({ groupId, groupName }) =>
    !selected.includes(groupId) && groupName.toLowerCase().includes(query.trim().toLowerCase()),
  );

  function change(ids: string[]) {
    onChange(groupSelection(options, ids));
    setQuery("");
    input.current?.focus();
    setOpen(true);
  }

  return (
    <div className="group-picker"
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
      onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }}
    >
      <label>
        Группы
        <input
          ref={input}
          type="search"
          placeholder="Найти группу"
          disabled={!options.length}
          value={query}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (open && matches.length === 1) change([...selected, matches[0].groupId]);
            }
          }}
        />
      </label>
      {selected.length > 0 && <div className="group-tags">
        {selected.map((id) => {
          const name = groupSelection(options, [id]).group;
          return <button key={id} type="button" disabled={!options.length} aria-label={`Убрать группу ${name}`}
            onClick={() => change(selected.filter((item) => item !== id))}>
            {name} ×
          </button>;
        })}
      </div>}
      {!options.length && <small className="muted">Список групп недоступен. Проверьте вуз в профиле или обновите страницу.</small>}
      {open && options.length > 0 && <div className="group-matches">
        {matches.map(({ groupId, groupName }) => (
          <button key={groupId} type="button" onMouseDown={(e) => e.preventDefault()}
            onClick={() => change([...selected, groupId])}>
            {groupName}
          </button>
        ))}
        {!matches.length && <small>{query ? "Группа не найдена" : "Все группы выбраны"}</small>}
      </div>}
    </div>
  );
}
