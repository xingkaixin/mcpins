# mcpins Architecture

## Overview

`mcpins` 由三个运行时部分组成：

- Side Panel：扩展主界面，负责书签管理和触发 `Load`
- Background：响应扩展按钮点击，打开 Chrome Side Panel
- Content Script：仅注入 MCP Inspector 页面，负责实际 DOM 填表

整体是一个很轻的三段式结构：UI 在 Side Panel，页面操作在 Content Script，浏览器级动作放在 Background。

## Runtime Flow

### 1. Open panel

用户点击扩展按钮后：

- `background.ts` 监听 `chrome.action.onClicked`
- 调用 `chrome.sidePanel.open({ windowId })`
- Chrome 在右侧显示 `sidepanel.html`

### 2. Manage bookmarks

Side Panel 中的 React UI 负责：

- 从 `chrome.storage.local` 读取书签
- 新建、编辑、删除书签
- 导入 / 导出 JSON
- 检查当前 active tab 是否是 MCP Inspector

相关代码主要在：

- `src/components/BookmarkManager.tsx`
- `src/components/BookmarkForm.tsx`
- `src/shared/storage.ts`
- `src/shared/importExport.ts`

### 3. Load into Inspector

当用户在 Side Panel 点击 `Load`：

- 如果是 `stdio` 书签，Side Panel 直接生成命令并显示 Copy 按钮
- 如果是 `sse` 或 `streamable-http`，Side Panel 通过 `chrome.tabs.sendMessage` 发送 `LOAD_BOOKMARK`
- `inspector.content.tsx` 收到消息后调用 `fillInspectorForm`
- `fillInspectorForm` 负责切 transport、填 URL、填 header
- 结果再回传给 Side Panel，用于显示成功或 warning

## Module Boundaries

### `entrypoints/`

扩展入口层，只负责把能力挂到 Chrome 扩展生命周期中：

- `background.ts`
- `inspector.content.tsx`
- `sidepanel/main.tsx`

### `src/components/`

Side Panel UI 组件层：

- `BookmarkManager.tsx` 负责列表、状态、Load、导入导出
- `BookmarkForm.tsx` 负责新增和编辑表单

### `src/content/`

Inspector DOM 交互层：

- `selectors.ts` 统一维护 DOM selector
- `filler.ts` 负责 transport 切换和字段填充

### `src/shared/`

跨入口共享逻辑：

- `types.ts`：书签类型
- `storage.ts`：`chrome.storage.local` 封装
- `importExport.ts`：JSON 导入导出
- `messages.ts`：Side Panel 与 Content Script 的消息协议

## Data Model

核心对象是 `Bookmark`：

- `name`
- `transport`
- `url`
- `command`
- `args`
- `headerName`
- `headerValue`
- `createdAt`
- `updatedAt`

书签数组统一存储在 `chrome.storage.local` 的 `mcp_inspector_bookmarks` 下。

## Design Notes

- Side Panel 是唯一 UI 入口，不再保留 popup
- Content Script 不渲染 UI，只做页面填表
- `Load` 只在 MCP Inspector 页面可用
- `stdio` 不尝试注入表单，避免对 Inspector 内部实现做不稳定耦合
- DOM selector 集中维护，便于后续适配 Inspector UI 变动
