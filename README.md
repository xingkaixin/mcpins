# mcpins

![MCPins](public/icon-128.png)

`mcpins` 是一个面向 MCP Inspector 的 Chrome 扩展，用来保存、管理和回填常用连接配置。

当前版本基于 Chrome Side Panel：点击扩展按钮后，会在浏览器右侧打开侧栏；在 `http://localhost:6274/*` 页面上，可以把书签内容直接 `Load` 到 Inspector 表单中。

## 功能

- 保存连接书签到 `chrome.storage.local`
- 新建、编辑、删除书签
- 导入 / 导出 JSON
- 在 MCP Inspector 页面加载 `sse` / `streamable-http` 书签到表单
- 为 `stdio` 书签生成启动命令并支持复制

## 技术栈

- WXT
- React
- TypeScript
- Tailwind CSS

## 本地开发

```bash
pnpm install
pnpm run dev
```

## 构建

```bash
pnpm run typecheck
pnpm run build
```

构建产物输出到 `dist/chrome-mv3`。

## 目录说明

- `entrypoints/`: WXT 扩展入口，包含 background、content script 和 side panel 页面
- `src/components/`: Side Panel UI 组件
- `src/content/`: Inspector DOM selector 与填表逻辑
- `src/shared/`: 类型、storage、导入导出、消息协议
- `docs/`: 规格和架构文档

## 使用方式

1. 在 Chrome 扩展页加载 `dist/chrome-mv3`
2. 打开 MCP Inspector 页面，例如 `http://localhost:6274/`
3. 点击扩展按钮，打开右侧 Side Panel
4. 新建或导入书签
5. 点击目标书签的 `Load`

如果当前页面不是 MCP Inspector，Side Panel 仍可管理书签，但不会执行表单回填。

## 文档

- 规格文档：[docs/mcp-inspector-bookmarks-spec.md](docs/mcp-inspector-bookmarks-spec.md)
- 架构文档：[docs/architecture.md](docs/architecture.md)

## License

MIT. See [LICENSE](LICENSE).
