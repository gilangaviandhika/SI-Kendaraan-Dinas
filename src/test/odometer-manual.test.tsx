import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { kendaraan0, type Trip } from "@/lib/vehicle-data";

const mocks = vi.hoisted(() => ({ scan: vi.fn(), photo: "data:image/jpeg;base64,cGhvdG8=" }));
vi.mock("@tanstack/react-router", () => ({ createFileRoute: () => (config: unknown) => config }));
vi.mock("@/components/auth-gate", () => ({ UserBadge: () => null }));
vi.mock("@/components/master-nav", () => ({ MasterNav: () => null }));
vi.mock("@/components/service-nav", () => ({ ServiceNav: () => null }));
vi.mock("@/lib/odometer-ocr", () => ({ scanOdometer: mocks.scan, prepareOdometerImage: vi.fn().mockResolvedValue(mocks.photo) }));
vi.mock("@/components/live-camera", () => ({
  LiveCamera: ({ onCapture }: { onCapture: (url: string, file: File) => void }) => (
    <button onClick={() => onCapture(mocks.photo, new File(["photo"], "odometer.jpg", { type: "image/jpeg" }))}>Ambil foto uji</button>
  ),
}));
vi.mock("@/components/fleet-provider", () => ({
  useFleet: () => ({
    kend: kendaraan0.map((k, i) => i === 0 ? { ...k, odo: 3200 } : k),
    trips: [{ id: 1, nopol: "B 2240 PYF", driver: "EGI RIFKI TRIADI", tujuan: "Bandung", satpamOut: "Satpam", outAt: 1, odoOut: 3200, fotoOut: [], user: "Budi", bidang: "Umum" } satisfies Trip],
    drivers: [], users: [], areas: [], currentUser: { nama: "Petugas Uji", role: "Security", wilayah: "" },
    setKend: vi.fn(), setTrips: vi.fn(), setDrivers: vi.fn(),
  }),
}));

import { Route } from "@/routes/index";

afterEach(() => { cleanup(); vi.clearAllMocks(); });

function openForm(name: "Check-Out" | "Check-In") {
  const App = (Route as unknown as { component: React.ComponentType }).component;
  render(<App />);
  const menu = screen.getAllByRole("button", { name: new RegExp(`^${name}$`) })[0];
  if (!menu) throw new Error("Menu operasional tidak ditemukan");
  fireEvent.click(menu);
}

describe("Odometer manual tanpa pembacaan otomatis foto", () => {
  it("foto Check-Out tidak menjalankan AI atau mengganti revisi manual odometer terakhir", () => {
    openForm("Check-Out");
    fireEvent.focus(screen.getByRole("combobox", { name: "Kendaraan tersedia" }));
    fireEvent.change(screen.getByRole("combobox", { name: "Kendaraan tersedia" }), { target: { value: "B 2240 PYF" } });
    fireEvent.mouseDown(screen.getByRole("option", { name: /B 2240 PYF/ }));
    const input = screen.getByRole("spinbutton", { name: "Odometer saat berangkat (KM)" });
    expect(input).toHaveValue(3200);
    fireEvent.click(screen.getByRole("button", { name: /^Edit$/ }));
    fireEvent.change(input, { target: { value: "3210" } });
    fireEvent.click(screen.getByRole("button", { name: /^Simpan$/ }));
    fireEvent.click(screen.getByRole("button", { name: /Foto odometer/ }));
    fireEvent.click(screen.getByRole("button", { name: "Ambil foto uji" }));
    expect(screen.getByRole("img", { name: "Foto odometer" })).toHaveAttribute("src", mocks.photo);
    expect(input).toHaveValue(3210);
    expect(mocks.scan).not.toHaveBeenCalled();
  });

  it("foto Check-In tidak menjalankan AI dan angka tetap dapat diketik langsung", () => {
    openForm("Check-In");
    const input = screen.getByRole("spinbutton", { name: "Odometer akhir (KM)" });
    fireEvent.change(input, { target: { value: "3300" } });
    fireEvent.click(screen.getByRole("button", { name: /Foto odometer/ }));
    fireEvent.click(screen.getByRole("button", { name: "Ambil foto uji" }));
    expect(screen.getByRole("img", { name: "Foto odometer" })).toHaveAttribute("src", mocks.photo);
    expect(input).toHaveValue(3300);
    expect(input).not.toHaveAttribute("readonly");
    fireEvent.change(input, { target: { value: "3310" } });
    expect(input).toHaveValue(3310);
    expect(mocks.scan).not.toHaveBeenCalled();
  });
});