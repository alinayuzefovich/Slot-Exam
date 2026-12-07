import BackIcon from "../../assets/figma/ea2975c6-e375-475d-aae4-79b7064f3d0c.svg";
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
        <img src={BackIcon} alt="" />
        {label}
      </button>
    </header>
  );
}
