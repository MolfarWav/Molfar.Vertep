<div align="center">
  <img src="client/public/vertep-logo.svg" width="112" alt="Molfar Vertep logo" />
  <h1>Molfar Vertep</h1>
  <p><b>A roleplay frontend that lives on your machine, with an agent inside who rebuilds it when you ask.</b></p>
  <p>
    <img src="https://img.shields.io/github/v/release/MolfarWav/Molfar.Vertep" alt="release" />
    <img src="https://img.shields.io/github/license/MolfarWav/Molfar.Vertep" alt="license" />
    <img src="https://img.shields.io/badge/platform-Win%20%C2%B7%20mac%20%C2%B7%20Linux%20%C2%B7%20Android-blue" alt="platforms" />
  </p>
  <p>
    <a href="https://github.com/MolfarWav/Molfar.Vertep/releases/latest"><img src="https://img.shields.io/badge/Download-latest%20release-2ea44f?style=for-the-badge&logo=github&logoColor=white" alt="Download the latest release" /></a>
    <a href="https://discord.gg/NMqSehTCTs"><img src="https://img.shields.io/badge/Discord-join%20us-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Join our Discord" /></a>
    <a href="https://donatello.to/MolfarWaV"><img src="https://img.shields.io/badge/%E2%99%A5-Support%20the%20project-c2415d?style=for-the-badge" alt="Support the project" /></a>
  </p>
  <p><b>English</b> · <a href="README.uk.md">Українська</a> · <a href="README.ru.md">Русский</a></p>
</div>

> [!NOTE]
> **Work in progress.** Molfar Vertep is young and changes almost every day, so you will run into bugs. That's normal at this stage: open an [issue](https://github.com/MolfarWav/Molfar.Vertep/issues) and it usually gets fixed in the next patch.
>
> **Vibe-coded, openly.** Everything we have built here since the fork, in the engine and in the Roleplay app, was written by AI agents while we described, looked and corrected; nobody typed that code by hand. That's part of the experiment: an app made by asking, which you keep changing by asking.

<p align="center"><img src=".github/assets/screens/molfar-rebuild.gif" width="900" alt="Molfar on the left takes a request in plain words; the Roleplay home on the right rebuilds with the change a few seconds later" /></p>

## What this is

Molfar Vertep is a place for long roleplay chats with AI characters: cards, personas, lorebooks, group scenes, the usual things. It runs on your own computer or phone and opens in the browser. You bring the model: an API key, a subscription sign-in, or something running locally.

<img align="right" src=".github/assets/molfar/molfar-cast.gif" width="96" alt="Pixel Molfar raises his staff and casts" />

The difference is Molfar. He is the agent that lives inside, an old Carpathian sorcerer by temper, and he can change the app itself. Every app here is a folder of plain files. Tell Molfar what bothers you or what you'd like to have, and he edits those files; the screen rebuilds a few seconds later, and you look at the result right away.

## Change it by asking

<p align="center"><img src=".github/assets/screens/molfar-feature.gif" width="900" alt="Molfar adds a dice button to the chat header, and it works on the first click" /></p>

Most frontends give you settings. Here you can also say "move this button", "add a dice roll", "make the chat read like a book", "show me who knows what about my character". Small fixes and whole new sections go the same way.

A few things make this comfortable rather than scary:

- **Each change can be undone.** Molfar works in git: every run leaves a checkpoint, and one click brings the code back.
- **He asks before the big stuff.** For large or unclear requests Molfar asks first, with options to pick from. Paths you mark as protected need your yes every time.
- **Your edits survive updates.** When a new version of an app comes out, it is merged with what you changed. If they clash, you choose: keep yours, take theirs, or let Molfar merge them.
- **Apps can call him too.** The Roleplay app has an "Ask Molfar" button that opens him with your request already typed. Nothing is sent until you press Send.
- **It works with small models.** Free models with a 32k window get a lighter prompt automatically, so Molfar still fits.

A good part of the Roleplay app you see below was made exactly like this: we asked Molfar, looked, asked again.

