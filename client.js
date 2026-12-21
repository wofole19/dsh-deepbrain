window.__ModuleLoader__.load({
  id: "dsh-deepbrain",
  factory(require) {
    const React = require("react");
    const h = React.createElement;
    const { useEffect, useState } = React;

    const NS = "dsh-deepbrain";
    const PANEL_ID = "deepbrain";
    const PREF_KEYS = ["recall", "save", "lessons", "global"];
    const PLATFORM_IDS = ["codex", "claude", "cursor"];
    const PLATFORM_LABELS = {
      codex: "Codex",
      claude: "Claude Code",
      cursor: "Cursor",
    };
    const STATUS_KEYS = {
      configured: "status.configured",
      unconfigured: "status.unconfigured",
      "no-node": "status.no-node",
      "no-cli": "status.no-cli",
      disabled: "status.disabled",
      "check-failed": "status.check-failed",
      "missing-dir": "status.missing-dir",
    };
    const HELP_KEYS = {
      unconfigured: "help.unconfigured",
      "no-node": "help.no-node",
      "no-cli": "help.no-cli",
      disabled: "help.disabled",
      "check-failed": "help.check-failed",
      "missing-dir": "help.missing-dir",
    };

    const dict = {
      en: {
        "sidebar.label": "DeepBrain",
        title: "Memory & connections",
        subtitle:
          "Keep project memory across sessions and share the local store with Codex and other clients.",
        "library.title": "Memory library",
        "library.choose": "Choose a project",
        "library.global": "Global preferences",
        "library.search": "Search topics and content",
        "library.empty": "No memories found",
        "library.refresh": "Refresh",
        "library.prev": "Previous",
        "library.next": "Next",
        "library.history": "Version history",
        "library.edit": "Edit",
        "library.restore": "Restore",
        "library.delete": "Delete",
        "library.confirm": "Confirm",
        "library.cancel": "Cancel",
        "library.back": "Back",
        "library.current": "Current",
        "library.restorePrompt":
          "Save this version as the latest and keep the history?",
        "library.deletePrompt":
          "Permanently delete this topic and all versions? This cannot be undone.",
        "library.failed":
          "Could not complete this action. Refresh and try again.",
        "library.conflict":
          "The record changed. Copy any draft, cancel and refresh.",
        "library.deleted": "All versions deleted",
        "library.saved": "Memory saved",
        "library.close": "Close preview",
        "preferences.title": "Memory preferences",
        "pref.recall.label": "Read project memory automatically",
        "pref.recall.hint":
          "Reads the 5 latest entries for the current project when context is assembled, up to 280 characters each.",
        "pref.save.label": "Ask the model to save project decisions",
        "pref.save.hint":
          "Asks the model to save a short note once a decision is settled.",
        "pref.lessons.label": "Ask the model to save verified fixes",
        "pref.lessons.hint":
          "Asks the model to record a cause and fix only after the fix has been verified.",
        "pref.global.label": "Read @global memory",
        "pref.global.hint":
          "Requires automatic reading; then includes up to 2 cross-project entries.",
        "platforms.title": "Platform connections",
        "platforms.loaded": "Plugin loaded",
        "status.configured": "Configured",
        "status.unconfigured": "Not configured",
        "status.no-node": "Node not found",
        "status.no-cli": "CLI not found",
        "status.disabled": "Disabled",
        "status.check-failed": "Check failed",
        "status.missing-dir": "Config directory not found",
        "action.connect": "Connect",
        "action.checking": "Checking…",
        "action.connecting": "Connecting…",
        "action.retry": "Retry",
        "action.recheck": "Recheck",
        "help.unconfigured":
          "Connect writes an MCP entry for the current user.",
        "help.no-node":
          "Install Node.js and make sure it is on PATH, then recheck.",
        "help.no-cli": "Install the CLI, then recheck.",
        "help.disabled": "Enable the MCP entry in Codex, then recheck.",
        "help.check-failed": "Check failed. Try again.",
        "help.missing-dir":
          "Create the ~/.cursor config directory, then recheck.",
        "notes.title": "Notes",
        "note.platform":
          "Connecting registers a DeepBrain MCP server in the current user's client. Configured only means a matching entry exists. Restart the corresponding MCP client (Codex, Claude Code, or Cursor) after connecting or changing preferences. Claude Code and Cursor are experimental.",
        "note.safety":
          "Automatic saves depend on the model and can miss or misremember. Entries are stored in plain text on this machine and sent to the model when recalled. Turning reading off does not delete existing entries.",
        "error.connect": "Could not reach the DeepBrain service.",
        "error.action": "Something went wrong. Try again.",
        loading: "Loading…",
      },
      zh: {
        "sidebar.label": "DeepBrain",
        title: "记忆与连接",
        subtitle: "跨会话保存项目记忆，并与 Codex 等客户端共享本地记忆库。",
        "library.title": "记忆库",
        "library.choose": "选择项目",
        "library.global": "全局偏好",
        "library.search": "搜索主题或正文",
        "library.empty": "暂无记忆",
        "library.refresh": "刷新",
        "library.prev": "上一页",
        "library.next": "下一页",
        "library.history": "版本历史",
        "library.edit": "编辑",
        "library.restore": "恢复此版",
        "library.delete": "删除",
        "library.confirm": "确认",
        "library.cancel": "取消",
        "library.back": "返回列表",
        "library.current": "当前版本",
        "library.restorePrompt": "将此版本保存为最新版本，保留原历史？",
        "library.deletePrompt": "将永久删除此主题和全部历史版本，无法撤销。",
        "library.failed": "操作失败，请刷新后重试。",
        "library.conflict": "记录已发生变化，请复制未保存的内容，取消后刷新。",
        "library.deleted": "已删除全部版本",
        "library.saved": "记忆已保存",
        "library.close": "关闭预览",
        "preferences.title": "记忆偏好",
        "pref.recall.label": "自动读取项目记忆",
        "pref.recall.hint":
          "组装上下文时读取当前项目最近 5 条，每条最多 280 字符。",
        "pref.save.label": "提示模型保存项目决策",
        "pref.save.hint": "结论确定后提示模型主动保存简短记录。",
        "pref.lessons.label": "提示模型记录已验证的解决办法",
        "pref.lessons.hint": "仅在修复验证后提示模型记录原因和解决办法。",
        "pref.global.label": "读取 @global 记忆",
        "pref.global.hint": "需先开启自动读取；开启后附加最多 2 条跨项目记录。",
        "platforms.title": "平台连接",
        "platforms.loaded": "插件已加载",
        "status.configured": "已配置",
        "status.unconfigured": "未配置",
        "status.no-node": "未找到 Node",
        "status.no-cli": "未找到 CLI",
        "status.disabled": "已禁用",
        "status.check-failed": "检测失败",
        "status.missing-dir": "未找到配置目录",
        "action.connect": "一键连接",
        "action.checking": "正在检查…",
        "action.connecting": "正在连接…",
        "action.retry": "重试",
        "action.recheck": "重新检测",
        "help.unconfigured": "点击一键连接，为当前用户写入 MCP 配置。",
        "help.no-node": "安装 Node.js 并确保它在 PATH 中，然后重新检测。",
        "help.no-cli": "安装对应的 CLI 后重新检测。",
        "help.disabled": "请在 Codex 中启用该 MCP 入口，然后重新检测。",
        "help.check-failed": "检测失败，请重试。",
        "help.missing-dir": "创建 ~/.cursor 配置目录后重新检测。",
        "notes.title": "说明",
        "note.platform":
          "连接会在当前用户的客户端中注册 DeepBrain MCP 服务。已配置仅表示存在同名条目。连接后或更改偏好后，请重启对应的 MCP 客户端。Claude Code 和 Cursor 为实验功能。",
        "note.safety":
          "自动保存由模型执行，可能遗漏或误记。内容以明文保存在本机，召回时会随对话发送给模型。关闭读取不会删除已有内容。",
        "error.connect": "无法连接 DeepBrain 服务。",
        "error.action": "操作失败，请重试。",
        loading: "正在读取…",
      },
    };

    const css = `
.db-library {padding-bottom:16px;display:grid;gap:12px;grid-template-columns:minmax(0,1fr);overflow-wrap:anywhere}
.db-library .db-line{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.db-library :is(select,input,textarea){font:inherit;color:inherit;background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l2,currentColor);border-radius:9px;padding:9px;width:100%;min-width:0}
.db-library select{flex:1;max-width:100%}
.db-library article{display:grid;gap:8px;grid-template-columns:minmax(0,1fr);padding-top:14px;border-top:1px solid var(--dsw-alias-border-l2,currentColor)}
.db-library p{margin:0;white-space:pre-wrap;line-height:1.6;font-size:14px}
.db-library small{color:var(--dsw-alias-label-secondary)}
.db-library .db-warning{color:var(--dsw-alias-label-primary);font-weight:600}
.db-library .db-images{display:flex;flex-wrap:wrap;gap:8px}
.db-library .db-image-button{padding:0;width:96px;height:72px;overflow:hidden;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-2);cursor:pointer}
.db-library .db-image-button:hover{border-color:var(--dsw-alias-border-l3,var(--dsw-alias-border-l2))}
.db-library .db-image-button:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.db-library .db-image-button img{display:block;width:100%;height:100%;object-fit:cover}
.db-library .db-image-preview{display:flex;flex-direction:column;align-items:flex-start;gap:8px}
.db-library .db-image-preview img{display:block;max-width:100%;max-height:70vh;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-base)}
.db-library .db-image-state{display:flex;align-items:center;justify-content:center;width:100%;height:100%;color:var(--dsw-alias-label-secondary);font-size:12px}

.db-page {
  box-sizing: border-box;
  height: 100%;
  overflow-y: auto;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
}
.db-page *, .db-page *::before, .db-page *::after { box-sizing: border-box; }
.db-shell {
  display: flex;
  flex-direction: column;
  gap: 24px;
  width: 100%;
  max-width: 800px;
  margin: 0 auto;
  padding: 28px clamp(20px, 4vw, 48px) 48px;
}
.db-header { display: flex; flex-direction: column; gap: 4px; padding: 4px 2px 0; }
.db-header h1 {
  margin: 0;
  font-size: 20px;
  line-height: 28px;
  font-weight: 500;
}
.db-subtitle {
  margin: 0;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-secondary);
}
.db-card {
  padding: 14px 20px 2px;
  border: 1px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l2));
  border-radius: var(--dsw-radius-xl, 14px);
  background: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-1));
}
.db-card h2 {
  margin: 0;
  padding: 2px 0 4px;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.4;
}
.db-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 12px 0;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
}
.db-copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.db-label { font-size: 13px; font-weight: 500; line-height: 1.5; }
.db-hint { font-size: 12px; line-height: 1.55; color: var(--dsw-alias-label-tertiary); }
.db-inline-error {
  font-size: 12px;
  line-height: 1.55;
  color: var(--dsw-alias-state-error-primary);
}
.db-actions { display: flex; align-items: center; gap: 8px; flex: 0 0 auto; }
.db-status {
  font-size: 12px;
  line-height: 1.5;
  color: var(--dsw-alias-label-secondary);
  white-space: nowrap;
}
.db-status[data-status="configured"] { color: var(--dsw-alias-state-success-primary); }
.db-status[data-status="check-failed"] { color: var(--dsw-alias-state-error-primary); }
.db-status[data-status="disabled"],
.db-status[data-status="no-node"],
.db-status[data-status="no-cli"],
.db-status[data-status="missing-dir"] {
  color: var(--dsw-alias-state-warn-primary);
}
.db-badge {
  padding: 3px 9px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 999px;
  corner-shape: round;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 1.4;
  white-space: nowrap;
}
.db-button {
  appearance: none;
  flex: 0 0 auto;
  padding: 6px 12px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-label-primary-foreground);
  font: inherit;
  font-size: 12.5px;
  line-height: 1.4;
  white-space: nowrap;
  cursor: pointer;
}
.db-button-quiet {
  border-color: var(--dsw-alias-border-l2);
  background: transparent;
  color: var(--dsw-alias-label-primary);
}
@media (hover: hover) {
  .db-button:hover:not(:disabled) {
    background: var(--dsw-alias-button-primary-hover, var(--dsw-alias-brand-primary));
  }
  .db-button-quiet:hover:not(:disabled) {
    background: var(--dsw-alias-bg-layer-2);
  }
}
.db-button:disabled { cursor: default; opacity: 0.55; }
.db-button:focus-visible, .db-switch:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 2px;
}
.db-switch {
  box-sizing: border-box;
  position: relative;
  flex: 0 0 auto;
  width: 36px;
  height: 20px;
  padding: 2px;
  border: 0;
  border-radius: 999px;
  corner-shape: round;
  background: var(--dsw-alias-border-l3);
  cursor: pointer;
}
.db-switch[aria-checked="true"] { background: var(--dsw-alias-brand-primary); }
.db-switch:disabled { cursor: default; opacity: 0.5; }
.db-thumb {
  display: block;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  corner-shape: round;
  background: var(--dsw-alias-label-primary-foreground);
  transition: transform 120ms ease;
}
.db-switch[aria-checked="false"] .db-thumb { background: var(--dsw-alias-switch-thumb); }
.db-switch[aria-checked="true"] .db-thumb { transform: translateX(16px); }
.db-notes { padding: 14px 20px; }
.db-notes p {
  margin: 6px 0 0;
  font-size: 12px;
  line-height: 1.6;
  color: var(--dsw-alias-label-secondary);
}
.db-notes p:first-of-type { margin-top: 2px; }
.db-error {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
  padding: 16px 20px;
}
.db-error p {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
  line-height: 1.6;
}
.db-loading {
  padding: 16px 20px;
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
}
@media (max-width: 560px) {
  .db-shell { padding-inline: 16px; }
  .db-row { align-items: flex-start; gap: 14px; }
  .db-actions { flex-direction: column; align-items: flex-end; gap: 6px; }
}
`;

    function api(path, body) {
      return fetch("api/deepbrain/" + path, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-deepbrain": "sidebar",
        },
        body: JSON.stringify(body ?? {}),
      }).then(async (response) => {
        if (!response.ok) throw new Error("HTTP " + response.status);
        const data = await response.json();
        if (!data || data.ok !== true) throw new Error("request failed");
        return data.value;
      });
    }

    function imageBlob(id) {
      return fetch("api/deepbrain/image", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-deepbrain": "sidebar",
        },
        body: JSON.stringify({ id }),
      }).then((response) => {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.blob();
      });
    }

    function Picture({ image, alt }) {
      const [url, setUrl] = useState(null);
      const [failed, setFailed] = useState(false);
      useEffect(() => {
        let live = true;
        let objectUrl;
        setUrl(null);
        setFailed(false);
        imageBlob(image.id)
          .then((blob) => {
            if (!live) return;
            objectUrl = URL.createObjectURL(blob);
            setUrl(objectUrl);
          })
          .catch(() => {
            if (live) setFailed(true);
          });
        return () => {
          live = false;
          if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
      }, [image.id]);
      if (failed)
        return h("span", { className: "db-image-state" }, "!");
      if (!url)
        return h(
          "span",
          { className: "db-image-state", "aria-hidden": true },
          "…",
        );
      return h("img", { src: url, alt: alt ?? image.name });
    }

    function initialPlatforms() {
      return Object.fromEntries(
        PLATFORM_IDS.map((id) => [
          id,
          { status: null, busy: true, op: "check" },
        ]),
      );
    }

    function Icon({ size = 20 }) {
      return h(
        "svg",
        {
          width: size,
          height: size,
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 1.5,
          strokeLinecap: "round",
          strokeLinejoin: "round",
          "aria-hidden": true,
          style: { display: "block" },
        },
        h("path", {
          d: "M12 5.2a2.6 2.6 0 0 0-4.8-1.5A2.9 2.9 0 0 0 4.9 6.6a3 3 0 0 0-1.2 5A3 3 0 0 0 5.9 16a3.1 3.1 0 0 0 5 1.3c.6.4 1.1.6 1.1.6V5.2Z",
        }),
        h("path", {
          d: "M12 5.2a2.6 2.6 0 0 1 4.8-1.5 2.9 2.9 0 0 1 2.3 2.9 3 3 0 0 1 1.2 5A3 3 0 0 1 18.1 16a3.1 3.1 0 0 1-5 1.3c-.6.4-1.1.6-1.1.6V5.2Z",
        }),
        h("path", {
          d: "M8.1 9.8c.8.3 1.5.3 2.1-.1M15.9 9.8c-.8.3-1.5.3-2.1-.1",
        }),
      );
    }

    function statusLabel(t, status) {
      if (!status) return null;
      const key = STATUS_KEYS[status];
      return key ? t(key) : status;
    }

    function Library({ t }) {
      const [projects, setProjects] = useState([]),
        [project, setProject] = useState("");
      const [query, setQuery] = useState(""),
        [page, setPage] = useState(0);
      const [history, setHistory] = useState(null),
        [data, setData] = useState(null);
      const [draft, setDraft] = useState(null),
        [notice, setNotice] = useState(""),
        [busy, setBusy] = useState(false);
      const [refresh, setRefresh] = useState(0);
      const [preview, setPreview] = useState(null);
      const msg = (k) => t("library." + k);
      const button = (k, fn, disabled = false, primary = false) =>
        h(
          "button",
          {
            type: "button",
            className: "db-button" + (primary ? "" : " db-button-quiet"),
            disabled: disabled || busy,
            onClick: fn,
          },
          msg(k),
        );
      useEffect(() => {
        let live = true;
        api("library", { op: "projects" })
          .then((p) => {
            if (live) {
              setProjects(p);
              if (!p.includes(project)) setProject("");
            }
          })
          .catch(() => {
            if (live) setNotice("failed");
          });
        return () => {
          live = false;
        };
      }, [refresh]);
      useEffect(() => {
        let live = true;
        setData(null);
        if (!project) return;
        const timer = setTimeout(
          () =>
            api("library", {
              op: history ? "history" : "list",
              project,
              key: history?.key,
              page,
              query,
            })
              .then((v) => {
                if (live) setData(v);
              })
              .catch(() => {
                if (live) {
                  setNotice("failed");
                  setData({ rows: [] });
                }
              }),
          150,
        );
        return () => {
          live = false;
          clearTimeout(timer);
        };
      }, [project, query, history, page, refresh]);
      function reset() {
        setPage(0);
        setHistory(null);
        setDraft(null);
        setNotice("");
        setData(null);
        setPreview(null);
        setRefresh((v) => v + 1);
      }
      async function change(op, row, extra = {}) {
        setBusy(true);
        try {
          const result = await api("library", {
            op,
            project,
            key: row.key,
            revision: row.rev,
            ...extra,
          });
          if (result.status === "conflict") {
            setNotice("conflict");
            return;
          }
          reset();
          setNotice(op === "delete" ? "deleted" : "saved");
        } catch {
          setNotice("failed");
        } finally {
          setBusy(false);
        }
      }
      const locked = !!draft || busy;
      const actions = (...children) =>
        h("div", { className: "db-line" }, ...children);
      function item(row) {
        const editing = draft?.row.rev === row.rev;
        const title = history ? history.key : row.key;
        const images = Array.isArray(row.images) ? row.images : [];
        const open =
          preview && images.some((image) => image.id === preview.id)
            ? preview
            : null;
        return h(
          "article",
          { key: row.rev },
          h("strong", null, title),
          h(
            "small",
            null,
            "v" +
              row.rev +
              " · " +
              new Date(row.updated.replace(" ", "T") + "Z").toLocaleString(),
          ),
          images.length
            ? h(
                "div",
                { className: "db-images" },
                images.map((image) =>
                  h(
                    "button",
                    {
                      type: "button",
                      key: image.id,
                      className: "db-image-button",
                      title: image.name,
                      "aria-label": image.name,
                      onClick: () =>
                        setPreview(
                          preview?.id === image.id ? null : image,
                        ),
                    },
                    h(Picture, { image }),
                  ),
                ),
              )
            : null,
          open
            ? h(
                "div",
                { className: "db-image-preview" },
                h(Picture, { image: open, alt: open.name }),
                h(
                  "button",
                  {
                    type: "button",
                    className: "db-button db-button-quiet",
                    onClick: () => setPreview(null),
                  },
                  msg("close"),
                ),
              )
            : null,
          editing && draft.op === "edit"
            ? h("textarea", {
                value: draft.value,
                maxLength: 3000,
                rows: 5,
                disabled: busy,
                "aria-label": title,
                onChange: (e) => setDraft({ ...draft, value: e.target.value }),
              })
            : h("p", null, row.value),
          editing
            ? h(
                React.Fragment,
                null,
                draft.op !== "edit" &&
                  h("p", { className: "db-warning" }, msg(draft.op + "Prompt")),
                actions(
                  button("cancel", () => {
                    setDraft(null);
                    setNotice("");
                  }),
                  button(
                    "confirm",
                    () =>
                      change(draft.op, history || row, {
                        value: draft.value,
                        source: row.rev,
                      }),
                    draft.op === "edit" && !draft.value.trim(),
                    true,
                  ),
                ),
              )
            : history
              ? row.rev === history.rev
                ? h("small", null, msg("current"))
                : actions(
                    button(
                      "restore",
                      () => setDraft({ row, op: "restore" }),
                      locked,
                    ),
                  )
              : actions(
                  button(
                    "edit",
                    () => setDraft({ row, op: "edit", value: row.value }),
                    locked,
                  ),
                  button(
                    "history",
                    () => {
                      setData(null);
                      setHistory(row);
                      setPage(0);
                      setNotice("");
                    },
                    locked,
                  ),
                  button(
                    "delete",
                    () => setDraft({ row, op: "delete" }),
                    locked,
                  ),
                ),
          editing && notice && h("p", { role: "alert" }, msg(notice)),
        );
      }
      return h(
        "section",
        { className: "db-card db-library" },
        h("h2", null, msg("title")),
        actions(
          h(
            "select",
            {
              "aria-label": msg("choose"),
              value: project,
              disabled: locked,
              onChange: (e) => {
                setProject(e.target.value);
                setQuery("");
                reset();
              },
            },
            h("option", { value: "" }, msg("choose")),
            projects.map((p) =>
              h(
                "option",
                { key: p, value: p },
                p === "@global" ? msg("global") : p,
              ),
            ),
          ),
          button("refresh", reset, locked),
        ),
        project &&
          (history
            ? actions(
                button("back", reset, locked),
                h("strong", null, msg("history")),
              )
            : h("input", {
                type: "search",
                placeholder: msg("search"),
                "aria-label": msg("search"),
                value: query,
                maxLength: 512,
                disabled: locked,
                onChange: (e) => {
                  setQuery(e.target.value);
                  setPage(0);
                  setNotice("");
                  setData(null);
                },
              })),
        !draft && notice && h("p", { role: "status" }, msg(notice)),
        !projects.length && h("small", null, msg("empty")),
        project &&
          (!data
            ? h("small", null, t("loading"))
            : data.rows.length
              ? data.rows.map(item)
              : h("small", null, msg("empty"))),
        project &&
          data &&
          (page > 0 || data.more) &&
          actions(
            button(
              "prev",
              () => {
                setData(null);
                setPage(page - 1);
              },
              locked || !page,
            ),
            String(page + 1),
            button(
              "next",
              () => {
                setData(null);
                setPage(page + 1);
              },
              locked || !data.more,
            ),
          ),
      );
    }

    function Panel({ t }) {
      const [prefs, setPrefs] = useState(null);
      const [platforms, setPlatforms] = useState(initialPlatforms);
      const [busy, setBusy] = useState({});
      const [loadFailed, setLoadFailed] = useState(false);
      const [rowError, setRowError] = useState(null);
      const [attempt, setAttempt] = useState(0);

      useEffect(() => {
        let live = true;
        setPrefs(null);
        setLoadFailed(false);
        setRowError(null);
        setBusy({});
        setPlatforms(initialPlatforms());
        api("state")
          .then((value) => {
            if (live) setPrefs(value);
          })
          .catch(() => {
            if (live) setLoadFailed(true);
          });
        for (const id of PLATFORM_IDS) {
          api("platform", { id, op: "check" })
            .then((value) => {
              if (live)
                setPlatforms((current) => ({
                  ...current,
                  [id]: { status: value, busy: false, op: null },
                }));
            })
            .catch(() => {
              if (live)
                setPlatforms((current) => ({
                  ...current,
                  [id]: { status: "check-failed", busy: false, op: null },
                }));
            });
        }
        return () => {
          live = false;
        };
      }, [attempt]);

      async function togglePreference(key, value) {
        setBusy((current) => ({ ...current, [key]: true }));
        setRowError(null);
        try {
          setPrefs(await api("toggle", { key, value }));
        } catch {
          setRowError("pref:" + key);
        } finally {
          setBusy((current) => ({ ...current, [key]: false }));
        }
      }

      async function runPlatform(id, op) {
        setPlatforms((current) => ({
          ...current,
          [id]: { ...current[id], busy: true, op },
        }));
        setRowError(null);
        try {
          const status = await api("platform", { id, op });
          setPlatforms((current) => ({
            ...current,
            [id]: { status, busy: false, op: null },
          }));
        } catch {
          setPlatforms((current) => ({
            ...current,
            [id]: { ...current[id], busy: false, op: null },
          }));
          setRowError("platform:" + id);
        }
      }

      const content = loadFailed
        ? h(
            "section",
            { className: "db-card db-error", role: "alert" },
            h("p", null, t("error.connect")),
            h(
              "button",
              {
                type: "button",
                className: "db-button",
                onClick: () => setAttempt((value) => value + 1),
              },
              t("action.retry"),
            ),
          )
        : prefs === null
          ? h(
              "section",
              { className: "db-card db-loading", role: "status" },
              t("loading"),
            )
          : [
              h(Library, { t, key: "library" }),
              h(
                "section",
                { className: "db-card", key: "preferences" },
                h("h2", null, t("preferences.title")),
                PREF_KEYS.map((key) => {
                  const labelId = "db-pref-" + key;
                  const hintId = labelId + "-hint";
                  const locked = key === "global" && !prefs.recall;
                  return h(
                    "div",
                    { className: "db-row", key },
                    h(
                      "div",
                      { className: "db-copy" },
                      h(
                        "div",
                        { className: "db-label", id: labelId },
                        t("pref." + key + ".label"),
                      ),
                      h(
                        "div",
                        { className: "db-hint", id: hintId },
                        t("pref." + key + ".hint"),
                      ),
                      rowError === "pref:" + key
                        ? h(
                            "div",
                            { className: "db-inline-error", role: "alert" },
                            t("error.action"),
                          )
                        : null,
                    ),
                    h(
                      "button",
                      {
                        type: "button",
                        role: "switch",
                        className: "db-switch",
                        "aria-checked": Boolean(prefs[key]),
                        "aria-labelledby": labelId,
                        "aria-describedby": hintId,
                        title: locked ? t("pref.global.hint") : undefined,
                        disabled: Boolean(busy[key]) || locked,
                        onClick: () => togglePreference(key, !prefs[key]),
                      },
                      h("span", {
                        className: "db-thumb",
                        "aria-hidden": true,
                      }),
                    ),
                  );
                }),
              ),
              h(
                "section",
                { className: "db-card", key: "platforms" },
                h("h2", null, t("platforms.title")),
                h(
                  "div",
                  { className: "db-row" },
                  h(
                    "div",
                    { className: "db-copy" },
                    h("div", { className: "db-label" }, "DeepSeek Harness"),
                  ),
                  h("span", { className: "db-badge" }, t("platforms.loaded")),
                ),
                PLATFORM_IDS.map((id) => {
                  const state = platforms[id];
                  const text = state.busy
                    ? t(
                        state.op === "connect"
                          ? "action.connecting"
                          : "action.checking",
                      )
                    : (statusLabel(t, state.status) ?? t("action.checking"));
                  const helpKey = HELP_KEYS[state.status];
                  return h(
                    "div",
                    { className: "db-row", key: id },
                    h(
                      "div",
                      { className: "db-copy" },
                      h("div", { className: "db-label" }, PLATFORM_LABELS[id]),
                      helpKey
                        ? h("div", { className: "db-hint" }, t(helpKey))
                        : null,
                      rowError === "platform:" + id
                        ? h(
                            "div",
                            { className: "db-inline-error", role: "alert" },
                            t("error.action"),
                          )
                        : null,
                    ),
                    h(
                      "div",
                      { className: "db-actions" },
                      h(
                        "span",
                        {
                          className: "db-status",
                          "data-status": state.status ?? "",
                          "aria-live": "polite",
                        },
                        text,
                      ),
                      !state.busy && state.status === "unconfigured"
                        ? h(
                            "button",
                            {
                              type: "button",
                              className: "db-button",
                              onClick: () => runPlatform(id, "connect"),
                            },
                            t("action.connect"),
                          )
                        : !state.busy &&
                            state.status &&
                            state.status !== "configured"
                          ? h(
                              "button",
                              {
                                type: "button",
                                className: "db-button db-button-quiet",
                                onClick: () => runPlatform(id, "check"),
                              },
                              t("action.recheck"),
                            )
                          : null,
                    ),
                  );
                }),
              ),
              h(
                "section",
                { className: "db-card db-notes", key: "notes" },
                h("h2", null, t("notes.title")),
                h("p", null, t("note.platform")),
                h("p", null, t("note.safety")),
              ),
            ];

      return h(
        "div",
        { className: "db-page" },
        h("style", null, css),
        h(
          "div",
          { className: "db-shell" },
          h(
            "header",
            { className: "db-header" },
            h("h1", null, t("title")),
            h("p", { className: "db-subtitle" }, t("subtitle")),
          ),
          content,
        ),
      );
    }

    return {
      name: "dsh-deepbrain",
      inject: ["slots", "locale"],
      apply(ctx) {
        ctx.effect(
          () => ctx.locale.register(NS, { en: dict.en, zh: dict.zh }),
          "deepbrain: dictionaries",
        );
        const t = ctx.locale.bind(NS);
        ctx.slots.inject("main", () =>
          ctx.slots.register({ name: "main", key: PANEL_ID, locale: NS }, () =>
            h(Panel, { t }),
          ),
        );
        ctx.slots.inject("sidebar.panellist", () =>
          ctx.slots.register(
            {
              name: "sidebar.panellist",
              id: PANEL_ID,
              order: 30,
              label: () => t("sidebar.label"),
              locale: NS,
            },
            (props) => h(Icon, { size: props.size }),
          ),
        );
      },
    };
  },
});
