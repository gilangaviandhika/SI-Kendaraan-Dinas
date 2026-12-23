import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ load: vi.fn(), sync: vi.fn(), login: vi.fn() }));
vi.mock("@/lib/fleet-db.functions", () => ({ dbLoad: mocks.load, dbSync: mocks.sync, dbLogin: mocks.login, dbLogout: vi.fn() }));
import { FleetProvider, useFleet } from "@/components/fleet-provider";
import { FLEET_POLL_MS, PHOTO_REFRESH_MS } from "@/lib/fleet-refresh";

const full = { version: "v1", username: "satpam", kend: [], drivers: [], areas: [], trips: [], users: [{ nama: "Satpam", username: "satpam", password: "", bidang: "", role: "Security", status: "Aktif" }] };
function Probe() {
  const { currentUser, areas, setAreas } = useFleet();
  return <><output>{currentUser?.nama}:{areas.join(",")}</output><button onClick={() => setAreas(["UPT BANDUNG"])}>Ubah</button></>;
}
async function start() {
  render(<FleetProvider><Probe /></FleetProvider>);
  await act(async () => {});
  expect(screen.getByRole("status")).toHaveTextContent("Satpam");
}
beforeEach(() => {
  vi.useFakeTimers(); vi.clearAllMocks();
  localStorage.setItem("si-kendaraan-user", "token-satpam");
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
  mocks.load.mockResolvedValue(full); mocks.sync.mockResolvedValue({ trips: [] });
});
afterEach(() => { cleanup(); vi.useRealTimers(); localStorage.clear(); });

it("memeriksa setelah dua menit dan mempertahankan data jika tidak berubah", async () => {
  await start(); mocks.load.mockResolvedValue({ unchanged: true, version: "v1" });
  await act(async () => { vi.advanceTimersByTime(119_999); });
  expect(mocks.load).toHaveBeenCalledTimes(1);
  await act(async () => { vi.advanceTimersByTime(1); });
  expect(mocks.load).toHaveBeenLastCalledWith({ data: { token: "token-satpam", version: "v1" } });
  expect(screen.getByRole("status")).toHaveTextContent("Satpam");
});
it("berhenti saat tersembunyi lalu menyegarkan saat dibuka tanpa permintaan ganda", async () => {
  await start();
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
  await act(async () => { vi.advanceTimersByTime(FLEET_POLL_MS * 3); });
  expect(mocks.load).toHaveBeenCalledTimes(1);
  Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
  await act(async () => { document.dispatchEvent(new Event("visibilitychange")); window.dispatchEvent(new Event("focus")); });
  expect(mocks.load).toHaveBeenCalledTimes(2);
});
it("tetap menyimpan perubahan setelah 400ms dan meminta versi baru", async () => {
  await start(); fireEvent.click(screen.getByText("Ubah"));
  await act(async () => { vi.advanceTimersByTime(400); });
  expect(mocks.sync).toHaveBeenCalledTimes(1);
  expect(mocks.sync.mock.calls[0]?.[0].data.changes.areas.upsert).toEqual(["UPT BANDUNG"]);
  await act(async () => { vi.advanceTimersByTime(FLEET_POLL_MS); });
  expect(mocks.load).toHaveBeenLastCalledWith({ data: { token: "token-satpam", version: "" } });
});
it("memperbarui tautan foto sebelum masa berlaku 24 jam habis", async () => {
  await start(); mocks.load.mockResolvedValue({ unchanged: true, version: "v1" });
  vi.setSystemTime(Date.now() + PHOTO_REFRESH_MS);
  await act(async () => { window.dispatchEvent(new Event("focus")); });
  expect(mocks.load).toHaveBeenLastCalledWith({ data: { token: "token-satpam", version: "" } });
});