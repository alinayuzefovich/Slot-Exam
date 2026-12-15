import { retrieveRawInitData } from "@telegram-apps/sdk";
import { createClient, endpoints } from "./client";

const url = import.meta.env.VITE_API_BASE_URL?.trim();

export function rawInitData() {
  try {
    return retrieveRawInitData() ?? "";
  } catch {
    return "";
  }
}

export const api = url ? endpoints(createClient(url, rawInitData)) : undefined;

export const demoEnabled = import.meta.env.VITE_DEMO_MODE === "true"
  || (import.meta.env.DEV && import.meta.env.VITE_DEMO_MODE !== "false");
