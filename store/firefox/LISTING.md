# Firefox Add-ons (addons.mozilla.org) submission: copy/paste sheet

Build: `powershell -ExecutionPolicy Bypass -File store\package-firefox.ps1` → `dist/meeting-notes-firefox-<version>.zip`
Submit: https://addons.mozilla.org/developers/ → **Submit a New Add-on** → **On this site** → upload the zip. Free.

- **Compatible with:** Firefox (desktop) only. Leave **Firefox for Android** unticked.
- **Source code question** ("Do you use minifiers, bundlers, transpilers…?"): **No.** The zip holds the original files.
- The add-on ID `meeting-notes@o10d.com` is permanent. Never change it, or updates stop reaching users.

**Name** (from the manifest; Firefox allows 45 characters, so it is shorter than in Chrome): Meeting Notes – free, local-first AI notes
**Summary:** Free, open-source meeting notes for Google Meet, Zoom and Teams. With local Ollama, it sends nothing off your computer.
**Add-on URL** (30 characters at most): meeting-notes-by-o10d
**Tags:** zoom, google
**Contributions URL:** https://buymeacoffee.com/sreeragrnandan
**Category:** Social & Communication. Leave "experimental" and "requires payment…" unticked.
**Support website:** https://github.com/sreeragrnandan/meetingnotes/issues
**Homepage:** https://www.o10d.com
**License:** Apache License 2.0
**Privacy policy:** tick that the add-on has one and paste `store/firefox/PRIVACY.txt` (the form shows plain text, so not the Markdown file). Keep it in sync with `store/PRIVACY.md`.
**Screenshots:** the same ones as Chrome, `store/screenshots/light/`.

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
• Optional cloud AI: you can pick Gemini (free key from Google AI Studio) or Claude (your own paid Anthropic key) instead. If you do, Firefox asks for your permission first, and then transcripts are sent to Google or Anthropic to write the notes.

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

Works in the browser versions of Google Meet, Zoom ("Join from your browser") and Microsoft Teams. Not the Zoom or Teams desktop apps.

Meeting Notes is free. If it saves you time: https://buymeacoffee.com/sreeragrnandan
Source code, bug reports and ideas: https://github.com/sreeragrnandan/meetingnotes
Made by o10d · https://www.o10d.com
```

**Notes to reviewer** (paste in Technical Details → Whiteboard; leave Developer Comments empty):
```
No build step, minified or remote code: the zip holds the original source, also at https://github.com/sreeragrnandan/meetingnotes
Only manifest.json is assembled by a small script (store/package-firefox.ps1), which merges manifest.json with store/firefox/manifest.json.

Data: with the default engine (Ollama) requests go only to http://localhost. Gemini and Claude are optional, use the user's own API key, and need the optional data_collection permission, which is requested when the user picks one of them. Without it nothing is sent (src/lib/llm.js, src/lib/firefox.js).

declarativeNetRequestWithHostAccess: one rule, limited to this add-on's own requests to localhost, sets the Origin header because Ollama rejects moz-extension:// origins.

To test:
1. Install. A welcome page opens.
2. Settings > AI engine > Gemini > paste a free key from https://aistudio.google.com/app/apikey and allow the data prompt.
   Or install Ollama (https://ollama.com/download) and run: ollama pull llama3.2
3. Join a call at https://meet.google.com/new and speak for a minute. Captions turn on automatically and the toolbar icon shows a dot.
4. Leave the call. The notes appear in the popup and on "Your board".
```

## Differences from the Chrome version
- "Ask each time": Firefox notifications have no buttons. Clicking the notification starts the notes; "No" is in the popup.
- Gemini/Claude: Firefox's own permission prompt comes first. From the popup, that setup opens on Your board, because answering the prompt closes the popup.
- Needs Firefox 140 or newer (the data permission prompt).

## Before every update
Bump `"version"` in `manifest.json`, run both package scripts, upload each zip to its store.
