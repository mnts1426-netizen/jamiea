"use client";

/** A random id for this browser, kept in localStorage: it tells the account's main device from the others. */
export function deviceId(): string {
  let id = localStorage.getItem("deviceId");
  if (!id || !/^[a-z0-9-]{16,64}$/.test(id)) {
    id = crypto.randomUUID();
    localStorage.setItem("deviceId", id);
  }
  return id;
}
