# Chrome Web Store submission — copy/paste sheet

Dashboard: https://chrome.google.com/webstore/devconsole → **New item** → upload `dist/meeting-notes-<version>.zip` (made by `store/package.ps1`).

---
## Package tab
Nothing to fill in; it reads `manifest.json`.

---
## Store listing tab

**Name** (from manifest): Meeting Notes – free, open-source, local-first AI notes
**Publisher / developer name:** o10d. Set it in the developer dashboard (Account → Publisher display name); the listing shows it under the title, so the brand doesn't need to be in the name.
_Keep "local-first", not "on-device" or "private": only Ollama runs on the computer, and Gemini/Claude are opt-in cloud. Avoid "Google Meet" / "Zoom" / "Teams" in the name (trademarks); mention them only in the description._

**Summary** (from the manifest description, max 132 characters):
Free, open-source meeting notes for Google Meet, Zoom and Teams. With local Ollama, it sends nothing off your computer.

**Category:** Productivity → Workflow & planning tools
**Language:** English

**Description:**
```
Your meetings, on your board.

Meeting Notes by o10d turns your Google Meet, Zoom and Microsoft Teams (web) calls into clear notes, without bots joining your call.

When you leave a call, AI writes a summary, key points, decisions, action items and open questions, with a title that says what was actually discussed.

AT A GLANCE
• Free: no account or subscription.
• Open source (Apache 2.0): read the code at https://github.com/sreeragrnandan/meetingnotes
• Stored on your computer: notes and transcripts are kept only in your browser. The extension doesn't use any o10d servers or analytics.
• Local AI with Ollama: with Ollama, a free AI on your own computer, the extension sends nothing off your computer.
• Optional cloud AI: you can pick Gemini (free key from Google AI Studio) or Claude (your own paid Anthropic key) instead. If you do, transcripts are sent to Google or Anthropic to write the notes.

AUTOMATIC
• Captions turn on by themselves; notes are written when the meeting ends.
• Always, ask each time, or off. Skip meetings by name (e.g. "1:1, HR").
• Nothing appears on the meeting page during the call, so screen shares stay clean.

MORE THAN NOTES
• Assess my contribution: private feedback on how you took part, where you could add more, and how to grow technically and in communication before the next meeting.
• AI search across all meetings: "all notes discussing vendor onboarding" or "what did we decide last week?"
• Ask about one meeting: "What did we decide about pricing?"
• Your board: every meeting in one place, plus all action items from all meetings. Tick them off, filter them by person and date, and see your meetings and time in calls at a glance.
• Recurring meetings: notes include what changed since last time.
• Note styles (stand-up, 1:1, client call, interview, brainstorm), custom instructions and a glossary for names captions get wrong.
• Edit notes and transcripts with find & replace; rename speakers; copy formatted for email, Slack or Docs; download as Markdown; backup and restore.

HOW IT WORKS
The extension reads the live captions Meet, Zoom and Teams show on screen. Please let the people in your meeting know you are taking AI notes.

Works in the browser versions of Google Meet, Zoom ("Join from your browser") and Microsoft Teams, including installed Meet app windows. Not the Zoom or Teams desktop apps.

Meeting Notes is free. If it saves you time: https://buymeacoffee.com/sreeragrnandan
Source code, bug reports and ideas: https://github.com/sreeragrnandan/meetingnotes
Made by o10d · https://www.o10d.com
```

**Graphics** (you make these; Chrome screenshots at 1280×800 work well):
- Store icon 128×128: `icons/icon128.png`
- Screenshots (1–5, **1280×800**): ready-made in `store/screenshots/light/` and `store/screenshots/dark/` (popup, Your board with a note, AI search, Assess my contribution, Action items). They use a made-up sample meeting. Regenerate after UI changes with `python store/screenshots/kit/make.py`.
- Small promo tile 440×280: `store/promo-440x280.png`
- Promo video: make `store/video/meeting-notes-demo.mp4` with `python store/video/kit/make.py`, upload it to YouTube, and paste the YouTube link in **Global promo video**. It uses the same made-up sample meeting and original music.

