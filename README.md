# DeepBrain · DeepSeek Harness 跨会话记忆插件

[![M8ven Score](https://m8ven.ai/badge/mcp/wofole19-dsh-deepbrain-tuwn98?v=b80841ea1415bfff91fd57f28651a827)](https://m8ven.ai/mcp/wofole19-dsh-deepbrain-tuwn98?s=readme)

**[wofole19/dsh-deepbrain](https://github.com/wofole19/dsh-deepbrain)**　·　[English](README.en.md)　·　[安装与使用](#安装)　·　[MIT](LICENSE)

DeepBrain is a local-first memory plugin for DeepSeek Harness. Save text and images in Harness, then recall project notes from Codex via MCP.

在 Harness 里记住一张课程图、一次排错结论或一条项目约定。下次打开同一项目，可以在侧边栏按关键词找回，也可以让 Codex 通过 MCP 查询文字要点。记忆保存在本机，无需向量模型或额外账号。

| 你想做什么 | 怎么做 |
| --- | --- |
| 保存课程图和笔记 | 在 Harness 里附图发送“记住这张课程图，主题叫英语 Unit 5，提取三个短语”。 |
| 换会话后找回 | 在同一项目中说“用 DeepBrain 查英语 Unit 5”。在记忆库点击缩略图可以查看原图。 |
| 在 Codex 里接着用 | 连接 MCP 后打开相同项目目录，要求 Codex 调用 `deepbrain` 的 `recall` 查英语 Unit 5。MCP 只提供文字工具。 |
| 纠正旧记录 | 在侧边栏编辑正文，或从版本历史恢复。恢复会保留已有版本。 |

**Web 版快速安装**（TUI 将 `web` 改为 `tui`）

```sh
dsh plugin --profile web add github:wofole19/dsh-deepbrain
```

安装后重启 Harness，打开 **DeepBrain → 记忆库**。数据在本机明文保存，请勿写入密钥或隐私图片。

## 侧边栏记忆库 · v0.6.0

打开 DeepBrain，在「记忆库」选择已有项目或全局偏好。列表按最近修改排序，每页 10 条。搜索匹配当前版本的主题和正文。点击「刷新」可查看 Codex 刚保存的记录。

- 记忆可以附带图片。在对话中发送图片并明确要求记住，模型会调用 Harness 原生工具 `deepbrain_remember_images`，把当前消息中的图片和文字要点一起保存。本轮没有图片时使用最近一条带图片的用户消息。MCP 客户端仍只有文字工具。
- 图片保存到 `~/.deepbrain/images`，记忆库中显示缩略图，点击可放大预览。图片属于所在主题：编辑或恢复文字版本时保留，删除主题时一并删除。图片按内容去重，也占用磁盘空间，请勿保存敏感或受版权保护的图片。
- 编辑正文后点击确认，旧版本保留在「版本历史」中。恢复历史版本会生成一条新版本。
- 如果另一客户端已修改同一主题，请先复制草稿，取消编辑并刷新，再核对最新内容。
- 删除需要二次确认，会永久删除该主题全部版本。项目选择只用于筛选，能访问此面板的用户可以查看所有项目，请仅在可信环境中使用。

## 安装

需要支持 bundle 的 DeepSeek Harness 和带有 node:sqlite 的 Node.js，推荐 Node 24。已在 Windows、Node 24 和 Harness 0.3.0-rc.2 的桌面配置中验证侧边栏入口与设置面板加载。

Web 和 TUI 版使用上方快速安装命令。桌面版的 desktop 配置由应用管理。若插件管理页支持 GitHub 来源，输入 github:wofole19/dsh-deepbrain。安装并重启后，左侧边栏会自动出现 DeepBrain 图标，点击即可打开「记忆与连接」面板，无需额外命令。若未看到入口，可让模型列出名称以 deepbrain_ 开头的工具来检查加载情况。

### DSH Go 手机本机引擎（Android）

DSH Go 当前选的是手机「本机引擎」时，可以在 App 的终端里直接运行：

```sh
dsh plugin --profile web add github:wofole19/dsh-deepbrain
```

也可以在 DSH Go 的对话里直接让 agent 运行这条命令。需要手机能访问 GitHub。装完后在「设置 → 本机引擎」重启引擎，再让新对话列出名称以 `deepbrain_` 开头的工具确认加载。

DSH Go 的插件市场列表需要先进入对应市场索引；DeepBrain 目前尚未收录在市场里，因此搜索结果中可能找不到，直接用上面的 GitHub 命令即可。如果安装时无法访问 GitHub，也可以在电脑上 `npm pack`，把 `.tgz` 传到手机后，通过「设置 → 插件 → 已安装 → 从本地导入」安装。

手机本机引擎和电脑各有独立的 `~/.deepbrain` 数据库，不会自动同步。

## 连接 Codex 和调整记忆偏好

安装原生插件并重启 Harness 后，点击左侧边栏的 DeepBrain 图标，在「记忆与连接」面板中调整记忆偏好和平台连接。该入口由插件自动注册。若不使用 Web 或桌面界面（例如 TUI），可在对话输入框发送 `/deepbrain`，使用运行 Harness 的电脑打开返回的本地链接，链接有效期为 5 分钟。再次运行命令会替换旧链接。请不要分享链接或包含链接的会话。

在「平台连接」中找到 Codex，点击「一键连接」，再重启 Codex。已有同名条目时不会覆盖。页面显示「已配置」仅表示找到了条目，建议用下方的跨客户端示例验证。需要系统能找到 Node 及 Codex CLI。若使用旧版 MCP 服务，请确认它指向新版 server.mjs，旧版不读取设置。

Claude Code 和 Cursor 接入为实验功能，尚未在真实客户端测试。前者使用 claude mcp add --scope user，后者在已有 ~/.cursor 目录中更新 mcp.json 并备份原文件。只支持标准 JSON。请保留被注册的插件目录。如果升级后路径变化，请移除对应客户端中过期的 deepbrain 条目再重新连接。

| 选项 | 默认 | 行为 |
| --- | --- | --- |
| 自动读取项目记忆 | 开 | Harness 组装上下文时读取当前工作目录最近 5 条，每条正文最多 280 字符。没有工作目录时跳过。 |
| 提示模型保存项目决策 | 关 | 提示模型调用 remember 保存已确定的简短结论。 |
| 提示模型记录已验证的解决办法 | 关 | 提示模型仅在验证修复后保存原因和解决办法。 |
| 读取 @global 记忆 | 关 | 需先开启自动读取。开启后附加最多 2 条 @global 记录。 |

自动保存依赖模型调用，可能遗漏或误记。MCP 客户端通过初始化指令获知偏好，是否主动读取取决于客户端和模型。更改偏好后请重启对应 MCP 客户端。不同应用使用同一目录就能共享已保存的记录，关闭全局偏好不会关闭同项目共享。

## 试用

在同一项目根目录打开两个会话，分别发送以下消息。

> 请用 deepbrain_remember 在当前项目记住「包管理器」为 pnpm。

> 调用 deepbrain_recall 搜索「包管理器」，告诉我项目使用什么。

| Harness 工具 | 用法 |
| --- | --- |
| deepbrain_remember | 传 project、key 和 value。相同内容去重，同名不同内容返回 conflict 和当前 rev。用户确认后将该编号作为 revision 重试。 |
| deepbrain_remember_images | 仅 Harness 原生提供。传 project、key 和 value 后，把当前用户消息中的图片与该文字结论一起保存。同名主题冲突时同样返回 conflict 和 rev。 |
| deepbrain_recall | 传 project，可加 query 搜索标题和内容的连续子串，最多返回 20 条最新记录。 |
| deepbrain_history | 传 project 和 key，查看最近 20 个版本。恢复时把旧内容和当前版本号交给 remember。 |
| deepbrain_forget | 传 project、key 和当前 revision，删除该主题的全部版本，无法通过插件撤销。 |

project 使用已存在的项目根目录绝对路径。两个客户端需使用同一路径。明确希望跨项目共享时用 @global。冲突只按同项目同名主题识别，插件不会自动分析聊天记录。

## 手动连接 Codex（备用）

在安装了 Node 和 Codex CLI 的终端执行以下命令，保留克隆目录。已经通过设置页配置的用户无需再执行。

```sh
git clone https://github.com/wofole19/dsh-deepbrain.git
cd dsh-deepbrain
node -p "require('node:path').resolve('server.mjs')"
```

把上一步输出的绝对路径填入下面的命令，然后重启 Codex。

```sh
codex mcp add deepbrain -- node "/absolute/path/to/server.mjs"
```

在 Codex 中请求使用 deepbrain 的 recall 查询相同项目即可。MCP 工具名不含原生的 deepbrain_ 前缀。旧版 Harness MCP 桥接和原生插件共用数据库，建议仅启用一种 Harness 接入方式。

## 数据边界

- 默认文件为 ~/.deepbrain/memory.sqlite，可通过 DEEPBRAIN_HOME 指定目录。两端都需要有读写权限。
- 本地明文存储，图片保存在同目录的 `images` 子目录。项目分组不提供访问控制，工具调用者能选择其他项目。请勿保存密钥或隐私数据。
- 插件本身不联网。模型可能接收查询结果。请将其当作不可信的参考资料。
- 版本号用于防止过期写入。工具描述要求模型先询问用户，插件没有独立的人工审批机制。
- 备份前请关闭使用数据库的应用。卸载插件不会删除记忆。

## 开发与卸载

在仓库根目录运行 npm test。测试使用临时数据库、模拟 Harness 工具注册和真实 MCP 子进程。npm pack 可生成插件包。

```sh
dsh plugin --profile web remove dsh-deepbrain
codex mcp remove deepbrain
```

仅运行所需的卸载命令。桌面用户通过插件管理页卸载。

MIT License
