# MCP Inspector Bookmarks — Chrome Extension Spec

## Overview

A Chrome extension that adds connection bookmark management to the MCP Inspector (`localhost:6274`). Users can save, load, export, and import MCP server connection profiles. The extension opens a Chrome Side Panel for bookmark management and auto-fills the connection form in the Inspector page when a bookmark is loaded.

---

## Scope

This document covers v1.0. The scope is intentionally narrow:

- Save connection profiles as bookmarks
- Load a bookmark into the Inspector connection form
- Export bookmarks to a JSON file
- Import bookmarks from a JSON file

Future capabilities (UI customization, environment switching, tab state memory, etc.) are out of scope for this version.

---

## Data Model

A bookmark is a single connection profile. All bookmarks are stored as an array in `chrome.storage.local`.

```ts
interface Bookmark {
  id: string;           // nanoid or crypto.randomUUID()
  name: string;         // user-defined display name
  transport: "sse" | "streamable-http" | "stdio";
  url?: string;         // required for sse / streamable-http
  command?: string;     // required for stdio, e.g. "node dist/index.js"
  args?: string;        // optional, stdio extra args
  headerName?: string;  // e.g. "X-API-Key"
  headerValue?: string; // e.g. "sk-xxx"
  createdAt: string;    // ISO 8601
  updatedAt: string;    // ISO 8601
}

interface StorageSchema {
  bookmarks: Bookmark[];
}
```

Notes:

- `headerName` + `headerValue` represent a single custom header. Multiple headers are out of scope for v1.
- `stdio` transport bookmarks generate a launch command but cannot auto-fill the Inspector form (Inspector UI does not expose stdio fields in the same way). They are stored for reference and command generation only.
- Storage key is `mcp_inspector_bookmarks`.

---

## Extension Architecture

### Components

| Component | Type | Purpose |
|---|---|---|
| Side Panel | Extension page | Primary bookmark management UI opened from the extension action |
| Content Script | `content_script` | Injected into `localhost:6274`, receives load messages and fills Inspector form |
| Background | Service worker | Opens the Side Panel when the action button is clicked |

### Permissions

```json
{
  "permissions": ["storage", "sidePanel"],
  "host_permissions": ["http://localhost:6274/*"]
}
```

No remote network access required. No tabs permission required for v1.

---

## Side Panel

### Activation

The Side Panel opens when the user clicks the extension action. It is the only management UI in v1.

### Panel Behavior

- Chrome renders the panel on the browser side, docked to the right
- The panel stays visible until the user closes it
- The panel works on any page for bookmark management
- `Load` is only enabled when the active tab is `http://localhost:6274/*`

### Panel UI

#### Bookmark List

- Displays all saved bookmarks by name
- Each row shows: name, transport type badge, URL or command (truncated)
- Each row has `Load`, `Edit`, and `Delete` actions
- Empty state: "没有"

#### Add / Edit Form

Triggered by "New bookmark" button or edit button on an existing row.

Fields:

| Field | Required | Notes |
|---|---|---|
| Name | Yes | Free text |
| Transport | Yes | Select: SSE / Streamable HTTP / stdio |
| URL | Conditional | Required if transport is SSE or Streamable HTTP |
| Command | Conditional | Required if transport is stdio |
| Args | No | stdio only |
| Header name | No | e.g. `X-API-Key` |
| Header value | No | e.g. `sk-xxx`, stored as plaintext |

Save writes to `chrome.storage.local`. Cancel discards changes.

#### Toolbar

Two icon buttons at the top of the panel:

- Export — triggers JSON download
- Import — opens file picker

---

## Load Behavior

When the user clicks a bookmark, the extension auto-fills the Inspector connection form via DOM manipulation.

### SSE / Streamable HTTP

Target fields in the Inspector UI:

