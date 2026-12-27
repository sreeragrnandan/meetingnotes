# Privacy Policy — Meeting Notes by o10d (extension for Chrome and Firefox)

_Last updated: 27 December 2026_

Meeting Notes by o10d creates notes from the live captions of your Google Meet, Zoom and Microsoft Teams calls (web versions). Notes and transcripts are stored only on your computer. With the Ollama engine, the AI also runs on your computer and the extension sends nothing off it; the optional Gemini and Claude engines send transcripts to Google or Anthropic, as described below.

This policy covers the Meeting Notes extension for Chrome and Firefox only, not the o10d.com website.

## What the extension handles
- **Meeting captions.** While you're in a call, it reads the captions shown on screen (speaker names and what they said) and saves a transcript.
- **Notes and settings.** The notes it writes, your edits, your settings and, if you add them, your Gemini or Claude API key.

## Where your data is stored
Everything is stored **only in your browser**, in the extension's own storage, and is never synced. The developer (o10d) runs no servers for the extension, the extension collects no analytics, and the developer never receives your data.

## When data leaves your computer
- **Ollama (default):** transcripts go to Ollama running on your own computer (`localhost`). The extension sends nothing off your computer.
- **Gemini (optional, off by default):** if you pick *Gemini*, transcripts and notes are sent to Google's Gemini API (`generativelanguage.googleapis.com`) with your own API key, to write notes, answer your questions or review your contribution. Google's terms and privacy policy apply to that processing: https://ai.google.dev/gemini-api/terms. On Google's free tier, Google may use that content to improve its products.
- **Claude (optional, off by default):** if you pick *Claude*, transcripts and notes are sent to Anthropic's Claude API (`api.anthropic.com`) with your own API key, for the same purposes. Anthropic's terms and privacy policy apply to that processing: https://www.anthropic.com/legal/privacy.

**In Firefox,** the browser asks for your permission before the extension can send meeting text to Gemini or Claude. If you refuse, no meeting text is sent. You can withdraw the permission at any time in Firefox's add-on settings.

No other network requests are made. (Links such as "Buy me a coffee", o10d.com or the source code on GitHub only open a page in a new tab when you click them.) The extension's security policy blocks connections to any other address.

Your browser, operating system and the meeting service (which creates the captions) have their own privacy policies; this policy covers only what the extension does.

## What we don't do
- We don't sell your data, and we don't share it with anyone. The only transfer is the one to Google or Anthropic described above, if you pick Gemini or Claude.
- We don't use your data for advertising, credit decisions or any purpose other than the extension's meeting notes features.
- We don't read any page other than Google Meet, Zoom web client and Microsoft Teams pages.

## Your control
- Pause capture any time (*Settings → Take notes → Off*), choose *Ask each time*, or stop a single meeting from the popup.
- Skip meetings by name and delete transcripts automatically after 7, 30 or 90 days (*Settings → Privacy*).
- Delete any note from *Your board* (the extension's notes page). Removing the extension from your browser deletes all of its data.
- Export all your notes with *Settings → Backup*. Backups never include your API keys.

## Other people in your meetings
Captions include what other participants say. Please tell them you are taking AI notes and follow your organisation's rules and local law on recording and transcription.

## Contact
Questions: hello@o10d.com · https://www.o10d.com
