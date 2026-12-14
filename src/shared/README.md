# Shared code

`shared` contains contracts and data models that can be used across the Electron main process,
preload, and renderer. Keep Electron, Node-only services, Axios, and DOM code out of this directory.

- `ipc/` defines the renderer-facing API exposed by preload.
- `app/` contains application settings, platform data, locale helpers, and download-task models.
- `godothub/` contains GodotHub request and response schemas.
- `godot/` contains Godot Engine and Asset Library data schemas.

Network requests and privileged operations belong in `main`; preload should only bridge the typed
IPC API to the renderer.
