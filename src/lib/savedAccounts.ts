/* Accounts used on this device, so signing in again (or switching between accounts) is one tap plus the password.
   Only the username and display name are kept, never a password. */

export type SavedAccount = { username: string; name: string };
const KEY = "savedAccounts";

export function savedAccounts(): SavedAccount[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((a) => a && typeof a.username === "string").slice(0, 5) : [];
  } catch {
    return [];
  }
}

export function rememberAccount(a: SavedAccount) {
  const list = [a, ...savedAccounts().filter((x) => x.username !== a.username)].slice(0, 5);
  localStorage.setItem(KEY, JSON.stringify(list));
}

export function forgetAccount(username: string) {
  localStorage.setItem(KEY, JSON.stringify(savedAccounts().filter((x) => x.username !== username)));
}
