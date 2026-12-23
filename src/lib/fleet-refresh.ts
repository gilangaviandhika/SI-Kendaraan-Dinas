/** Refresh other devices without changing the 400ms local write debounce. */
export const FLEET_POLL_MS = 120_000;
export const PHOTO_REFRESH_MS = 12 * 60 * 60 * 1000;

export async function fleetVersion(value: unknown): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(value)));
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}