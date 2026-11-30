# Leftover vulnerability hunt — Ferdium/onechat

**Commit:** `eae0848a32b963ea95e567c0dd4e263e81efe0ac`  
**Electron:** 37.6.0  
**Scope:** main/IPC/webview/deep-link/DBus/Tray/Menu/TouchBar/downloads/permissions/window.open/@electron/remote/auto-update/protocol  
**Excluded:** known items 1–43 and explicitly closed hardening-only / incomplete GHSA cases  

## Verdict

**NO_NEW_FINDINGS**

No new MEDIUM/HIGH/CRITICAL issue was validated with a complete attacker-controlled input → sink → impact chain that is distinct from items 1–43. Several near-misses were traced and rejected for missing impact, missing reachability from untrusted guest code, or duplication.

---

## Near-misses (why they fail)

### 1. `ftp:` / `ferdium:` in `ALLOWED_PROTOCOLS` (guest → `shell.openExternal`)

- **Where:** `src/config.ts` (`ALLOWED_PROTOCOLS`), `src/helpers/url-helpers.ts`, `window.ferdium.open` / `new-window` → `ServicesStore` / webview `setWindowOpenHandler`
- **Chain:** Guest can call `window.ferdium.open('ftp://…')` or open `target=_blank` FTP links; `isValidExternalURL` allows `ftp:` / `ferdium:` and calls `shell.openExternal`.
- **Why not reported:** `ferdium:` only amplifies known **#8** (deep-link JWT login). `ftp:` alone has no validated RCE/impact chain on modern OS handlers comparable to `file:` / `ms-msdt:` / UNC (those are blocked by the allowlist unless **#2** skipValidityCheck applies). Over-permissive allowlist without proven exploitability stays below the bar.

### 2. Context menu “Open in Ferdium” → unsanitized `location.href`

- **Where:** `src/webview/contextMenuBuilder.ts` (`openInFerdium`: `window.location.href = menuInfo.linkURL`)
- **Chain:** User right-clicks a link → navigates the service webview with no protocol allowlist (`javascript:`, `file:`, etc.).
- **Why not reported:** Under the stated model (guest JS untrusted), the page can already navigate itself. Unique value requires a planted dangerous `href` *without* script execution; major service UIs strip those schemes. Closely adjacent to **#2** (same menu surface, different sink). Prefer miss over UI-assist phishing without a clean high-confidence protocol gadget.

### 3. Global `setWindowOpenHandler` allow-all for non-webview contents

- **Where:** `src/index.ts` (~890–893)
- **Chain:** OAuth/`new-window` children get a handler that allows nested `window.open` except `foreground-tab`.
- **Why not reported:** Same class as **#6** / **#35** (popup allowlist skip + chrome-less / always-on-top phishing). Upstream Ferdium has since started filtering popup features; this commit still has the known shape.

### 4. `open-browser-window` IPC loads URL with no allowlist

- **Where:** `src/index.ts` (`ipcMain.on('open-browser-window')`)
- **Chain:** Main creates `BrowserWindow` + `loadURL(url)` with service partition.
- **Why not reported:** Guest cannot `ipcRenderer.send` here with `contextIsolation=1`. Reachability needs **#34** (CI bypass) or the trusted main renderer. `Service.ts`’s legacy `new-window` listener (which did check URLs) is superseded by `setWindowOpenHandler` (**#6**). Ungated IPC without a guest gadget is in the closed set (“ungated ipcMain needs #34”).

### 5. `enableWebContents` / `@electron/remote` on every webview + popup

- **Where:** `src/index.ts`, `src/electron-util.ts`
- **Chain:** Remote enabled for guests; preload uses `@electron/remote` (context menu, `RecipeWebview`).
- **Why not reported:** Page JS still cannot `require('@electron/remote')` with CI on. Expands gadgets for **#34**, not a standalone guest RCE. Recipe `BrowserWindow` / `ipcRenderer` getters are preload/recipe-scoped (**#3** if malicious recipe).

### 6. Todos host bridge (`todos:goToService` → `webview.loadURL`)

- **Where:** `src/features/todos/preload.ts`, `src/features/todos/store.ts`
- **Chain:** `window.ferdium.sendToHost` → navigate arbitrary service URL.
- **Why not reported:** Already **#5**. Also, todos webview does not use `contextBridge`; with Electron 37 default `contextIsolation: true`, direct `window.ferdium = …` in preload may not even reach page JS (feature partially inert), which further weakens a “new” report.

### 7. Local `/token/:token` ignores async `validateToken` result

- **Where:** `src/internal-server/start/routes.js`
- **Chain:** `if (validateToken(token))` is always true because `validateToken` returns a Promise; any token sets the cookie and redirects.
- **Why not reported:** `RequireAuthenticatedBrowser` still awaits real `timingSafeEqual` validation on later routes. Wrong cookie does not authorize export/import. Real token disclosure remains **#4** / CSRF **#10**.

### 8. `clear-storage-data` with falsy `serviceId` → `session.defaultSession`

- **Where:** `src/electron/ipc-api/sessionStorage.ts` (`deduceSession`)
- **Chain:** Clearing default session wipes main-window storage.
- **Why not reported:** Intended path for app-wide clear cache from trusted UI. Guest needs IPC (**#34**) or recipe API (**#3**). Logout using `sessionId` instead of `serviceId` is already **#12**.

### 9. `CrossOriginOpenerPolicy` disabled + `new-window` allow (reverse tabnabbing)

- **Where:** `src/index.ts` (`disable-features=CrossOriginOpenerPolicy`, disposition `new-window` allow)
- **Chain:** Popup could navigate `window.opener` to a phish.
- **Why not reported:** Requires a `new-window` popup (**#6**/**#35**). If guest already runs JS, it can navigate the service frame directly; tabnabbing adds little beyond known popup issues.

### 10. Missing `will-attach-webview` / fuse hardening; auto-update Authenticode / AppImage / ShipIt

- **Why not reported:** Explicitly closed as hardening-only or listed as **#18**, **#42**, **#43**.

---

## Focus areas reviewed

| Area | Result |
|------|--------|
| `src/index.ts` permissions, downloads, window.open, cert errors, login, IPC | No new complete chain |
| `src/electron/**` deep link, IPC APIs, settings, downloads, local server | Near-misses only |
| `src/webview/**` recipe preload, context menu, notifications, screenshare | Covered by 1–2, 5–6, 11, 36 or rejected |
| `src/lib/{DBus,Tray,Menu,TouchBar}` | Mute/show/quit / openExternal with known URLs only |
| Todos preload/host bridge | **#5** |
| `@electron/remote` enablement | Needs **#34** / **#3** |
| Auto-update | **#18** / known GHSAs |

---

## Method notes

- Traced guest-reachable bridges (`contextBridge` `ferdium.*`, patched `window.open`, `sendToHost` channels) to main-process sinks.
- Confirmed Electron 37.6.0 guest preference inheritance: secure embedder prefs are forced down; this embedder has `nodeIntegration: true` / `contextIsolation: false`, so guests *may* enable Node, but service webviews set `contextIsolation=1`, keeping page JS away from Node/IPC without a CI bypass (**#34**).
- Preferred miss over speculative protocol/handler abuse without a concrete, non-duplicate impact.
