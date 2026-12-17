# Chrome Web Store submission — copy/paste sheet

Dashboard: https://chrome.google.com/webstore/devconsole → **New item** → upload `dist/meeting-notes-<version>.zip` (made by `store/package.ps1`).

---
## Package tab
Nothing to fill in; it reads `manifest.json`.

---
## Store listing tab

**Name** (from manifest): Meeting Notes
_Avoid "Google Meet" / "Zoom" / "Teams" in the name (trademarks); mention them only in the description._

**Summary** (from the manifest description, max 132 characters):
Free, private meeting notes for Google Meet, Zoom and Microsoft Teams. Runs on Chrome's built-in AI, Ollama or Gemini.

**Category:** Productivity → Workflow & planning tools
**Language:** English

**Description:**
```
Meeting Notes turns your Google Meet, Zoom and Microsoft Teams (web) calls into clear notes, without bots joining your call and without sending your meetings to anyone's servers.

When you leave a call, AI writes a summary, key points, decisions, action items and open questions, with a title that says what was actually discussed.

FREE AND PRIVATE BY DEFAULT
• Runs on Chrome's built-in AI or Ollama, free AI models on your own computer. Your meetings never leave your machine.
• No setup on most computers: Chrome AI needs only a one-click model download.
• Prefer the cloud? Pick Cloud to use Gemini with a free key from Google AI Studio.
• No account, no servers, no analytics. Notes are stored only in your browser.

AUTOMATIC
• Captions turn on by themselves; notes are written when the meeting ends.
• Always, ask each time, or off. Skip meetings by name (e.g. "1:1, HR").
• Nothing appears on the meeting page during the call, so screen shares stay clean.

MORE THAN NOTES
• Assess my contribution: private feedback on how you took part, where you could add more, and how to grow technically and in communication before the next meeting.
• AI search across all meetings: "all notes discussing vendor onboarding".
• Ask about one meeting: "What did we decide about pricing?"
• All action items from all meetings in one place; tick them off.
• Recurring meetings: notes include what changed since last time.
• Note styles (stand-up, 1:1, client call, interview, brainstorm), custom instructions and a glossary for names captions get wrong.
• Edit notes and transcripts with find & replace; rename speakers; copy formatted for email, Slack or Docs; download as Markdown; backup and restore.

HOW IT WORKS
The extension reads the live captions Meet, Zoom and Teams show on screen. Please let the people in your meeting know you are taking AI notes.

Works in the browser versions of Google Meet, Zoom ("Join from your browser") and Microsoft Teams, including installed Meet app windows. Not the Zoom or Teams desktop apps.

Meeting Notes is free. If it saves you time: https://buymeacoffee.com/sreeragrnandan
```

**Graphics** (you make these; Chrome screenshots at 1280×800 work well):
- Store icon 128×128: `icons/icon128.png`
- Screenshots (1–5, **1280×800** or 640×400 PNG/JPEG): popup with latest note · All notes page with a note · "How did I do?" review · Action items page · Settings with Chrome AI ready. Use a test meeting, not real colleagues' conversations.
- Small promo tile 440×280: `store/promo-440x280.png`

**Official URL / Homepage:** optional (e.g. a GitHub repo).
**Support URL:** optional (e.g. GitHub issues or a contact page). Don't use the donation link here; it belongs in the description.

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

_Gemini is a user-enabled service the user connects with their own key, which is an approved use case ("to provide the item's single purpose"). Say so in the privacy policy (already done)._

**Privacy policy URL:** host `store/PRIVACY.md` publicly (GitHub Pages, a public GitHub file, Google Sites or a public Google Doc) and paste the link. Fill in the contact email first.

---
## Distribution tab
- **Visibility:** start with **Unlisted** (only people with the link) to test with colleagues; switch to Public later.
- **Regions:** all.
- **Pricing:** free.

---
## Test instructions (for the reviewer)
```
1. Install the extension. A welcome page opens.
2. Easiest AI setup: Settings → AI engine → Cloud → paste a Gemini API key from https://aistudio.google.com/app/apikey (free).
   On a capable computer (Chrome 138+): Settings → AI engine → On device → Download AI model.
   Alternatively install Ollama (https://ollama.com/download) and run: ollama pull llama3.2
3. Join any Google Meet call in Chrome (meet.google.com/new) and speak for a minute. Captions turn on automatically;
   the toolbar icon shows a red dot and the popup shows the latest captured lines.
4. Leave the call. A notification says the notes are ready; open the popup or "All notes".
No account or login is needed for the extension itself.
```

---
## Before every update
1. Bump `"version"` in `manifest.json`.
2. Run `store/package.ps1`, upload the new zip on the **Package** tab, **Submit for review**.
