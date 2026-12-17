# Privacy Policy — Meeting Notes (Chrome extension)

_Last updated: 16 December 2026_

Meeting Notes creates notes from the live captions of your Google Meet, Zoom and Microsoft Teams calls (web versions). It is built to keep your data on your own computer.

## What the extension handles
- **Meeting captions.** While you're in a call, it reads the captions shown on screen (speaker names and what they said) and saves a transcript.
- **Notes and settings.** The notes it writes, your edits, your settings and, if you add one, your Gemini API key.

## Where your data is stored
Everything is stored **only in your browser** (`chrome.storage.local`, never synced). The developer runs no servers, collects no analytics and never receives your data.

## When data leaves your computer
- **Chrome AI:** transcripts go to Chrome's built-in AI model (Gemini Nano), which runs on your own computer. Nothing leaves your machine. Chrome downloads the model from Google once; no meeting content is sent.
- **Ollama:** transcripts go to Ollama running on your own computer (`localhost`). Nothing leaves your machine.
- **Gemini (optional, off by default):** if you pick *Gemini*, transcripts and notes are sent to Google's Gemini API (`generativelanguage.googleapis.com`) with your own API key, to write notes, answer your questions or review your contribution. Google's terms and privacy policy apply to that processing: https://ai.google.dev/gemini-api/terms. On Google's free tier, Google may use that content to improve its products.

No other network requests are made. (The "Buy me a coffee" link in settings simply opens buymeacoffee.com in a new tab when you click it.) The extension's security policy blocks connections to any other address.

## What we don't do
- We don't sell, share or transfer your data to anyone.
- We don't use your data for advertising, credit decisions or any purpose other than making your meeting notes.
- We don't read any page other than Google Meet, Zoom web client and Microsoft Teams calls.

## Your control
- Pause capture any time (*Settings → Take notes → Off*), choose *Ask each time*, or stop a single meeting from the popup.
- Skip meetings by name and delete transcripts automatically after 7, 30 or 90 days (*Settings → Privacy*).
- Delete any note from the *All notes* page. Uninstalling the extension deletes all of its data.
- Export everything with *Settings → Backup*. Backups never include your API key.

## Other people in your meetings
Captions include what other participants say. Please tell them you are taking AI notes and follow your organisation's rules and local law on recording and transcription.

## Contact
Questions: [YOUR CONTACT EMAIL]
