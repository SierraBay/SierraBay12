# Href & Topic Security (`HREF_SECURITY`)

## Overview
Adds automated protection against Href Injection (CSRF), Topic spoofing, and XSS payloads in `Topic()` calls:
- **Per-admin & round-global `HrefToken`**: Cryptographically unpredictable 40-character SHA-1 tokens (`HREF_TOKEN_PARAM`) required on all admin `Topic()` routes (`_src_=holder`, `_src_=vars`, `SDQL_select`, and `/datum/admins` `hsrc`).
- **Central `/client/Topic()` interceptor (`verify_client_topic`)**:
  - Blocks raw, URL-encoded, and double-URL-encoded XSS/HTML payloads (`<script`, `javascript:`, `vbscript:`, `<iframe`, `<object`, `<embed`, `<svg`, `onerror=`, `onload=`, `onmouseover=`, `onfocus=`).
  - Blocks cross-client spoofing of `/client`, `/datum/chatOutput`, and `/datum/preferences`.
  - Blocks unsigned/forged admin Topic calls and unauthorized access to admin/debug datums, logs redacted details, and alerts staff with anti-flood rate limiting.
- **Defense-in-depth permission guards**: Enforces `CheckAdminHref()` in `/datum/admins/Topic()` overrides and `view_var_Topic()`, and closes missing `check_rights()` checks on admin/debug Topic datums.

## Core & External Files Modified
- `code/__defines/~mods/~master_defines.dm`
- `code/modules/client/client_procs.dm`
- `code/modules/client/preferences.dm`
- `code/modules/client/preference_setup/preference_setup.dm`
- `code/modules/admin/` (admin panels, VV, bans, permissions, tickets, secrets, SDQL, verbs)
- `code/modules/error_handler/error_viewer.dm`
- `code/game/gamemodes/game_mode.dm`
- `code/controllers/subsystems/event.dm`
- `code/datums/communication/pray.dm`
- `code/game/antagonist/antagonist_panel.dm`
- `code/game/verbs/who.dm`
- `code/game/objects/...`, `code/modules/overmap/...`, `code/modules/paperwork/faxmachine.dm`, `code/modules/power/...` (broadcast admin log links)
- `html/create_object.html`, `html/pages/player_list.html`
- `mods/_master_files/...`, `mods/anomaly/...`, `mods/hallucination_overhaul/...`, `mods/infinity_content/...`, `mods/music_player/...`, `mods/pencode_images/...`, `mods/telecomms/...`, `mods/utility_items/...`, `mods/virusology/...`

## Dependencies
- None.
