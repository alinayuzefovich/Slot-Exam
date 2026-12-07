import {
  init,
  initData,
  isTMA,
  miniApp,
  themeParams,
  type User,
} from "@telegram-apps/sdk";

// This is client-side display data, not a server-authenticated profile.
export interface TelegramContext {
  mode: "browser" | "telegram" | "unavailable";
  firstName: string | null;
  userInfo: User | undefined;
}

export function initializeTelegram(): TelegramContext {
  try {
    if (!isTMA()) {
      return { mode: "browser", firstName: null, userInfo: undefined };
    }

    const cleanup = init();
    if (import.meta.hot) import.meta.hot.dispose(cleanup);

    initData.restore();
    const user = initData.user();

    // SDK updates these CSS variables when Telegram's theme changes.
    themeParams.mountSync();
    const unbind = themeParams.bindCssVars();
    const syncAppearance = () => {
      const root = document.documentElement;
      if (themeParams.backgroundColor()) {
        root.dataset.theme = themeParams.isDark() ? "dark" : "light";
      } else {
        delete root.dataset.theme;
      }
    };
    syncAppearance();
    const unsubscribeAppearance = themeParams.state.sub(syncAppearance);
    if (import.meta.hot) {
      import.meta.hot.dispose(() => {
        unsubscribeAppearance();
        delete document.documentElement.dataset.theme;
        unbind();
        themeParams.unmount();
      });
    }

    miniApp.ready.ifAvailable();
    return {
      mode: "telegram",
      firstName: user?.first_name ?? null,
      userInfo: user,
    };
  } catch {
    // An invalid launch must not leave the user with a blank screen.
    console.error("init fail");
    return { mode: "unavailable", firstName: null, userInfo: undefined };
  }
}
