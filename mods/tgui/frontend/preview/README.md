# TGUI Preview

From `mods/tgui/frontend`, run `corepack yarn tgui:preview` and open
`http://127.0.0.1:3816`. The browser reloads after successful frontend rebuilds.
Choose an interface or a scenario to open the preview. The log shows outgoing
actions and updates. **Reset** starts a fresh session. Set
`TGUI_PREVIEW_PORT` if the default port is in use.

## Open any interface

The **Interfaces** group is populated from `packages/tgui/interfaces` on every
build. It includes top-level `.tsx` and `.jsx` files and folders with an
`index.tsx` or `index.jsx`. Use `?interface=<name>` to link to a route.

If the component expects backend data, paste an initial update into the
JSON editor and click **Apply data**. The preview saves the payload for that
interface in the current browser tab and restores it after rebuilds.

```json
{
  "data": {
    "message": "Choose a quantity",
    "title": "Quantity",
    "init_value": 5,
    "min_value": 1,
    "max_value": 10
  }
}
```

Try this payload with `NumberInputModal`. The editor also accepts
`static_data` and `config`. In this mode, actions are logged. Add a scenario
when you want the simulated backend to respond to specific actions.

## Add a scenario

Sample ATM scenarios cover signing in and withdrawing funds, a locked
terminal, and logging out of a suspended account.

Add an entry to [scenarios.js](./scenarios.js) with a stable key, the routed
`interface` name, a `label`, a `hint`, and the window `size`. Each
`createSession()` returns an `initial` TGUI payload with `data` and optional
`static_data` or `config` fields, plus an `act(action, params)` handler.
Return a TGUI update payload from the handler to refresh the interface. Use
the scenario key in `?scenario=<key>` to link directly to a scenario.

Use synthetic fixture data. The preview runs the frontend router, rendering,
and update/action transport against a simulated backend. DreamDaemon is still
required to check actual DM behavior, game assets, and native BYOND controls.