| Inspector field | Value source |
|---|---|
| Transport type selector | `bookmark.transport` |
| Server URL input | `bookmark.url` |
| Header name input | `bookmark.headerName` (if present) |
| Header value input | `bookmark.headerValue` (if present) |

After filling, the extension does not automatically click Connect. The user clicks Connect themselves.

### stdio

The Inspector stdio form fields are not reliably injectable in v1. Instead:

- Show a modal or inline command box with the constructed launch command
- Provide a one-click copy button
- User runs the command in terminal manually

Constructed command format:

```
npx @modelcontextprotocol/inspector <command> <args>
```

### DOM Selector Strategy

Inspector DOM selectors are not guaranteed to be stable across upstream updates. To reduce breakage risk:

- Prefer attribute-based selectors (`[placeholder="..."]`, `[data-testid="..."]`) over class-based selectors
- All selectors are defined in a single `selectors.ts` file, not scattered across the codebase
- If a selector fails to find its target, the extension shows an inline warning: "Could not fill form — Inspector UI may have changed. Please fill manually." and falls back to displaying the values as copyable text

---

## Export

Triggered by the Export button in the Side Panel toolbar.

Behavior:

- Serializes all bookmarks from `chrome.storage.local` to JSON
- Triggers a browser file download
- Filename: `mcp-bookmarks-YYYY-MM-DD.json`

Export format:

```json
{
  "version": 1,
  "exportedAt": "2026-03-28T00:00:00.000Z",
  "bookmarks": [ /* Bookmark[] */ ]
}
```

`headerValue` is included in the export as plaintext. The user is responsible for securing the exported file.

---

## Import

Triggered by the Import button in the Side Panel toolbar.

Behavior:

1. Opens a native file picker filtered to `.json`
2. Reads and parses the file
3. Validates structure: must have `version: 1` and `bookmarks` array
4. Deduplication: bookmarks with the same `id` as an existing bookmark are skipped. Bookmarks with new `id` values are appended. No merging or overwriting.
5. Shows a result summary: "Imported N bookmarks, skipped M duplicates."
6. On parse error or schema mismatch: "Invalid file format."

---

## Content Script

The content script activates only when the current URL matches `http://localhost:6274/*`.

It no longer renders any page UI. Its responsibilities are:

- listen for `Load` messages from the Side Panel
- switch the Inspector transport selector
- fill URL / header inputs
- return success or warning payloads to the Side Panel

---

## Tech Stack (recommended)

| Concern | Choice |
|---|---|
| Framework | React + Vite (CRXJS or WXT for extension bundling) |
| Language | TypeScript |
| Storage | `chrome.storage.local` via a thin wrapper |
| Styling | Tailwind CSS |
| ID generation | `crypto.randomUUID()` (no extra dependency) |
| Linting | ESLint + Prettier |

WXT (`wxt.dev`) is preferred over CRXJS for Vite — more actively maintained, better HMR support for extension development.

---

## File Structure

```
/
├── src/
│   ├── content/
│   │   ├── selectors.ts       # all Inspector DOM selectors in one place
│   │   └── filler.ts          # form-filling logic
│   ├── components/
│   │   ├── BookmarkManager.tsx
│   │   └── BookmarkForm.tsx
│   ├── shared/
│   │   ├── storage.ts         # chrome.storage.local wrapper
│   │   ├── types.ts           # Bookmark, StorageSchema types
│   │   ├── importExport.ts    # export/import logic
│   │   └── messages.ts        # side panel <-> content script messages
├── entrypoints/
│   ├── background.ts
│   ├── inspector.content.tsx
│   └── sidepanel/
│       ├── index.html
│       └── main.tsx
├── public/
├── wxt.config.ts
└── tsconfig.json
```

---

## Non-Goals (v1)

- Sync across devices (`chrome.storage.sync` is out of scope)
- Encrypting `headerValue` at rest
- Multiple headers per bookmark
- Auto-clicking Connect after form fill
- Supporting Inspector instances on ports other than 6274
- Firefox support
