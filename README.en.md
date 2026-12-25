# DeepBrain · Local memory for DeepSeek Harness and Codex

**[wofole19/dsh-deepbrain](https://github.com/wofole19/dsh-deepbrain)** · [简体中文](README.md) · [MIT](LICENSE)

DeepBrain is a DeepSeek Harness plugin for persistent project memory. Save decisions, debugging notes and images in Harness. Search notes across sessions or share text with Codex through a local Model Context Protocol (MCP) server. No vector database or separate account is required.

## Install

Use a bundle-compatible Harness and Node.js with `node:sqlite` support. Node 24 is recommended.

```sh
dsh plugin --profile web add github:wofole19/dsh-deepbrain
```

Replace `web` with `tui` for the terminal profile. For Desktop, use the app's plugin manager if it accepts GitHub sources. Restart Harness and open **DeepBrain** in the sidebar. In the terminal, run `/deepbrain` and open the five-minute settings link on the host computer. Keep that link private.

### DSH Go phone-local engine (Android)

When DSH Go uses the phone's local engine, run this in the app terminal:

```sh
dsh plugin --profile web add github:wofole19/dsh-deepbrain
```

You can also ask the agent in a DSH Go conversation to run that command. The phone needs access to GitHub. After installation, restart the engine from Settings → Local engine, then ask a new conversation to list tools whose names start with `deepbrain_`.

DSH Go's plugin market only lists plugins included in its market indexes. DeepBrain is not listed there yet, so install it with the GitHub command above. If the phone cannot reach GitHub, run `npm pack` on a computer, copy the `.tgz` to the phone, and install it from Settings → Plugins → Installed → Import from local file.

The phone-local engine and the computer each have their own `~/.deepbrain` database; they do not sync automatically.

## Try it across sessions

1. Attach a lesson image in Harness and ask “Remember this image as English Unit 5 and save three key phrases.”
2. Start another session in the same project and ask “Use DeepBrain to recall English Unit 5.” Click the thumbnail in the sidebar to view the image.
3. In platform settings, connect Codex and restart it. Open the same project root and ask “Use the deepbrain MCP recall tool to find English Unit 5.” Check the returned phrases to verify sharing.

Only Harness has the native `deepbrain_remember_images` tool. MCP exposes four text tools, `remember`, `recall`, `history` and `forget`. Images stay attached to a topic when you edit or restore text. Deleting a topic permanently removes its history and associated images.

## Connect Codex manually

If you used the sidebar connection, skip this step. Otherwise clone the repository and keep it in place.

```sh
git clone https://github.com/wofole19/dsh-deepbrain.git
cd dsh-deepbrain
node -p "require('node:path').resolve('server.mjs')"
```

Use the printed path below, then restart Codex.

```sh
codex mcp add deepbrain -- node "/absolute/path/to/server.mjs"
```

If a search is empty, check that both clients use the same absolute project directory and storage location. A parent folder and its subfolder are different projects. Use `@global` explicitly for shared preferences. Claude Code and Cursor integration is experimental.

## Recall and privacy

- Harness includes up to five recent project notes by default, limited to 280 characters each. Global recall is optional. Automatic saving relies on model tool calls and is off by default.
- Search matches literal text in the current topic or body. Restore creates a new revision. If an edit conflicts, review the latest revision before retrying.
- Plaintext data lives in `~/.deepbrain/memory.sqlite` and `~/.deepbrain/images`. Override the directory with `DEEPBRAIN_HOME`. Project filters do not enforce access control. Recalled content can reach the model. Keep secrets and private images out of the library.
- Close clients before backing up the entire data directory. Uninstalling the plugin leaves the data in place.

## Development and removal

Run `npm test` for the test suite or `npm pack` to build a package. Remove only the integrations you installed.

```sh
dsh plugin --profile web remove dsh-deepbrain
codex mcp remove deepbrain
```
