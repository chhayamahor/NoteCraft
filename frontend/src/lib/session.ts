"use client";

import { useSyncExternalStore } from "react";

export const SESSION_LOADING = "__notecraft_session_loading__";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("notecraft-session", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("notecraft-session", callback);
  };
}

function getUserValue() {
  return localStorage.getItem("notecraft_user");
}

export function useStoredUserValue() {
  return useSyncExternalStore(subscribe, getUserValue, () => SESSION_LOADING);
}
