# dsh-uumit-remote

[Chinese](https://github.com/uumit-ai/dsh-uumit-remote/blob/main/README.md) | English

A [DeepSeek Harness](https://www.npmjs.com/package/@deepseek-ai/dsh) (DSH) plugin that lets you open the DSH running on your computer from your phone or any other computer, through [UUMit](https://uumit.com). No desktop client to install.

After installing, click **Remote access** next to the settings button at the bottom of the DSH sidebar. A panel opens inside DSH where you connect to UUMit. Then open the app URL (like `https://dsh--<your-computer>.<UUMit address domain>/`) and get the same DSH as on your computer: chats, terminal, files and settings all work, and settings are saved back to this computer. Expand **More connection info** to change who can use it and manage invites and grants.

![The UUMit remote access panel inside DSH](assets/screenshot-panel-en.png)

The plugin runs inside the DSH process and connects to the UUMit tunnel directly. It does not download or start any other program, and it does not open any port on your computer.

> The plugin interface follows the DeepSeek Harness display language (Settings → General → Language): Simplified Chinese and English are available, and other DSH languages fall back to English. The standalone fallback page follows the browser language.

## Requirements

- `dsh web`, or the DSH desktop app (minimum DeepSeek Harness `0.2.1-rc.2`; see [COMPATIBILITY.md](COMPATIBILITY.md) for verified hosts). There is no tested upper bound: newer DSH versions are tried, and the plugin shows a degraded notice if required host capabilities are missing.
- In the desktop app, the **Remote access** entry sits next to the settings button at the bottom of the window's sidebar, and the remote page is this same desktop client: the same sessions, files and settings.
- Node.js 22.19 or later (the same as DSH).
- A UUMit account.

## Install

Web:

```bash
dsh plugin --profile web add dsh-uumit-remote
```

Then restart `dsh web`.

The previous scoped package `@uumit-ai/dsh-uumit-remote` is still published with the same release, so existing installations keep updating.

DSH desktop app:

- In the app, open **Plugins** at the top of the left sidebar to search for, install or update the plugin.
- For the CLI, quit the app first and use the `dsh` bundled with the desktop app (not an older global CLI; the web and desktop runtimes can be different versions):

```bash
dsh plugin --profile desktop add dsh-uumit-remote
```

The desktop app applies plugin changes live; if it asks for a restart (or reports that applying failed), restart the app once. The entry and in-page directory browsing then take effect.

When the panel shows a new-version or incompatibility notice, click **Update now** to let the DSH plugin manager update the plugin in place (rolling back on failure); if the new version is already live the panel offers a page refresh, and if a DSH restart is required the panel says so. Hosts without in-place update keep **Open plugin page** and the command line as fallback. Web and desktop share `$DSH_HOME/uumit-remote`, but only one instance keeps the tunnel active; the other panel offers **Connect from this DSH** to take over. See [COMPATIBILITY.md](COMPATIBILITY.md).

DSH installs plugins with pnpm, which by default skips releases published in the last 24 hours. Within a day of a new release, a plain install can still give you the previous version; to get the new one right away, name the exact version, for example `dsh-uumit-remote@0.2.6`.

If you use a registry mirror such as npmmirror and the install reports that no matching version was found, the mirror has not synced this release yet. Install straight from the official registry:

```bash
dsh plugin --profile web add dsh-uumit-remote --registry=https://registry.npmjs.org/
```

To uninstall:

```bash
dsh plugin --profile web remove dsh-uumit-remote
```

On the first local load after installation, if this computer is not paired yet, the panel opens once with a short two-step guide. It does not auto-open again after the guide has been seen, when already paired, or on remote pages.

The plugin is plain JavaScript with no runtime dependencies and no build step. The browser half (`client.js`) is written directly in the factory format the DSH module loader expects; React comes from the DSH page.

## Use

1. Open DSH on this computer and click the phone icon next to the settings button at the bottom of the sidebar. The panel opens inside the DSH page, not in a new window. If the entry does not appear, open the fallback page at `<dsh web address>/uumit-remote/`.
2. The panel shows a QR code by default: scan it with your phone to open UUMit, check the 4-digit confirmation code and confirm once. You can also click **Browser login**; after signing in to UUMit the binding completes automatically.
3. A unique DeepSeek Harness address is created and bound automatically. It does not count toward the regular computer binding quota and can only be opened by you.
4. Expand **More connection info** to change who can use it, and manage invite links, phone-number grants and revocations under **Me and people I invited**.
5. **More actions → Invite & share** opens a share dialog: generate an invite poster with a QR code (matching the UUMit web layout and using the campaign background library configured on the platform, with a built-in fallback if backgrounds are unavailable) and save it as PNG, or copy the invite link / invite message directly; friends who register through the link or poster and connect a computer can earn rewards under the current campaign rules.
6. Open the **App URL** shown in the panel from anywhere. If you rename the address later on the UUMit website, the old URL stops working immediately and phones need to open the new URL and sign in once again.
7. When you no longer need it, expand **More connection info** and click **Disconnect** at the bottom. The computer is removed from your UUMit devices.

The DSH agent can help too: the plugin registers the tool `uumit_remote_access` (show status, start connecting, tell you where to manage it). The agent cannot change who can use the app.

## FAQ

- **Can't see "Remote access" in the sidebar?** Make sure the plugin is enabled, then restart DSH once after installing or updating it. On `dsh web` you can also open the fallback page at `<dsh web address>/uumit-remote/`.
- **Can the web and desktop versions connect at the same time?** They share local state and only one tunnel can be active; use **Connect from this DSH** in the other instance's panel to take over.
- **Do I need the UUMit client?** No. The plugin connects to UUMit from inside the DSH process, downloads no other program, and opens no local port.
- **Who can access it, and how do I revoke access?** Use **More connection info** to change who can use it and to manage invite links, phone-number grants and revocations. **Everyone** lets anonymous visitors use your terminal and files as you — choose it only if you understand the risk.

## Configuration

Override the entry with `id: uumit-remote` in the profile's `cordis.patch.yml`. The whole entry is replaced, so omitted options go back to their defaults.

| Option | Default | Description |
| --- | --- | --- |
| `apiBase` | `https://api.uumit.com` | Platform endpoint. The `UUMIT_API_BASE` environment variable takes precedence. Non-HTTPS is only allowed for loopback and private addresses |
| `serviceName` | `dsh` | Name of the registered app |
| `deviceName` | `<hostname> · DSH` | Computer name shown on UUMit. Can also be set with `UUMIT_DEVICE_NAME` |
| `autoConnect` | `true` | Bring a connected computer online when DSH starts. Never starts pairing on its own |
| `home` | `$DSH_HOME/uumit-remote` | Local state directory; shared by web and desktop, with an active-host lock keeping one tunnel |

Test-only switches: `UUMIT_TUNNEL_INSECURE_TLS=1` skips verification of the tunnel node certificate, `UUMIT_TUNNEL_CA_FILE` sets a node CA file, and `UUMIT_WEB_BASE` sets the website base URL.

## Security

- Access control is decided by the UUMit gateway; the plugin checks every request again with the same rules and rejects anything missing or malformed.
- Remote browsers never receive DSH's own login credential. The plugin exchanges an internal credential locally, keeps it only in memory, and attaches it to requests forwarded to DSH. After you revoke someone, their next request is rejected.
- The management panel only accepts the browser on this computer that already has DSH open. Remote pages opened through UUMit cannot reach it.
- The device credential is stored in `$DSH_HOME/uumit-remote/credentials.json`, readable only by you, and never appears in logs or pages.
- Remote visitors pick folders with an in-page browser, so no system dialog pops up on your screen. Features that open files or apps on this computer are hidden from remote visitors.
- **Everyone** means anonymous visitors can use your terminal and files as you. Choose it only if you understand the risk.

Please report security issues privately through GitHub's [security advisory](https://github.com/uumit-ai/dsh-uumit-remote/security/advisories/new) page rather than public issues.

## Development

```bash
npm test            # unit and integration tests
npm run test:frps   # protocol conformance against a real frps 0.71.0
```

`test:frps` needs an frps 0.71.0 binary, set with `FRPS_BIN` or placed at `test/e2e/.tools/frps`; without it those tests are skipped.

Full local run (uses a temporary `DSH_HOME`, so your own `~/.dsh` is untouched, and connects to no shared environment):

```bash
# 1. a real frps plus a stand-in platform
QA_API_PORT=18990 node test/e2e/qa-stack.mjs > /tmp/qa-stack.log
# 2. install the plugin into a temporary profile and start dsh web
DSH_HOME=/tmp/dsh-qa dsh plugin --profile web add link:$(pwd)
DSH_HOME=/tmp/dsh-qa UUMIT_API_BASE=http://127.0.0.1:18990 UUMIT_TUNNEL_INSECURE_TLS=1 dsh web --host 127.0.0.1 --port 3191 --no-open > /tmp/dsh-qa-web.log
# 3. nine acceptance steps: connect, open the real DSH through the tunnel, rejections,
#    disconnect and pair again
node test/e2e/qa-flow.mjs /tmp/dsh-qa-web.log /tmp/qa-stack.log
```

Layout: `client.js` browser half (sidebar entry, in-page panel), `src/frp/` frp client subset, `src/control/` platform API and local state, `src/tunnel.js` tunnel management, `src/agent.js` orchestration, `src/proxy/` loopback proxy and identity gate, `src/ui/` local management API and fallback page, `src/tool.js` agent tool.

## License

[MIT](LICENSE). See [NOTICE](NOTICE).

Links: [plugin page](https://uumit.com/dsh-remote/) · [GitHub repository](https://github.com/uumit-ai/dsh-uumit-remote) · [Compatibility](COMPATIBILITY.md) · [Changelog](CHANGELOG.md)
<<<<<<< HEAD
=======

## Star History

<a href="https://star-history.com/#uumit-ai/dsh-uumit-remote&Date">
  <img src="https://api.star-history.com/svg?repos=uumit-ai/dsh-uumit-remote&type=Date" alt="GitHub star history for UUMit DSH Remote Access" />
</a>
>>>>>>> d8aa26f1ab6156de9f777b1b4b4b68552bdea3fb
