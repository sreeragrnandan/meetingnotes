<p align="center">
  <img src="icons/icon128.png" width="96" alt="Meeting Notes icon">
</p>

<h1 align="center">📝 Meeting Notes <sub>by <a href="https://www.o10d.com">o10d</a></sub></h1>

<p align="center"><i>Your meetings, on your board.</i></p>

<p align="center">
  <b>Free, open-source AI meeting notes for Google Meet, Zoom and Microsoft Teams.</b><br>
  No account. Notes are stored on your computer, and with Ollama the AI runs there too.
</p>

<p align="center">
  <b><a href="https://chromewebstore.google.com/detail/jmcmfpomefpckgdfiibbojhgimighadb">➕ Add to Chrome</a></b>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white" alt="Chrome Manifest V3">
  <img src="https://img.shields.io/badge/AI-local%20with%20Ollama-2ea44f" alt="Local AI with Ollama">
  <img src="https://img.shields.io/badge/dependencies-none-lightgrey" alt="No dependencies">
  <img src="https://img.shields.io/badge/price-free-ff69b4" alt="Free">
  <img src="https://img.shields.io/badge/open%20source-yes-brightgreen" alt="Open source">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache%202.0-blue" alt="License: Apache 2.0"></a>
</p>

<p align="center">
  Meeting Notes is free. If it saves you time, you can <a href="https://buymeacoffee.com/sreeragrnandan">☕ buy me a coffee</a>.
</p>

---

Meeting Notes reads the live captions of your call. When you leave, AI writes up the meeting for you:

> 📌 **Summary** · 🔑 **Key points** · ✅ **Decisions** · ☑️ **Action items** · ❓ **Open questions**

It works in the browser versions of **Google Meet**, **Zoom** and **Microsoft Teams**.

## 👀 At a glance
- 🆓 **Free.** No account or subscription.
- 🔓 **Open source.** Apache 2.0. Anyone can read the code.
- 💻 **Stored on your computer.** Notes and transcripts are kept only in your browser. The extension doesn't use any o10d servers or analytics.
- 🦙 **Local AI with Ollama.** With Ollama, the extension sends nothing off your computer.
- ☁️ **Cloud AI only if you choose it.** Gemini and Claude are optional. If you pick one, transcripts are sent to Google or Anthropic to write the notes.

