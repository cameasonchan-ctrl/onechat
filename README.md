# OneChat

OneChat is a Path B desktop workspace: many web messengers in one Electron window, plus a local AI assistant layer.

It is a fork of [Ferdium](https://github.com/ferdium/ferdium-app) (itself a Franz fork), licensed under **Apache License 2.0**. Most of the app is still Ferdium. This repository does not rewrite the UI in MUI v9, does not add voice clone or screenshot OCR, and does not invent extra translation engines.

## What works in this fork

- **Ferdium core**: add recipes/services (WhatsApp, Slack, Telegram, custom sites, and others), workspaces, hibernation, notifications, dark mode, per-service isolation.
- **OneChat chrome**: product name, window title, Linux binary `onechat`, protocol `onechat://` (dev: `onechat-dev://`), app id `chat.onechat.app`.
- **Catch me up panel** (sidebar sparkle, or `Ctrl/Cmd+Shift+U`):
  - Shows service names and unread counts the desktop app already knows.
  - Lets you paste or type message text.
  - Calls a user-configured OpenAI-compatible endpoint to summarize ("Catch me up") or draft a reply.
  - API base URL, key, and model are stored only in this machine settings file. They are never committed.

## What is still Ferdium

Still Ferdium unless noted:

- Recipe catalog, login/session, internal Adonis server, workspaces, todos drawer, translator (Google / LibreTranslate only), auto-update client.
- Auto-update still uses Ferdium GitHub releases (`ferdium/ferdium-app`). There is no OneChat update server. To update from this fork, publish GitHub Releases on cameasonchan-ctrl/onechat and change `electron-builder.yml` publish yourself.

Honestly not in this tree:

- Voice clone
- Screenshot OCR / screenshot translation
- MUI v9 rewrite
- Six translation engines (Baidu, Youdao, DeepL, Volcano, and similar)
- A guaranteed 360+ services product -- service count is whatever Ferdium recipes you install
- Native Signal, Franz Mail, or Privacy Shield extra products
- Scraping unread message bodies out of service webviews (cross-origin / isolated sessions; we do not fake this)

## Catch me up

1. Run the app and add services as in Ferdium.
2. Open Settings -> AI (or the bottom of the Catch-up panel).
3. Set base URL (default https://api.openai.com/v1), API key, and model (default gpt-4o-mini).
4. Open the Catch-up panel and paste the thread you care about.
5. Catch me up summarizes unread counts plus pasted text. Draft a reply writes paste-ready text.

Without a key, the buttons stay disabled. Without pasted text, the model is told it cannot see the actual messages. The key stays in local settings.json under the app user-data directory.

## Develop
Same tooling as Ferdium. See package.json engines and scripts.

## License and attribution
Apache License 2.0. See LICENSE.md. Ferdium copyright remains with Ferdium contributors. OneChat is a derivative work.
https://ferdium.org -- https://github.com/ferdium/ferdium-app
