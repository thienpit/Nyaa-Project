# Nyaa

Nyaa is a Windows-first AI desktop companion built with Tauri 2, Rust, React, TypeScript and Vite.

## Current milestone

Milestone 1 prototype: transparent, frameless, always-on-top pet window with a draggable animated avatar. Chat, memory, screen capture and computer-use features are not connected yet.

## Requirements

- Bun
- Rust stable with the MSVC toolchain
- Microsoft C++ Build Tools and the WebView2 runtime (Tauri Windows prerequisites)

## Development

```powershell
bun install
bun tauri dev
```

Build the frontend with `bun run build`; build the Windows app with `bun tauri build`.

## Project layout

- `src/`: React pet UI and styles
- `src-tauri/`: Rust application shell, Tauri window configuration and capabilities

The current prototype makes no network requests and does not capture the screen or control the OS.
