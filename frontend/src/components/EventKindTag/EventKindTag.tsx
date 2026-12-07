import type { EventKind } from "../../types/event";
import styles from "./EventKindTag.module.css";

const labels: Record<EventKind, string> = {
  lab: "Лабораторная",
  test: "Зачёт",
  colloquium: "Коллоквиум",
  exam: "Экзамен",
};

export function EventKindTag({ kind }: { kind: EventKind }) {
  return (
    <span className={`${styles.tag} ${styles[kind]}`}>{labels[kind]}</span>
  );
}