### Make Molfar your own

- **Skills.** A skill is a short instruction for one kind of task: "how I like my character cards", "how lorebooks for this world are written". Write your own, or let Molfar propose one after a task went well; nothing is saved until you say yes.
- **Projects.** Keep your chats with Molfar in projects. A project has its own instructions, skills, memory, files you add (notes, references, images) and a default model, so a chat started there already knows the context. Every installed app is a project too.
- **Memory.** Molfar keeps notes about you and your work between chats, and asks you before writing each one.

## What's already inside

**Roleplay** is the first app. The welcome screen offers it on the first start, and new versions come through the Updates button.

<table>
  <tr>
    <td width="50%"><img src=".github/assets/screens/home.png" alt="Roleplay home" /></td>
    <td width="50%"><img src=".github/assets/screens/chat.png" alt="A chat with a character" /></td>
  </tr>
  <tr>
    <td><b>Home.</b> Continue the last story, start a new one, find a chat by persona or character.</td>
    <td><b>Chats.</b> Reads like a book page. Swipes, branches, group scenes, edit and regenerate on any message.</td>
  </tr>
  <tr>
    <td><img src=".github/assets/screens/dashboard.png" alt="Relationship dashboard" /></td>
    <td><img src=".github/assets/screens/soul.png" alt="The Soul tab of a card" /></td>
  </tr>
  <tr>
    <td><b>Relationship dashboard.</b> After each reply it notes what changed: trust, mood, who learned what, where and when the scene is, which story threads are open. The characters get that back before they answer.</td>
    <td><b>Soul.</b> Each character has a temper: how fast they warm up, what hurts them, where their attitude starts. A draft is made from the card; you adjust it.</td>
  </tr>
  <tr>
    <td><img src=".github/assets/screens/library.png" alt="Library with the story memory" /></td>
    <td><img src=".github/assets/screens/molfar.png" alt="Molfar and Roleplay side by side" /></td>
  </tr>
  <tr>
    <td><b>Story memory.</b> Litopys writes a short chapter after each scene and keeps the facts: who it is about, who knows it, how much it matters. Old messages leave the prompt and the chapters stay, so a long chat still fits a small model's window. In the Library you can read and fix all of it.</td>
    <td><b>Molfar next to the app.</b> Split the screen: Molfar on one side, the app on the other, changes appear as he makes them.</td>
  </tr>
  <tr>
    <td><img src=".github/assets/screens/profile.png" alt="The Profile tab of a character card" /></td>
    <td><img src=".github/assets/screens/persona.png" alt="A persona with its profile" /></td>
  </tr>
  <tr>
    <td><b>A card in fields.</b> The Profile tab splits a character into sections: identity, appearance, personality, behavior, goals, background, relationships and more. Switch off what you don't need, so a small model pays only for what is on. "Structure it" sorts an old card's text into the fields, "Fill empty" asks the model for the blanks, "Read from picture" fills appearance from the portrait. The card still saves as plain text, so every other app reads it.</td>
    <td><b>Your persona, the same way.</b> Personas get the same fields, plus five short questions that write the description for you. "Structure it" sorts a pasted persona into the fields.</td>
  </tr>
  <tr>
    <td><img src=".github/assets/screens/prompt-board.png" alt="The Prompt board: every part of a chat's request with its tokens" /></td>
    <td><img src=".github/assets/screens/chat-links.png" alt="The Chat links board with chats as cards and a list on the left" /></td>
  </tr>
  <tr>
    <td><b>The Prompt board.</b> Canvas shows every part of a chat's request in order, with its tokens and the total. Switch any part off for this chat only, see why something was taken or left out, and trim the history: the last N messages, only yours or only the character's, without thinking blocks. A part you switch off costs nothing: Litopys, the dashboard or a lorebook then does no work for that chat.</td>
    <td><b>A map of your stories.</b> Chats that continue each other are cards joined by wires. Drag chats in from a searchable list, one at a time or with their whole chain; a chat that continues another gets the earlier story as backstory.</td>
  </tr>
  <tr>
    <td colspan="2"><img src=".github/assets/screens/quick-moves.png" alt="Quick moves under a long draft" /></td>
  </tr>
  <tr>
    <td colspan="2"><b>Quick moves.</b> Under a long draft: Continue, Write for me (Undo brings your draft back), Another reply, and a big editor for half the screen or all of it.</td>
  </tr>
