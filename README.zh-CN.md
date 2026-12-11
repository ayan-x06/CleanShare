# CleanShare

**在浏览器本地清理 AI 对话记录，优先保护隐私。**

语言：简体中文 · [English](README.md) · [اردو](README.ur.md) · [Русский](README.ru.md)

CleanShare 帮助你检查 AI 对话记录中可能包含的敏感信息，选择要遮盖的内容，预览清理后的副本并下载。原始文件只读，不会被修改。

## 功能

- 通过文件选择器或拖放导入 `.txt` 和 `.md` 文件（最大 2 MiB）。
- 检查常见 API 密钥和令牌、电子邮件地址、电话号码，以及 Windows 或 Unix 风格的本地路径。
- 逐项检查匹配结果，并选择遮盖或保留。
- 添加自定义短语，用于查找姓名、项目名称或其他对话中特有的信息。
- 对重复值使用一致的占位符，例如 `[EMAIL_1]`。
- 下载前预览清理后的文本，并另存为 `.clean.txt` 或 `.clean.md`。
- 重新开始会清除页面中的对话内容和检查状态。

## 试用

在此文件夹中打开终端，运行以下命令启动开发版：

```powershell
npm install
npm run dev
```

打开 Vite 显示的本地地址。构建应用并运行测试：

```powershell
npm run build
npm test
```

构建成功后，可以直接打开独立文件 `CleanShare.html`。构建也会生成独立的 `dist/index.html`。根目录中的 `index.html` 是 Vite 开发入口，请使用 `npm run dev` 查看。

项目提供的 `cleanshare-test-sample.txt` 只包含虚构示例。添加自定义短语 `Project Juniper`，即可测试自定义遮盖。

## 代码结构

- `src/lib/importers.ts` 检查文件大小和支持的格式；以后可在此扩展其他纯文本导入格式。
- `src/lib/detection.ts` 查找候选信息并处理重叠匹配。
- `src/lib/redaction.ts` 只替换已选中的匹配，并为重复值保持占位符一致。
- `src/lib/download.ts` 创建单独的下载文件，并撤销临时对象 URL。
- `src/App.tsx` 管理检查流程。导入文本会作为文本安全显示，不会作为 HTML 执行。
- `scripts/make-standalone.mjs` 将生产版 JavaScript 和 CSS 内嵌到独立 HTML 文件中。

## 隐私

读取、检测、遮盖和预览都在浏览器中完成。CleanShare 不使用后端、账号、AI 调用、分析、遥测、云同步或持久化的对话存储。对话内容只保存在页面内存中，直到你清除内容或关闭页面；应用不会把内容写入日志或摘要。

个人资料图片随应用本地打包。CleanShare 不会在后台发起网络请求；只有点击 GitHub 个人主页卡片时，浏览器才会打开 GitHub。

## 检测限制

模式检测只能作为初步辅助，并不能保证安全。它可能漏掉不常见的凭据、姓名、地址或其他依赖上下文的信息，也可能把无害文本误判为敏感内容。分享前请检查每项匹配和清理后的预览。CleanShare 不会声称对话记录一定安全。

## 支持的文件

目前只支持不超过 2 MiB 的 `.txt` 和 `.md` 文件。本版本不包含 ChatGPT 或 Claude 专属导入，也不支持其他文件格式。

## 开发

运行时依赖为 React 和 React DOM。开发、构建和测试使用 Vite、TypeScript 和 Vitest。应用不会加载远程字体、脚本、图片或样式。

漏洞报告请参阅 [SECURITY.md](SECURITY.md)，MIT 许可请参阅 [LICENSE](LICENSE)。

© 2026 ayan-x06