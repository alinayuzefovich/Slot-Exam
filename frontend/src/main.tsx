import "./index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { api, demoEnabled } from "./api/config";
import { initializeTelegram } from "./telegram/init";

// SDK initialization is a side effect: do it once, outside React rendering.
const telegram = initializeTelegram();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {api || demoEnabled ? <App telegram={telegram} /> : (
      <main className="app-shell">
        <section className="page">
          <h1>SlotExam недоступен</h1>
          <p>Подключение к серверу ещё не настроено. Попробуйте открыть приложение позже.</p>
        </section>
      </main>
    )}
  </StrictMode>,
);
