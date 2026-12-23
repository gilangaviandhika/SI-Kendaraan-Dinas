<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep initial vehicle and trip fixtures in a browser-safe data module so the ready-state requirement can be tested without rendering routes.
- Derive unique drivers and work areas from imported vehicle assignments; keep missing odometer and fuel-efficiency values null rather than inventing operational data.
- Give e-Overtime and e-SPPD distinct content routes, sharing the administrative form and service navigation to keep the mockup consistent.
- Administrative submissions remain local mockup state until persistence and authentication are explicitly requested; do not imply production approval or storage.
- Fleet, trip, master, and user data load from the database into a root React provider and sync back as diffs through token-checked server functions (service-role only, RLS locked); trips are never deleted by sync, so multiple devices can work concurrently.
- Give each master category a distinct child route under an Outlet layout so categories can be opened independently.
- Capture passenger and department at checkout and prefill check-in from the trip so identity is retained through the journey.
- Apply master edits through the fleet provider, synchronizing vehicle assignments and renamed plate trip references while retaining trip passenger/driver snapshots, so related records remain usable.
- Prepare Excel reports from current local completed trips before the download click, using a dynamic ExcelJS import and numeric formulas with cached results, so downloads retain user activation and remain editable without implying persisted data.
- Prepare administrative Excel reports from the same date-filtered rows shown in the list before enabling download; filter the activity/departure date inclusively so the displayed and exported records agree.
- Register bounded stale-module recovery before the app entry through root route scripts so failed imports cannot leave server-rendered forms inert.
- Login verifies credentials server-side and stores only an opaque session token in guarded persistent browser storage, restored after hydration behind a readiness gate; camera-driven page recreation must not force a new login.
- Resize odometer photos during bitmap decoding where supported, bound both dimensions before AI upload, and release bitmap resources to reduce mobile camera memory pressure.

- Trip photos upload from data URLs to the private trip-photos bucket during sync; the database stores object paths and clients receive short-lived signed URLs, so storage can be migrated as plain files.
- Keep camera photo capture independent of odometer recognition; manual odometer entry must survive taking a photo while automatic recognition is disabled.
- Compare authenticated fleet snapshots using a content digest before signing photos; bound client refreshes to visible, online tabs and periodically renew photo URLs so unchanged reads avoid repeated payloads without caching private server data.