</table>

There is more in the small details: "Story, move" makes the next reply push the plot instead of just reacting to you; lorebooks match by keywords or by meaning; presets, regex scripts, personas, a data bank for long documents.

<details><summary><b>A 25-second tour</b> (5 MB GIF)</summary>
<p align="center"><img src=".github/assets/screens/roleplay-tour.gif" width="900" alt="Home, a chat with Dzvinka, the relationship dashboard, her Soul and the Library" /></p>
</details>

<p align="center">
  <img src=".github/assets/screens/phone-chat.png" width="30%" alt="A chat on a phone" />
  &nbsp;
  <img src=".github/assets/screens/phone-molfar.png" width="30%" alt="Molfar on a phone" />
</p>
<p align="center"><sub>The same thing on a phone: open it from your computer over Wi-Fi, or install the Android app and run everything on the phone.</sub></p>

## Yours, at home

- **Runs locally.** Windows, macOS, Linux, Android, or Docker on a home server. Chats, characters and keys stay in plain files on your disk.
- **Any model.** API keys from the big providers and OpenRouter, subscription sign-ins, or any OpenAI-compatible server, including one on your own machine.
- **Apps are sandboxed.** An app from someone else shows what it wants before install (engine access, network, packages), and an update that wants more stops and asks again.
- **14 interface languages**, Ukrainian among them.
- **Free software.** AGPL-3.0. Molfar Vertep began as a fork of [Chrysalis Engine](https://github.com/ProjectChrysalis/Chrysalis-Engine) by ProjectChrysalis and has gone its own way since; see [LICENSE](LICENSE) and [CHANGELOG.md](CHANGELOG.md).

<div align="center"><img src=".github/assets/divider.svg" width="480" alt="" aria-hidden="true" /></div>

## Start in 5 minutes

1. Download the file for your system from the [releases page](https://github.com/MolfarWav/Molfar.Vertep/releases). The **desktop app** (`Molfar-Vertep-Desktop-...`) installs like any other program and opens in its own window. The other files open Molfar Vertep in your browser. The tables under **Install** below list them all.
2. Start it. A one-time setup page opens; create your account there (it is local, it never leaves your machine).
3. Add a model in **Settings > API connections**.
4. The welcome screen offers Roleplay: install it in one click. Or open Molfar and ask him for something.

<p align="center"><img src=".github/assets/screens/store.png" width="720" alt="The launcher with the installed apps" /></p>

---

<details><summary><b>Install — all systems</b></summary>

### Desktop app: its own window

New. It needs no browser and shows no console window, and it looks the same on every system. On Windows and macOS closing the window leaves Molfar Vertep running with an icon in the tray or the menu bar, and **Stop and quit** in that icon's menu stops it. On Linux closing the window stops it.

| System | Download | Install it |
| --- | --- | --- |
| Windows | `Molfar-Vertep-Desktop-<version>-win-x64.exe` | Double-click, choose a folder on any disk |
| macOS (Apple silicon) | `Molfar-Vertep-Desktop-<version>-mac-arm64.dmg` | Open, drag to Applications |
| macOS (Intel) | `Molfar-Vertep-Desktop-<version>-mac-x64.dmg` | Open, drag to Applications |
| Ubuntu, Debian | `Molfar-Vertep-Desktop-<version>-linux-amd64.deb` (or `-arm64`) | `sudo apt install ./<file>` |
| Other Linux | `Molfar-Vertep-Desktop-<version>-linux-x86_64.AppImage` (or `-arm64`) | Make it executable, run it |

The installers carry no paid signature, so the system warns the first time. On Windows choose **More info > Run anyway**. On macOS open the app once, close the warning, then press **Open Anyway** in System Settings > Privacy & Security.

On Windows the folder you choose in the installer holds everything: the program, your chats, settings and updates. Removing the app leaves the chats there. On macOS and Linux it keeps settings and data where the downloads below keep them, so you can go from one to the other. A copy run from source (`Molfar-Vertep.bat`) keeps its data in its own folder, and so does a portable one. On its first start on Windows the desktop app finds the chats of the launcher's copy or of a download and offers to move them into its folder, checks every file and clears the old place; **Move chats here from another copy…** in the icon's menu does it for any other copy. Or stay with the launcher: 9 in its menu opens that copy in the window.

For a phone or another computer, open **Phone and other devices** in the account menu: it asks what you want and shows the steps.

The update button updates Molfar Vertep itself. The window with its browser updates apart and rarely: the app asks before it downloads a newer one and before it installs it. **Go back to the previous version** in the icon's menu undoes the last update of Molfar Vertep.

### In your browser

| System | Download | Start it |
| --- | --- | --- |
| Windows | `Molfar-Vertep-<version>-windows-x64.zip` | Unzip, double-click `molfar-vertep.exe` |
| macOS (Apple silicon) | `Molfar-Vertep-<version>-macos-arm64.tar.gz` | Unpack, double-click `start.command` |
| macOS (Intel) | `Molfar-Vertep-<version>-macos-x64.tar.gz` | Unpack, double-click `start.command` |
| Linux | `Molfar-Vertep-<version>-linux-x64.tar.gz` (or `-arm64`) | Unpack, run `./molfar-vertep` |
| Android 9+ | `Molfar-Vertep-<version>-android-arm64.apk` | Install, open the app |
| Docker (from 0.3.0) | `ghcr.io/molfarwav/molfar-vertep` | See README section below |

Releases up to 0.9.0 named their archives `Chrysalis-<version>-<system>`; self-update accepts both names since 0.8.0. Releases up to 1.7.x shipped the program as `chrysalis` / `chrysalis.exe`; from the next release it is `molfar-vertep` / `molfar-vertep.exe`. An update renames it for you (the old file is kept as `.old` for a rollback), and the old command, `CHRYSALIS_*` variables, data folder and log file are carried over to the new names. A copy older than 1.2.3 cannot update itself across that change: download the new archive once.

On Windows you can also run from source with one file: put `Molfar-Vertep.bat` (in the repository root) in any folder and double-click it. It installs Git and Bun if they are missing, downloads Molfar Vertep next to itself, offers each new release before installing it, builds what changed, offers a desktop shortcut and opens Molfar Vertep in your browser. `Molfar-Vertep.bat dev` follows the newest work in progress instead of releases, and `Molfar-Vertep.bat window` opens the desktop app's window instead of the browser. 9 in the launcher's menu makes that the choice for every start; updates and going back stay in the same menu. Folder names with spaces or in any language are fine.

If Git says the folder has *dubious ownership* (another Windows user owns it: common on a second drive, a USB stick, or a folder made as administrator), the launcher stops and offers to trust that one folder. To do it yourself, run `git config --global --add safe.directory "D:/path/to/Molfar-Vertep"` with your folder's path (forward slashes), then start the launcher again.

On macOS, start with `start.command`, not `molfar-vertep`. These builds do not carry a signature macOS accepts, so opening `molfar-vertep` directly is blocked or closes straight away with `killed`. `start.command` clears the download flag, signs the program for that Mac and starts it; use it again after each update.

The Android APK is debug-signed, so it cannot update an installed copy: remove the old app first (export your apps' backups before that, because uninstalling deletes the app's data).

### Docker

From version 0.3.0 the release workflow publishes `ghcr.io/molfarwav/molfar-vertep` (tags `latest` and the version). Settings and data live in the `/molfar-vertep` volume (`/chrysalis` up to 1.7.x; a setup that still mounts it there keeps working, with a note), and the container listens on port 8788:

```sh
docker run -d --name molfar-vertep -p 8788:8788 -v molfar-vertep-data:/molfar-vertep \
  ghcr.io/molfarwav/molfar-vertep:latest
docker logs molfar-vertep        # the first start prints the setup link
```

The repository's `docker-compose.yml` does the same; `docker compose up -d --build` builds an image from your checkout instead of pulling one.

### Running from source

You need [Git](https://git-scm.com) and [Bun](https://bun.sh) 1.4 or newer.

```sh
git clone https://github.com/MolfarWav/Molfar.Vertep
cd Molfar.Vertep
bun install
(cd client-agent && bun install)
bun run build:client
bun start
```

On Windows, if a `git` command answers "detected dubious ownership in repository", trust the folder first with the `git config --global --add safe.directory ...` line Git prints, then go on.

`bun run dev` restarts on every change. `bun run test` runs the tests and `bun run typecheck` checks every project.

</details>

<details><summary><b>First start, Store, Updating, Languages, Phone</b></summary>

Molfar Vertep opens your browser (or prints a link) with a one-time setup address; the desktop app shows it in its window. Open it, create your account, and add a model connection in **Settings > API connections**. The first account is the admin: it can add more people, each with their own workspace, agent and apps.

Lost the link? It is in the window where Molfar Vertep started and in `data/logs/molfar-vertep.log`. Forgot a password? Stop Molfar Vertep and run `molfar-vertep reset-password <name>`.

The Store's list of apps comes from [MolfarWav/Molfar.Vertep-Store](https://github.com/MolfarWav/Molfar.Vertep-Store). Official apps are the ones under the MolfarWav account on GitHub, and Roleplay is one of them. Other apps are community apps: Molfar Vertep shows what they ask for (plugin permissions, network hosts, packages) and you review that before installing. A later update that asks for more stops for review again.

Apps run in a sandbox and reach the engine only through a short list of allowed calls. [SECURITY.md](SECURITY.md) describes the boundaries.

To move an app to another device, or keep a copy before uninstalling, use **Export app** in its info pane, then **Import app > Backup file** on the other side. The backup carries the app's data and keeps updating from where it came from.

To play on two devices, finish on one and go on on the other: **Sync devices** in the account menu (Settings > Sync). Sign in with Google once on each device; press **Push** when you stop and **Pull** on the other device. The sync lives in a folder in your own Google Drive, and only what changed travels after the first time. If the same chat changed on both devices, you choose which version to keep; the other is saved in `data/backups/sync-conflicts`. API keys travel only when you switch them on, encrypted with a passphrase that never leaves your devices. Admins can sync through a folder instead (Syncthing, Google Drive for desktop, a USB stick).

Molfar Vertep keeps your data in its own folder, so an update never touches it.

- Updates button in the top bar: shows a badge when anything is newer and opens one panel with Molfar Vertep itself (for admins) and every app installed from a repository. Each row shows the current and new version, a link to the changes and an Update button; "Update all" goes through the apps one by one. If your own edits overlap with an update, you choose: keep yours, take the update, or ask the agent to merge. Checks run when Molfar Vertep starts and on "Check now". See [CHANGELOG.md](CHANGELOG.md) for details.
- Downloads (Windows, macOS, Linux, portable): the engine's update button downloads the new version, restarts and reloads the page. It is also in **Settings > Server**.
- Desktop app: the same update button. When the window itself has a newer version, the app asks to download and install it.
- Android: remove the old app and install the new APK (see the note above).
- Docker: `docker pull ghcr.io/molfarwav/molfar-vertep:latest`, then remove and recreate the container with the same volume.
- From source: `git pull && bun install && (cd client-agent && bun install) && bun run build:client`, then restart.

Apps you have changed are never overwritten: updating merges the new version with your edits.

The interface comes in 14 languages, including Ukrainian (Українська). Pick one in **Settings > General > Language**; it is chosen automatically from your browser's language when it is one of them.

- Molfar Vertep on your computer, phone on the same Wi-Fi: turn on *Allow other devices on my network* in Settings > Server and scan the QR code.
- Molfar Vertep on the phone itself: install the Android app. It runs the server on the phone and opens it in your browser. Uninstalling the app deletes its data, so export backups from your apps first.
- Away from home: put both devices on [Tailscale](https://tailscale.com) and use the computer's Tailscale address. `tailscale cert` gives you HTTPS files for `ssl.certPath` and `ssl.keyPath`.
- On the home screen, without the browser's bar: see [Install as an app](#install-as-an-app).

</details>

### Install as an app

Molfar Vertep installs to a phone's home screen or a computer's app list and then opens in its own window, without the browser's bar. Open the account menu and press **Install app**. Chrome, Edge and Samsung Internet show their install dialog; on iPhone and iPad the menu shows where Safari keeps it (**Share > Add to Home Screen**). It is still the browser underneath; on a computer the desktop app (see **Install**) needs none. An update reaches the installed app the same way it reaches a browser tab. When the engine is off, the app shows a page that waits for it and reloads by itself.

Browsers install apps only from a secure address: `https://...`, or `localhost` on the same computer. The computer itself and the Android app (it opens `localhost`) need nothing more. A phone that opens the computer at `http://192.168.x.x` gets no install offer, so give it an https address in one of two ways.

**Tailscale** (the easiest; it works away from home too). Install [Tailscale](https://tailscale.com) on the computer and on the phone, signed in to the same account, and turn on HTTPS certificates in its admin console (DNS page). On the computer run:

```sh
tailscale serve --bg 8788
```

with your port (Settings > Server shows it). Tailscale prints an address like `https://my-pc.tail1234.ts.net`. Add that name (`my-pc.tail1234.ts.net`) to **Host names** in Settings > Server (`allowedHosts` in `config.yaml`), open the address on the phone, and install. Tailscale renews the certificate itself, and *Allow other devices on my network* can stay off.

**A certificate of your own.** Turn on **Use HTTPS** in Settings > Server (`ssl.enabled`, `ssl.certPath`, `ssl.keyPath`) with a certificate for the address the phone opens. `tailscale cert` makes one for the Tailscale name (renew it every 90 days); [mkcert](https://github.com/FiloSottile/mkcert) makes one for a LAN name or address, and then the phone has to trust mkcert's root certificate (install it in the phone's security settings; on an iPhone also turn on full trust for it in General > About > Certificate Trust Settings).

<details><summary><b>Built on</b></summary>

| Project | Used for | License |
| --- | --- | --- |
| [Bun](https://bun.sh) | The runtime: HTTP and WebSocket server, bundler, package manager, test runner | MIT |
| [pi-ai / pi-agent-core](https://github.com/earendil-works/pi/tree/main/packages/ai) | The LLM kernel — provider catalog, auth formats, generation, agent loop | MIT |
| [Hono](https://hono.dev) | HTTP server and routing | MIT |
| [Model Context Protocol SDK](https://github.com/modelcontextprotocol/typescript-sdk) | Connecting to external MCP servers for agent tools | MIT |
| [QuickJS-ng](https://github.com/quickjs-ng/quickjs) via [quickjs-emscripten](https://github.com/justjake/quickjs-emscripten) | The app plugin sandbox | MIT |
| [wasmsh](https://github.com/mayflower/wasmsh) with [Pyodide](https://pyodide.org) | The agent's in-browser sandbox: an actual shell and a Python runtime, both in wasm | Apache-2.0 |
| [isomorphic-git](https://isomorphic-git.org) | Workspace version control, and installing apps from git without a git program | MIT |
| [esbuild](https://esbuild.github.io) | Bundling app frontends and app builds (WASM inside the browser builder) | MIT |
| [React](https://react.dev) | The web client shell and the agent chat UI | MIT |
| [Base UI](https://base-ui.com) | Component behaviour in the client shell | MIT |
| [assistant-ui](https://assistant-ui.com) | The agent chat UI | MIT |
| [Tailwind CSS](https://tailwindcss.com) | Styling, including the in-browser compiler for apps | MIT |
| [Phosphor Icons](https://phosphoricons.com) | Iconography in the client shell and agent UI | MIT |
| [Zod](https://zod.dev) | Schema validation | MIT |

Every other dependency is MIT, BSD, ISC, Apache-2.0, or OFL-1.1.

</details>

<details><summary><b>Workspace, settings, release builds</b></summary>

### Bring your own tools

Your whole workspace is a folder of plain files under git. Run `molfar-vertep workspace` in a terminal (Molfar Vertep makes itself a command the first time it starts, so there is nothing to install; open a new terminal if it was already running). It prints where the workspace is; point your editor or coding agent at it and work normally, saves reach open pages on their own. `AGENTS.md` there explains the layout to whatever agent reads it. For the parts that are not files, `molfar-vertep api GET /v1/apps` calls the running engine's API.

### Settings file

Server settings live in `config.yaml`, created on first start with a note on every line. `molfar-vertep paths` prints where it is:

| Install | config.yaml and data |
| --- | --- |
| Windows | `%LOCALAPPDATA%\MolfarVertep` |
| macOS | `~/Library/Application Support/MolfarVertep` |
| Linux | `~/.local/share/molfar-vertep` |
| Docker | the `/molfar-vertep` volume |
| From source | the repository folder |

Put a `config.yaml` next to the program to keep everything in that folder instead (a portable copy, for example on a USB drive).

```yaml
port: 8788
lan: false          # true: phones and other computers on your network can open it
allowedHosts: []    # extra names, like molfar-vertep.home or a Tailscale name
ssl:
  enabled: false    # HTTPS: phones need it for the microphone and installing as an app
```

Admins can change the same settings in **Settings > Server**, which applies them right away, shows a QR code for your phone, and tells you when a new version is out. You can also ask the agent ("let my phone connect"); it shows you exactly what will change and waits for you to approve.

Every setting also works for a single run as an environment variable or a flag:

```sh
MOLFAR_VERTEP_PORT=9000 molfar-vertep
molfar-vertep --lan --port 9000 --no-open-browser
molfar-vertep --help
```

### Release builds

```sh
bun run dist                      # every platform, from any one machine
bun run dist linux-x64 windows-x64   # some of them
ANDROID_HOME=~/android-sdk bun run dist android-apk   # the APK (JDK 17+)
```

Output lands in `out/dist/`. Set `MOLFAR_VERTEP_ANDROID_KEYSTORE`, `MOLFAR_VERTEP_ANDROID_KEYSTORE_PASSWORD`, `MOLFAR_VERTEP_ANDROID_KEY_ALIAS` and `MOLFAR_VERTEP_ANDROID_KEY_PASSWORD` to sign the APK for release; keep that keystore, since Android only updates an app signed with the same key.

Releases are built by `.github/workflows/release.yml` when a `vX.Y.Z` tag that matches `package.json` is pushed on `main`. Every push and pull request runs the tests and builds every download.

</details>

## License

Licensed under the **GNU Affero General Public License v3.0 only** (AGPL-3.0-only). See [LICENSE](LICENSE) for the full text. The source is at [MolfarWav/Molfar.Vertep](https://github.com/MolfarWav/Molfar.Vertep); if you run a modified copy for other people over a network, the AGPL requires you to offer them your source.

## Inspiration

The idea comes from [pi](https://pi.dev), the minimal coding agent you adapt by asking it to build what you need. Molfar Vertep brings that idea to an AI frontend, and its agent runs on pi's own libraries.

## 💬 Support

- Chat, help and news: our [Discord](https://discord.gg/NMqSehTCTs).
- Bugs and questions: [GitHub issues](https://github.com/MolfarWav/Molfar.Vertep/issues). Wanting to help: [CONTRIBUTING.md](CONTRIBUTING.md).
- Security problems: private vulnerability report via the **Security** tab, not a public issue.
- Molfar Vertep is free. If you want to help its author with money: the [donation page](https://donatello.to/MolfarWaV). It is voluntary, and every feature works without it.
