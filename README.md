# Meeting Notes

A small Chrome extension that writes notes for your **Google Meet**, **Zoom** and **Microsoft Teams** (web) calls.
It's free, needs no account, and keeps your data on your computer.

It reads the call's live captions. When you leave, AI writes a summary, key points, decisions, action items and open questions.

- **Free and private by default.** Uses Chrome's built-in AI (Gemini Nano) or [Ollama](https://ollama.com), both on your own computer.
- **Gemini if you want it.** Pick *Cloud* (Gemini) and paste a free key from Google AI Studio.
- **Always, ask each time, or off.** You choose whether meetings are captured automatically.
- **Transcript only, if you prefer.** Turn off *Always prepare notes* and only the transcript is saved, with nothing sent to any AI. Click *Write notes* later on any meeting you want notes for.
- **Titles that say what was discussed,** such as "Vendor onboarding flow and Q3 hiring", not the calendar name.
- **Quick access.** The toolbar popup (or **Alt+Shift+N**) shows the latest note with a *Copy* button.
- **History.** One page with every note: search, copy, download as Markdown, regenerate, delete.
- **Edit notes and transcripts.** The Notes and Transcript sections each have *Copy* and *Edit*. The editor has find (Ctrl+F), find and replace (Ctrl+H) with match case and whole word, undo/redo, copy/paste and a word count. Save with Ctrl+S. You can also edit the title.
- **AI search.** Ask questions across all your meetings, such as "all notes discussing vendor onboarding", and get an answer that cites the meetings it came from.
- **Ask about one meeting.** Each note has a question box: "What did we decide about pricing?"
- **Assess my contribution.** On any meeting, click *✦ Assess my contribution* for private feedback: your share of talk time, what went well, where you could have added more, how to grow technically and in communication, and what to prepare for the next meeting.
- **Action items in one place.** *☑ Action items* lists every task from every meeting. Tick them off there, in a note, or in the popup.
- **Recurring meetings.** Meetings with the same calendar name form a series. New notes include a *Since last time* section, and while you're in the call the popup shows last time's open items.
- **Note styles and glossary.** Choose General, Stand-up, 1:1, Client call, Interview or Brainstorm, add your own instructions, and list names or terms captions get wrong (such as "MinKYB").
- **Rename speakers** across a meeting's transcript and notes.
- **Copy formatted.** *Copy* keeps headings and bullets when pasted into email, Slack or Google Docs. *Copy Markdown* gives plain text.
- **Backup and restore** all notes as one file.

