import { ThemedIcon } from "../ThemedIcon/ThemedIcon";
import BackIcon from "../../assets/icons/back-event.svg";
import styles from "../../styles/event-screen.module.css";

export function EventBackBar({
  onBack,
  label = "Мероприятия",
}: {
  onBack: () => void;
  label?: string;
}) {
  return (
    <header className={styles.bar}>
      <button className={styles.back} type="button" onClick={onBack}>
        <ThemedIcon src={BackIcon} alt="" />
        {label}
      </button>
    </header>
  );
}