## 📚 Contents
- [📚 Contents](#-contents)
- [👀 At a glance](#-at-a-glance)
- [✨ Features](#-features)
  - [🤖 AI notes](#-ai-notes)
  - [📅 Recurring meetings](#-recurring-meetings)
  - [🎙️ Capture](#️-capture)
  - [☑️ Action items](#️-action-items)
  - [🔍 Search and ask](#-search-and-ask)
  - [🌱 Personal coaching](#-personal-coaching)
  - [🗃️ Your notes](#️-your-notes)
- [🚀 Install](#-install)
- [🧠 Choose an AI engine](#-choose-an-ai-engine)
  - [🦙 Ollama (free, fully local, more model choice)](#-ollama-free-fully-local-more-model-choice)
  - [☁️ Gemini (optional: faster, cloud)](#️-gemini-optional-faster-cloud)
  - [✳️ Claude (optional: cloud, pay-as-you-go)](#️-claude-optional-cloud-pay-as-you-go)
- [🎯 Using it](#-using-it)
- [🔒 Privacy and security](#-privacy-and-security)
- [🛠️ Troubleshooting](#️-troubleshooting)
- [👩‍💻 Contributing](#-contributing)
- [📜 License](#-license)

---

## ✨ Features


### 🤖 AI notes
- **🔐 Private by default.** Notes are written by [Ollama](https://ollama.com), a free AI that runs on your own computer.
- **☁️ Gemini or Claude if you want them.** Pick *Gemini* and paste a free Google AI Studio key, or pick *Claude* and paste an Anthropic API key (pay-as-you-go).
- **🏷️ Titles that say what was discussed,** such as *"Vendor onboarding flow and Q3 hiring"*, not just the calendar name.
- **🎨 Note styles.** General, Stand-up, 1:1, Client call, Interview or Brainstorm. Each shapes the notes for that kind of meeting.
- **✍️ Your own instructions.** Tell the AI what you always want in your notes.
- **📖 Glossary.** List names and terms the captions get wrong (such as "MinKYB") so the notes spell them right.
- **📄 Transcript only, if you prefer.** Turn off *Always prepare notes* and only the transcript is saved, with nothing sent to any AI. Click *Write notes* later on any meeting you want notes for.
- **🔄 Regenerate** any note with a different engine, style or instructions.

### 📅 Recurring meetings
- **🔗 Series.** Meetings with the same calendar name are grouped into a series.
- **⏮️ "Since last time".** New notes in a series include a section on what changed since the previous meeting.
- **📋 Last time's open items.** While you're in a recurring call, the popup shows the action items still open from last time.

### 🎙️ Capture
- **🌐 Three platforms.** Google Meet, Zoom (web client) and Microsoft Teams (web).
- **🔁 Always, ask, or off.** Capture every meeting automatically, get a notification asking *Take notes / Not now* each time, or switch capture off.
- **💬 Captions turned on for you.** On Meet, Teams and Zoom the extension tries to switch captions on by itself. If it can't, the popup shows you how.
- **🙈 Invisible during the call.** Nothing is added to the meeting page while you're in the call, so people watching your screen share see nothing. When you leave, a small ✓ capsule confirms the meeting was saved.
- **🚦 Status on the toolbar icon.** A red **●** while taking notes, an amber **!** if no captions are coming in, and **?** while Ask mode waits for your answer.
- **👀 Live preview.** While you're in a call, the popup shows the last few captured lines so you can see capture is working.
- **⏹️ Stop anytime** from the popup.
- **🚫 Skip sensitive meetings.** List words such as "1:1, HR, Interview" and meetings with those words in their name are never captured.

### ☑️ Action items
- **🗂️ One list for everything.** The *☑ Action items* page on your board collects every action item from every meeting, with its owner.
- **👤 Filter by person and date.** See the items of one or more people, or only those from today, this week, this month, or dates you pick.
- **📊 Your week in numbers.** On a wide screen, the board shows your meetings, time in calls and open action items for all time, this week or this month.
- **✔️ Tick them off anywhere:** on the Action items page, in the note itself, or in the popup.

### 🔍 Search and ask
- **🧭 AI search across all meetings.** Ask questions like *"all notes discussing vendor onboarding"* and get an answer that names the meetings it came from. It reads both notes and transcripts.
- **📅 It understands dates.** Ask *"what did we decide last week?"*, *"my action items since Monday"* or *"what was discussed on 24 Dec?"*
- **💡 Ask about one meeting.** Each note has a question box: *"What did we decide about pricing?"*
- **⚡ Keyword filter.** Typing in the search box filters your notes list instantly.

### 🌱 Personal coaching
- **📊 Assess my contribution.** Click *✦ Assess my contribution* on any meeting for private feedback:
  - your share of the talk time
  - what went well
  - where you could have added more
  - how to grow technically and in communication
  - what to prepare for the next meeting

### 🗃️ Your notes
- **⚡ Quick access.** Click the toolbar icon or press **Alt+Shift+N** to see your latest note with a *Copy* button.
- **🗓️ Your board.** One page with every note, grouped by day: read, search, copy, download as Markdown, regenerate or delete.
- **✏️ Built-in editor.** Notes and transcripts each have *Copy* and *Edit*. The editor has:
  - 🔎 find (**Ctrl+F**) and find & replace (**Ctrl+H**), with match case and whole word
  - ↩️ undo / redo
  - 📋 copy / paste
  - 🔢 word count
  - 💾 save with **Ctrl+S**

  You can also rename the note's title.
- **🧑‍🤝‍🧑 Rename speakers** across a meeting's transcript and notes (for example "Speaker 2" → "Priya").
- **📋 Copy formatted.** *Copy* keeps headings and bullets when you paste into email, Slack or Google Docs. *Copy Markdown* gives plain text.
- **💾 Backup and restore** all your notes as one file.
- **🧹 Automatic clean-up.** Optionally delete raw transcripts after 7, 30 or 90 days and keep just the notes.
- **🌗 Light and dark mode.** Follows your system theme.

---

## 🚀 Install

**[Add Meeting Notes from the Chrome Web Store](https://chromewebstore.google.com/detail/jmcmfpomefpckgdfiibbojhgimighadb)**, then pin it to your toolbar. A welcome page opens to help you choose an AI engine.

### From source
1. ⬇️ Download this repository (**Code → Download ZIP**, then unzip) or clone it:
   ```bash
   git clone https://github.com/sreeragrnandan/meetingnotes.git
   ```
2. 🧩 Open `chrome://extensions` and switch on **Developer mode** (top right).
3. 📂 Click **Load unpacked** and pick the folder.
4. 📌 Pin the extension to your toolbar.

---

## 🧠 Choose an AI engine

In settings under **AI engine**, pick **Ollama** (default), **Gemini** or **Claude**. All three are listed; click one to use it.

| | 🦙 Ollama | ☁️ Gemini | ✳️ Claude |
|---|---|---|---|
| **Cost** | Free | Free tier | Pay-as-you-go (roughly 10–20¢ per hour-long meeting) |
| **Where it runs** | Your computer | Google's servers | Anthropic's servers |
| **Setup** | Install an app | Paste an API key | Paste an API key |
| **Note quality** | Good to great | Great | Great |
| **Works offline** | ✅ | ❌ | ❌ |

### 🦙 Ollama (free, fully local, more model choice)
If Ollama isn't installed, settings show a step-by-step guide for your system and **turn green by themselves** once it's ready.

<details>
<summary>🪟 <b>Windows</b></summary>

1. Download https://ollama.com/download/windows, run **OllamaSetup.exe** and click **Install**. Ollama starts by itself (llama icon near the clock). If it's not there, open **Ollama** from the Start menu.
2. Press the Windows key, type **PowerShell**, press Enter, and run:
   ```powershell
   ollama pull llama3.2
   ```
   This downloads about 2 GB once. Wait for **success**.
</details>

<details>
<summary>🍎 <b>macOS</b></summary>

1. Download https://ollama.com/download/mac, open it and drag **Ollama** into **Applications**. Open it; a llama icon appears in the menu bar.
2. Press ⌘ Space, type **Terminal**, press Enter, and run:
   ```bash
   ollama pull llama3.2
   ```
</details>

<details>
<summary>🐧 <b>Linux</b></summary>

1. Install it (it runs as a service; if not, start it with `ollama serve`):
   ```bash
   curl -fsSL https://ollama.com/install.sh | sh
   ```
2. Download a model:
   ```bash
   ollama pull llama3.2
   ```
</details>

💡 `llama3.2` runs on most laptops (8 GB RAM). With 16 GB or more, `ollama pull qwen2.5:7b` writes better notes; pick it from the model list in settings. Keep Ollama running while you use the extension (it starts with your computer by default).

### ☁️ Gemini (optional: faster, cloud)
Pick **Gemini** under *AI engine*. A dialog links to [Google AI Studio](https://aistudio.google.com/app/apikey), where you click *Create API key* and paste it back.

> ⚠️ With Gemini on, transcripts are sent to Google. On Google's free tier, Google may use that content to improve its products.

### ✳️ Claude (optional: cloud, pay-as-you-go)
Pick **Claude** under *AI engine*. A dialog links to the [Claude Console](https://platform.claude.com/settings/keys), where you click *Create Key* and paste it back. The Console account is separate from a claude.ai subscription and needs API credits.
The default model is `claude-opus-5-5`; change it under *Settings → Advanced → Claude model* (for example `claude-sonnet-5-5` or `claude-haiku-5-5` cost less per meeting).

> ⚠️ With Claude on, transcripts are sent to Anthropic, and usage is billed to your Anthropic account.

---

## 🎯 Using it

- **💬 Captions must be on.** The extension tries to turn them on for you on Meet and Teams. On Teams it's *More (…) → Language and speech → Show live captions*.
- **🎥 Zoom:** join with *Join from your browser* (the Zoom desktop app isn't supported). Click *Captions (CC) → Show captions*; the host must allow captions. Zoom's subtitles don't include names, so for speaker names also open *View full transcript* at the start of the meeting.
- **🔔 Ask mode** sends a notification with *Take notes* / *Not now* buttons. You can also answer from the popup.
- **⏱️ After the call,** notes are ready within seconds to a few minutes, depending on the model. A notification tells you when.
- **🙋 Assess my contribution:** Meet labels you "You". On Teams and Zoom you appear under your name, so add it under *Settings → Personalize notes → Your name in meetings*.
- **🔍 AI search:** on *Your board*, type a question and press **Enter** (or click *✦ Ask AI*). Ollama reads the best-matching meetings; Gemini and Claude can read nearly all of them at once.
- **🤝 Be kind:** let others in the call know you're taking AI notes.

---

## 🔒 Privacy and security

- 🏠 **No servers, no analytics, no account.** Everything is stored in `chrome.storage.local`, which is never synced.
- 🧱 **Locked-down network.** The extension only talks to `localhost` (Ollama) and, if you turn them on, Google's Gemini API or Anthropic's Claude API. The manifest's content security policy enforces this.
- 🔑 **Your Gemini and Claude keys stay in this browser.** Scripts running on meeting pages never see them, and backups never include them.
- 🚫 **Skip meetings by name** and **auto-delete raw transcripts** after 7, 30 or 90 days under *Settings → Privacy*.
- 🗑️ **Uninstalling deletes your notes.** Use *Settings → Backup* to keep a copy.

---

## 🛠️ Troubleshooting

| 😕 Problem | ✅ Fix |
|---|---|
| Chrome says the extension "is not trusted by Enhanced Safe Browsing" | Chrome shows this for newer developer accounts when Enhanced protection is on. The code is open source, so you can check it here before you continue. |
| "Ollama isn't installed or isn't running" | Follow the guide in settings. If it's installed, open Ollama from the Start menu / Applications, or run `ollama serve` |
| "Ollama blocked the request (403)" | Windows: `setx OLLAMA_ORIGINS "chrome-extension://*"`. macOS: `launchctl setenv OLLAMA_ORIGINS "chrome-extension://*"`. Then quit and restart Ollama |
| "That key didn't work" when saving a key | Copy the whole key again. For Claude, use a key from the [Claude Console](https://platform.claude.com/settings/keys), not a claude.ai login |
| "Claude: … credit balance is too low …" | Your Anthropic account has no API credits. Add some under *Billing* in the Claude Console, or pick Ollama or Gemini |
| "Claude: … model …" error | Check *Settings → Advanced → Claude model* for a typo, or clear it to go back to `claude-opus-5-5` |
| No notes after a meeting | Captions were off, or fewer than 25 words were captured |
| Captions are on but nothing is captured | Meet, Zoom or Teams changed their page. The selectors in `src/content/adapters/` need an update ([open an issue](https://github.com/sreeragrnandan/meetingnotes/issues)) |

**Limitations:** works in the browser versions of Meet, Zoom and Teams only, not the desktop apps. Notes are only as good as the live captions.

---

## 👩‍💻 Contributing

Issues and pull requests are welcome! 🙌

The extension is plain JavaScript (ES modules) with **no build step and no dependencies**. Edit a file, press reload on the extension card in `chrome://extensions`, and you're testing.

```
manifest.json            permissions, content scripts, network allow-list
src/content/adapters/    meet.js, teams.js, zoom.js: all platform-specific caption selectors
src/content/capture.js   detects calls and captures captions (platform-agnostic)
src/background/          message router, badge, note writing, coaching
src/lib/                 storage, AI providers, prompts, search, transcripts, tasks
src/ui/                  shared UI: settings, editor, note rendering, styles
src/popup/               toolbar popup
src/history/             Your board (the notes page): note view, AI search, action items, coaching
store/                   Chrome Web Store listing, privacy policy, package script
```

- 🔧 **Captions stopped working on a platform?** The fix almost always belongs in that platform's file in `src/content/adapters/`.
- ➕ **Adding a platform?** Add an adapter file, a `content_scripts` entry and host match in `manifest.json`, and a label in `src/ui/note.js`.
- 🧠 **Adding an AI engine?** Add a file in `src/lib/providers/` (exporting `MAX_CHARS` and `complete()`), register it in `src/lib/llm.js`, list it in `ENGINES` (and `KEYS` if it needs a key) in `src/ui/settings.js`, and add its host to `host_permissions` and the CSP `connect-src` in `manifest.json`.
- 📦 **Store build:** `powershell -ExecutionPolicy Bypass -File store\package.ps1` creates `dist/meeting-notes-<version>.zip`. Bump `version` in `manifest.json` first.
- 🦊 **Firefox (140+):** `powershell -ExecutionPolicy Bypass -File store\package-firefox.ps1` builds the Firefox zip from the same code. To try it, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on…** and pick the zip (it stays until Firefox closes). Everything Firefox-specific is in `src/lib/firefox.js` and `store/firefox/`.

Please keep two rules: **never add visible UI to a meeting page during a call** (it shows up in screen shares), and **don't add network hosts or dependencies** without discussing it in an issue first.

By contributing, you agree that your contributions are licensed under the Apache License 2.0.

---

## 📜 License

Meeting Notes is licensed under the [Apache License 2.0](LICENSE). © 2026 Sreerag R Nandan.

You're free to use, change and share it, including commercially. If you redistribute it or build on it, you must keep the [LICENSE](LICENSE) and [NOTICE](NOTICE) files with their credit, and mark the files you changed. The license doesn't let you use the Meeting Notes or o10d names to present your version as the original.

---

<p align="center">
  Meeting Notes is free. If it saves you time, you can <a href="https://buymeacoffee.com/sreeragrnandan">☕ buy me a coffee</a>.
</p>