Meeting Notes is free. If it saves you time, you can [☕ buy me a coffee](https://buymeacoffee.com/sreeragrnandan).

## Install
1. Open `chrome://extensions` and switch on **Developer mode**.
2. Click **Load unpacked** and pick this folder.
3. Pin the extension. A welcome page opens to help you choose an AI engine.

## Choose an AI engine
Under **AI engine** in settings, pick **On device** (Chrome AI or Ollama; switch between them inside the card) or **Cloud** (Gemini). On first install the extension picks for you: Ollama if it's already set up, otherwise Chrome AI if this computer can run it.

**Chrome AI (free, local, no setup)**
Chrome 138+ includes Gemini Nano, a small AI model that runs on your computer. Click **Download AI model** once (about 4 GB; Chrome reports only a percentage, so the sizes shown are estimates) and it works offline after that. It needs Windows 10/11, macOS 13+, Linux or a Chromebook Plus, 22 GB of free disk space, and a graphics card with more than 4 GB of memory (or 16 GB of RAM). It's best for meetings in English, Spanish, Japanese, German or French. Settings tell you if your computer can't run it. Notes are shorter than Gemini's, and long meetings are summarized in parts.

**Ollama (free, fully local, more model choice)**
If Ollama isn't installed, the extension's settings show a step-by-step guide for your system (Windows, macOS or Linux) and turn green by themselves once it's ready. The steps:

*Windows*
1. Download https://ollama.com/download/windows, run **OllamaSetup.exe** and click **Install**. Ollama starts by itself (llama icon near the clock). If it's not there, open **Ollama** from the Start menu.
2. Press the Windows key, type **PowerShell**, press Enter, and run `ollama pull llama3.2`. This downloads about 2 GB once. Wait for **success**.

*macOS*
1. Download https://ollama.com/download/mac, open it and drag **Ollama** into **Applications**. Open it; a llama icon appears in the menu bar.
2. Press ⌘ Space, type **Terminal**, press Enter, and run `ollama pull llama3.2`.

*Linux*
1. Run `curl -fsSL https://ollama.com/install.sh | sh`. It runs as a service; if not, start it with `ollama serve`.
2. Run `ollama pull llama3.2`.

`llama3.2` runs on most laptops (8 GB RAM). With 16 GB or more, `ollama pull qwen2.5:7b` writes better notes; pick it in the model list in settings. Keep Ollama running while you use the extension; it starts with your computer by default.

**Gemini (optional: faster, cloud)**
Pick **Cloud** under *AI engine* in settings. A dialog links to https://aistudio.google.com/app/apikey, where you click *Create API key* and paste the key back.
With Gemini on, transcripts are sent to Google. On Google's free tier, Google may use that content to improve its products.

## Using it
- **Captions must be on.** The extension tries to turn them on for you on Meet and Teams. If it can't, the popup shows how. On Teams that's *More (…) → Language and speech → Show live captions*.
- **Zoom:** join with *Join from your browser* (the Zoom desktop app isn't supported). Click *Captions (CC) → Show captions*; the host must allow captions. Zoom's subtitles don't include names, so for speaker names also open *View full transcript* at the start of the meeting.
- **The popup shows the last few captured lines** while you're in a call, so you can check capture is working.
- **Nothing appears on the meeting page during the call,** so people you share your screen with can't tell. When you leave, a short ✓ capsule confirms the meeting was saved.
- **Status shows on the toolbar icon:** a red **●** while taking notes, an amber **!** if no captions are coming in (open the popup for the fix), and **?** when Ask mode is waiting for your answer.
- **Ask mode** sends a notification with *Take notes* / *Not now* buttons. You can also answer from the popup.
- **Stop** a recording from the popup.
- Leave the call and the notes are ready within seconds to a few minutes, depending on the model. A notification tells you when.
- **Assess my contribution:** Meet labels you "You". On Teams and Zoom you appear under your name, so add it under *Settings → Personalize notes → Your name in meetings*.
- **AI search:** on the *All notes* page, type a question and press **Enter** (or click *✦ Ask AI*). Typing alone filters the list by keyword. AI search reads both notes and transcripts. Chrome AI and Ollama read the best-matching meetings; Gemini can read nearly all of them at once.

## Privacy and security
- There are no servers and no analytics. Everything is stored in `chrome.storage.local`, which is never synced.
- Chrome AI runs inside Chrome on your computer. Otherwise the extension only talks to `localhost` (Ollama) and, when you turn it on, Google's Gemini API. The manifest's content security policy enforces this.
- Your Gemini key stays in this browser. Scripts running on meeting pages never see it. Backups never include it.
- *Settings → Privacy* lets you skip meetings by name (for example "1:1, HR, Interview") and delete raw transcripts after 7, 30 or 90 days while keeping the notes.
- Notes are deleted if you uninstall the extension. Use *Settings → Backup* to keep a copy.
- Let other people in the call know you're taking AI notes.

## Troubleshooting
| Problem | Fix |
|---|---|
| "This computer can't run Chrome's built-in AI" | Your device is below Chrome's requirements, or an admin turned it off. Use Ollama or Gemini |
| "Chrome's AI model isn't downloaded yet" | Settings → AI engine → On device → **Download AI model**, wait for Ready, then click **Retry** on the note |
| "Ollama isn't installed or isn't running" | Follow the guide in settings. If it's installed, open Ollama from the Start menu / Applications, or run `ollama serve` |
| "Ollama blocked the request (403)" | Windows: `setx OLLAMA_ORIGINS "chrome-extension://*"`. macOS: `launchctl setenv OLLAMA_ORIGINS "chrome-extension://*"`. Then quit and restart Ollama |
| No notes after a meeting | Captions were off, or fewer than 25 words were captured |
| Captions are on but nothing is captured | Meet, Zoom or Teams changed their page. Update the selectors in `src/content/adapters/` |

Limitations: works in the browser versions of Meet, Zoom and Teams only, not the Zoom or Teams desktop apps. Notes are only as good as the live captions.

## Publishing to the Chrome Web Store
Everything for the submission is in `store/`: `LISTING.md` (copy-paste text for every dashboard field), `PRIVACY.md` (privacy policy to host publicly), `promo-440x280.png`, and `package.ps1`, which builds `dist/meeting-notes-<version>.zip`. Bump `version` in `manifest.json` before each upload.

## Developing
See [AGENTS.md](AGENTS.md). It's a one-page map written so AI coding agents (and people) can change things without reading the whole codebase.