**Official URL / Homepage:** https://www.o10d.com. Verify the domain in Google Search Console and link it in the developer dashboard so the listing shows o10d.com as a verified publisher.
**Support URL:** https://github.com/sreeragrnandan/meetingnotes/issues (or a contact page on o10d.com). Don't use the donation link here; it belongs in the description.
**Contact email (developer account):** hello@o10d.com

---
## Privacy tab

**Single purpose:**
```
Create meeting notes from the live captions of the user's Google Meet, Zoom and Microsoft Teams web calls, using a local or user-chosen AI model.
```

**Permission justifications:**

| Field | Paste this |
|---|---|
| storage | Saves the user's meeting notes, transcripts and settings locally in the browser. |
| unlimitedStorage | Transcripts of long meetings and a history of notes can exceed the default local storage quota. |
| notifications | Tells the user when notes are ready, and in "Ask each time" mode asks whether to take notes when a meeting starts. |
| declarativeNetRequestWithHostAccess | One rule, limited to the extension's own requests to http://localhost, sets the Origin header so the user's local Ollama AI server accepts requests from the extension. No other traffic is read or changed. |
| Host permission: http://localhost/*, http://127.0.0.1/* | Sends transcripts to Ollama, the AI model running on the user's own computer, to write notes. |
| Host permission: https://generativelanguage.googleapis.com/* | Only when the user turns on Gemini and enters their own API key: sends transcripts to Google's Gemini API to write notes. |
| Host permission: https://api.anthropic.com/* | Only when the user picks Claude and enters their own API key: sends transcripts to Anthropic's Claude API to write notes. |
| Content scripts (meet.google.com, *.zoom.us/wc (Zoom web client), teams.microsoft.com, teams.live.com, teams.cloud.microsoft) | Reads the captions displayed during the user's own calls to build the transcript, and turns captions on. Shows no UI during the call. |

**Are you using remote code?** No, I am not using remote code.

**Data usage — what the extension collects/handles** (tick):
- ☑ Personal communications (what is said in meetings, via captions)
- ☑ Website content (captions text on Meet/Zoom/Teams pages)
- ☑ Personally identifiable information (participant names shown in captions)
- ☐ everything else

**Certify all three:**
- ☑ I do not sell or transfer user data to third parties, outside of the approved use cases
- ☑ I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- ☑ I do not use or transfer user data to determine creditworthiness or for lending purposes

_Gemini and Claude are user-enabled services the user connects with their own key, which is an approved use case ("to provide the item's single purpose"). Say so in the privacy policy (already done)._

**Privacy policy URL:** https://www.o10d.com/meeting-notes/privacy. It is a page on the o10d website (`src/pages/MeetingNotesPrivacy.tsx`); keep it in sync with `store/PRIVACY.md` (Settings → About in the extension links there too).

---
## Distribution tab
- **Visibility:** start with **Unlisted** (only people with the link) to test with colleagues; switch to Public later.
- **Regions:** all.
- **Pricing:** free.

---
## Test instructions (for the reviewer)
```
1. Install the extension. A welcome page opens.
2. Easiest AI setup: Settings → AI engine → Gemini → paste a Gemini API key from https://aistudio.google.com/app/apikey (free).
   Or install Ollama (https://ollama.com/download) and run: ollama pull llama3.2
3. Join any Google Meet call in Chrome (meet.google.com/new) and speak for a minute. Captions turn on automatically;
   the toolbar icon shows a red dot and the popup shows the latest captured lines.
4. Leave the call. A notification says the notes are ready; open the popup or "Your board".
No account or login is needed for the extension itself.
```

---
## Before every update
1. Bump `"version"` in `manifest.json`.
2. Run `store/package.ps1`, upload the new zip on the **Package** tab, **Submit for review**.
