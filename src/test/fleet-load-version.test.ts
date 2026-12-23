import { webcrypto } from "node:crypto";
import { beforeEach, expect, it, vi } from "vitest";
const mock = vi.hoisted(() => ({ sign: vi.fn(), rows: { trips: [] as unknown[] } }));
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => ({ inputValidator: () => ({ handler: (fn: unknown) => fn }) }) }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {
  from: (table: string) => {
    const result = { data: table === "trips" ? mock.rows.trips : [], error: null };
    const chain = { select: () => chain, eq: () => chain, order: () => chain, limit: () => Promise.resolve(result),
      maybeSingle: () => Promise.resolve({ data: { username: "satpam", role: "Security", wilayah: "UPT BANDUNG" } }),
      then: (resolve: (v: unknown) => unknown) => Promise.resolve(result).then(resolve) };
    return chain;
  }, storage: { from: () => ({ createSignedUrls: mock.sign }) },
} }));
import { dbLoad } from "@/lib/fleet-db.functions";
type LoadResult = { version: string; unchanged?: true; trips?: unknown[] } | null;
const load = dbLoad as unknown as (arg: { data: { token: string; version?: string } }) => Promise<LoadResult>;
beforeEach(() => {
  vi.stubGlobal("crypto", webcrypto); mock.sign.mockReset(); mock.sign.mockResolvedValue({ data: [] });
  mock.rows.trips = [{ id: 1, nopol: "D 1", tipe: "dinas", driver: "Driver", tujuan: "Kantor", satpam_out: "Satpam", out_at: 1, odo_out: 3200, foto_out: ["trips/1/out.jpg"] }];
});
it("respons tidak berubah tidak menandatangani ulang foto atau mengirim seluruh trip", async () => {
  const first = await load({ data: { token: "valid-session-token-long-enough" } });
  expect(mock.sign).toHaveBeenCalledTimes(1);
  const next = await load({ data: { token: "valid-session-token-long-enough", version: first?.version ?? "" } });
  expect(next).toEqual({ unchanged: true, version: first?.version });
  expect(mock.sign).toHaveBeenCalledTimes(1);
});
it("perubahan trip mengirim data dan versi baru", async () => {
  const first = await load({ data: { token: "valid-session-token-long-enough" } });
  mock.rows.trips = [];
  const next = await load({ data: { token: "valid-session-token-long-enough", version: first?.version ?? "" } });
  expect(next?.version).not.toBe(first?.version);
  expect(next?.trips).toEqual([]);
});