// All prompt text: note styles, title rule, glossary/instructions, AI search, contribution review.

export const SYSTEM = `You turn raw meeting transcripts into clear, accurate meeting notes.
The transcript comes from live auto-captions, so expect recognition errors and missing punctuation: infer the intended meaning, but never invent facts, names, numbers or dates.
Write in the same language as the transcript. Output Markdown only, with no preamble.`;

const TITLE = `# <title naming the main topics actually discussed, max 8 words, e.g. "Vendor onboarding flow and Q3 hiring plan". Never reuse the calendar name or generic words like "sync", "call", "meeting".>`;
const TASKS = '## Action items\n- [ ] **Owner** — task (due date if mentioned)';

// Every style keeps TASKS in the same format so the Action items page can find them.
export const STYLES = {
  general: { label: 'General', sections: `## Summary\n2-4 sentences on the purpose and outcome.\n## Key points\n- One line per important point.\n## Decisions\n- What was agreed.\n${TASKS}\n## Open questions\n- Unresolved issues.` },
  standup: { label: 'Stand-up', sections: `## Summary\n1-2 sentences.\n## Updates\n- **Person** — what they did and will do next\n## Blockers\n- **Person** — blocker, and who can help\n${TASKS}` },
  oneOnOne: { label: '1:1', sections: `## Summary\n2-3 sentences.\n## Topics\n- One line per topic and its outcome.\n## Feedback\n- Feedback given or received.\n## Decisions\n- What was agreed.\n${TASKS}\n## For next time\n- Topics to revisit.` },
  client: { label: 'Client call', sections: `## Summary\n2-4 sentences.\n## Client needs and pain points\n- ...\n## Questions they asked\n- ...\n## Commitments we made\n- ...\n${TASKS}\n## Risks\n- ...` },
  interview: { label: 'Interview', sections: `## Summary\n2-3 sentences.\n## Background\n- ...\n## Strengths\n- ...\n## Concerns\n- ...\n## Notable answers\n- ...\n${TASKS}` },
  brainstorm: { label: 'Brainstorm', sections: `## Summary\n2-3 sentences.\n## Ideas\n- Grouped by theme.\n## Favourites and decisions\n- ...\n## Open questions\n- ...\n${TASKS}` },
};

const format = s => `Use exactly this structure and omit any section that would be empty:\n${TITLE}\n${(STYLES[s.style] || STYLES.general).sections}`;

// Glossary, the user's own instructions and (for recurring meetings) the previous meeting's notes.
function extras(s, previous = '') {
  const out = [];
  if (s.glossary?.trim()) out.push(`Glossary — correct spellings of names and terms that captions may garble. Use exactly these spellings:\n${s.glossary.trim()}`);
  if (s.instructions?.trim()) out.push(`Extra instructions from the user (follow them unless they conflict with accuracy):\n${s.instructions.trim()}`);
  if (previous) out.push(`Notes from the previous meeting in this series. Add a "## Since last time" section right after Summary: which of its action items were discussed, done or still open.\n"""\n${previous.slice(0, 3000)}\n"""`);
  return out.length ? '\n\n' + out.join('\n\n') : '';
}

const header = n =>
  `Calendar name (context only, not the title): ${n.title}\nDate: ${new Date(n.startedAt).toLocaleString()}\nParticipants: ${n.participants?.join(', ') || 'unknown'}`;

export const notesPrompt = (note, transcript, s, previous) =>
  `${header(note)}\n\n${format(s)}${extras(s, previous)}\n\nTranscript:\n"""\n${transcript}\n"""`;

export const chunkPrompt = (part, i, total, s) =>
  `This is part ${i + 1} of ${total} of a meeting transcript. Extract concise Markdown bullet notes of everything important in this part: topics, facts, decisions, action items (with owner and due date) and open questions. Bullets only.${extras(s)}\n\nTranscript part:\n"""\n${part}\n"""`;

export const mergePrompt = (note, partials, s, previous) =>
  `${header(note)}\n\nBelow are notes from consecutive parts of one meeting. Combine them into final meeting notes and remove duplicates.\n\n${format(s)}${extras(s, previous)}\n\n${partials.map((p, i) => `### Part ${i + 1}\n${p}`).join('\n\n')}`;

/* ---------- AI search across notes (lib/ask.js) ---------- */
export const ASK_SYSTEM = `You answer questions about the user's past meetings using only the numbered meeting excerpts provided.
Be concise and specific. Cite the meetings you use like [2]. If the excerpts don't contain the answer, say so plainly; never guess.
If the question is about a time period, use the meetings dated in that period, and say so if there are none.
Answer in the language of the question. Output Markdown only, with no preamble.`;

export const askPrompt = (question, blocks, s, dates) =>
  `${dates}\n\nQuestion: ${question}${extras({ glossary: s.glossary })}\n\nMeetings:\n\n${blocks.join('\n\n---\n\n')}\n\n` +
  `Answer the question. If it asks to find or list meetings, give one bullet per relevant meeting with its [n] and one line on what was said about the topic.\n` +
  `End with a final line exactly like: SOURCES: 1, 3 (the numbers of the meetings you used, or SOURCES: none)`;

/* ---------- "Assess my contribution" (background/coach.js) ---------- */
export const COACH_SYSTEM = `You are a supportive but candid meeting coach. You review how one participant ("the user") took part in a meeting, from a transcript made by live auto-captions (expect recognition errors).
Be specific: point to concrete moments, paraphrase what was said, and give advice the user can act on. Never invent things that were not said.
Speak to the user as "you". Write in the language of the transcript. Output Markdown only, no preamble and no title.`;

export const coachPrompt = (note, st, transcript, s) =>
  `The user appears in the transcript as: ${st.label || 'not found (they may not have spoken). Focus on how they could engage'}.
Measured participation: ${st.myWords} of ${st.totalWords} words (${st.share}% of talk time), ${st.myTurns} of ${st.totalTurns} turns, ${st.speakers.length} speakers, longest turn ${st.longestTurn} words.

Meeting notes for context:
"""
${(note.notes || '(none)').slice(0, 4000)}
"""${extras({ glossary: s.glossary })}

Use exactly these sections:
## Snapshot
2-3 sentences: how the user showed up (role, influence, engagement), referring to the numbers above.
## What went well
- Specific strengths, each with the moment that shows it.
## Where you could contribute more
- Moments in this meeting where the user could have added value: a question to ask, data to bring, a decision to drive, someone to support or unblock.
## Technical growth
- Gaps in technical or domain depth visible here, what to learn or prepare, and how to add more technical value next time.
## Communication growth
- Only what this transcript shows: clarity, structure, brevity, listening, asking questions, assertiveness, handling disagreement, follow-through. For each, show a better way to say or do it.
## Before the next meeting
- [ ] Concrete preparation steps and talking points for the next or upcoming meeting on these topics.

Transcript${transcript.length < (note.transcript || '').length ? " (the user's turns with surrounding context)" : ''}:
"""
${transcript}
"""`;
