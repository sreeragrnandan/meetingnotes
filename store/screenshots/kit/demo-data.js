// Made-up sample data for the Chrome Web Store screenshots. Fictional team, fictional product ("Fernpost").
// The running joke: the office coffee machine. The clock is fixed to Friday 18 December 2026, so weekdays
// always match the dates in the text (Tuesday 5 January 2027 is the launch). The demo video sets its own clock via __NOW.
(() => {
  const RealDate = Date, base = new RealDate(2026, 11, 18, 10, 12).getTime(), loaded = RealDate.now();
  const nowMs = window.__NOW || (() => base + RealDate.now() - loaded);
  window.Date = class extends RealDate {
    constructor(...a) { if (a.length) super(...a); else super(nowMs()); }
    static now() { return nowMs(); }
  };

  const DAY = 864e5, MIN = 60e3;
  const at = (daysAgo, h, m = 0) => { const d = new Date(Date.now() - daysAgo * DAY); d.setHours(h, m, 0, 0); return d.getTime(); };
  const people = ['You', 'Priya Shah', 'Sam Okafor', 'Mei Lin'];

  const launch1 = {
    id: 'demo-launch-1', platform: 'meet', meetingName: 'Weekly launch sync', url: 'https://meet.google.com/abc-defg-hij',
    title: 'Beta feedback, pricing tiers and coffee budget',
    startedAt: at(14, 10), endedAt: at(14, 10, 31), participants: people, status: 'done', provider: 'ollama',
    notes: `## Summary
The team reviewed beta feedback for Fernpost 2.0 and agreed to launch with two pricing tiers instead of three. The office coffee machine came up after it leaked on Mei's desk.
## Key points
- Beta users love bulk invoicing; 3 of 12 found the pricing page confusing.
- Two tiers (Starter and Team) are easier to explain than three.
- The coffee machine is "making noises" and leaked on Mei's desk.
## Decisions
- Launch with Starter ($9/month) and Team ($29/month).
## Action items
- [x] **Priya** — Draft the new pricing page copy
- [x] **Mei** — Fix the CSV export bug reported in beta
- [ ] **Sam** — Get quotes for a new coffee machine
## Open questions
- Annual discount: 15% or 20%?`,
    transcript: `Priya Shah: Morning all. Beta feedback first, then pricing.
Mei Lin: Before we start, the coffee machine leaked on my desk again.
Sam Okafor: I'll get quotes for a new coffee machine this week.
Priya Shah: Thank you. So, beta users love bulk invoicing, but three of twelve found pricing confusing.
You: Could we drop to two tiers? Starter and Team.
Priya Shah: Agreed. Starter at nine, Team at twenty-nine.`,
  };

  const transcript2 = `Priya Shah: Okay, let's start. Launch date first, then the pricing page, then anything else.
You: I think maybe we could possibly push it a day? Monday the 4th, half of support is still on holiday.
Priya Shah: Good point. Tuesday the 5th then?
Sam Okafor: Tuesday works. Support is fully staffed from Tuesday.
You: Let's lock Tuesday the 5th.
Priya Shah: Done. Pricing page: two problems. The annual toggle shows monthly prices on mobile, and the Team button goes to the Starter checkout.
Mei Lin: The checkout link is a one-line fix. The toggle is a CSS thing, Priya has it.
Priya Shah: I'll fix both by Thursday the 31st.
You: What discount are we showing for annual?
Priya Shah: We left it open last time. I'd say twenty percent, it's simpler to explain.
You: Twenty percent works for me.
Mei Lin: Before launch I want to load-test checkout. Say five hundred concurrent sign-ups.
Priya Shah: Sounds sensible. The launch email goes to about forty-two hundred beta and waitlist people.
You: I can write the launch email, and the support FAQ. Draft by the 30th.
Sam Okafor: Support will love you. Sorry, one second. Did anyone else hear that?
Mei Lin: That's the coffee machine. It just made a sound like a dial-up modem.
Sam Okafor: And now it's completely dead. It's not turning on.
Priya Shah: Sam, where are we on the coffee machine quotes from last time?
Sam Okafor: I have three. The good one is three hundred and eighty dollars.
Priya Shah: Approved. Up to four hundred. Please buy it this week, it's clearly high priority.
Mei Lin: Who broke it, though?
You: Nobody is admitting anything.
Priya Shah: Last thing, do we announce on Product Hunt the same day?
Sam Okafor: Let's decide that next week. Thanks everyone.`;

  const launch2 = {
    id: 'demo-launch-2', platform: 'meet', meetingName: 'Weekly launch sync', url: 'https://meet.google.com/abc-defg-hij',
    title: 'Launch date, pricing page fixes and the coffee machine',
    startedAt: at(7, 10), endedAt: at(7, 10, 34), participants: people, status: 'done', provider: 'ollama',
    notes: `## Summary
The team set Tuesday 5 January for the Fernpost 2.0 launch, after two fixes on the pricing page. Halfway through, the office coffee machine stopped working, which turned into a quick budget decision.
## Since last time
- Done: pricing page copy drafted (Priya); it now needs the annual-discount fix.
- Done: CSV export bug fixed (Mei).
- Still open: coffee machine quotes (Sam). Now urgent.
## Key points
- Pricing page: the annual toggle shows monthly prices on mobile, and the Team button links to the Starter checkout.
- The launch email goes to about 4,200 beta and waitlist users.
- Support wants a short FAQ before launch.
- The coffee machine broke mid-meeting ("a sound like a dial-up modem").
## Decisions
- Launch on **Tuesday 5 January**, not Monday, so support is fully staffed.
- Annual discount is **20%**.
- A new coffee machine is approved, **up to $400**.
## Action items
- [ ] **Priya** — Fix the annual toggle and the Team checkout link (by Thu 31 Dec)
- [ ] **Mei** — Load-test checkout with 500 concurrent sign-ups
- [ ] **You** — Write the launch email and the support FAQ (draft by Wed 30 Dec)
- [ ] **Sam** — Buy the new coffee machine (high priority)
## Open questions
- Who broke the coffee machine?
- Do we announce on Product Hunt the same day?`,
    transcript: transcript2,
    coaching: {
      status: 'done', at: at(7, 10, 40), startedAt: at(7, 10, 39),
      stats: { label: 'You', share: 21, myTurns: 6, totalTurns: 24, myWords: 55, totalWords: 261, speakers: people, longestTurn: 20 },
      text: `## Snapshot
You spoke 21% of the time across 6 of 24 turns, mostly on the launch date and the launch email. You were constructive and helped decisions land, but left the pricing and checkout risks to Priya and Mei.
## What went well
- You moved the launch to Tuesday with a clear reason (support on holiday on Monday), which made the decision quick.
- You volunteered for the launch email and the FAQ before anyone was assigned.
## Where you could contribute more
- When Mei proposed load-testing 500 concurrent sign-ups, you could have asked what that number is based on, given an email to 4,200 people.
- The 20% annual discount was settled in one line. A question about margin would have shown ownership of pricing.
## Technical growth
- Learn the basics of how checkout is load-tested, so you can judge whether a test matches the expected launch traffic.
## Communication growth
- You said "I think maybe we could possibly push it a day?". Try: "Let's launch Tuesday, so support is fully staffed." Shorter, and it states the reason.
## Before the next meeting
- [ ] Bring a first draft of the launch email and the FAQ.
- [ ] Ask Mei for the load-test results before the meeting.
- [ ] Check with Sam whether the coffee machine has arrived. Team morale depends on it.`,
    },
  };

  const support = {
    id: 'demo-support', platform: 'zoom', meetingName: 'Support macros review', title: 'Refund macros and invoice error replies',
    startedAt: at(2, 11), endedAt: at(2, 11, 26), participants: ['You', 'Dana Ruiz', 'Sam Okafor'], status: 'done', provider: 'ollama',
    notes: `## Summary
Support reviewed reply macros for refunds and invoice errors ahead of the launch.
## Decisions
- Refunds within 14 days need no approval.
## Action items
- [ ] **Dana** — Rewrite the invoice-error macro in plain language
- [x] **You** — Share the launch FAQ outline with support`,
    transcript: 'Dana Ruiz: Let us go through the refund macros.\nYou: Refunds within fourteen days should need no approval.',
  };

  const design = {
    id: 'demo-design', platform: 'teams', meetingName: 'Design review', title: 'Dashboard empty states and onboarding checklist',
    startedAt: at(1, 15, 30), endedAt: at(1, 16, 5), participants: ['You', 'Mei Lin', 'Jonas Berg'], status: 'done', provider: 'ollama',
    notes: `## Summary
Jonas showed new empty states for the dashboard and a five-step onboarding checklist. The team chose the friendlier illustrations and cut the checklist to four steps.
## Key points
- New users see an empty dashboard for their first two days on average.
- Step 3 of the checklist ("connect your bank") had the most drop-off in tests.
## Decisions
- Ship the illustrated empty states.
- Make "connect your bank" optional.
## Action items
- [ ] **Jonas** — Final empty-state assets by Monday
- [ ] **Mei** — Make the bank step skippable`,
    transcript: 'Jonas Berg: Here are the new empty states.\nMei Lin: I like the friendlier ones.',
  };

  const hiring = {
    id: 'demo-hiring', platform: 'meet', meetingName: 'Hiring plan', title: 'Hiring a second support engineer in Q1',
    startedAt: at(3, 9, 30), endedAt: at(3, 9, 52), participants: ['You', 'Priya Shah'], status: 'done', provider: 'ollama',
    notes: `## Summary
Priya and you agreed to hire a second support engineer in Q1 to cover launch traffic and the European time zone.
## Action items
- [ ] **Priya** — Post the job description by 8 January
- [ ] **You** — List the top five support topics for the interview task`,
    transcript: 'Priya Shah: We need a second support engineer.\nYou: Ideally someone in Europe.',
  };

  const notes = [design, support, hiring, launch2, launch1];
  const store = {
    settings: { provider: 'ollama', ollamaModel: 'llama3.2:latest', mode: 'always', autoNotes: true },
    notesIndex: notes.map(({ id, title, meetingName, platform, startedAt, endedAt, status }) =>
      ({ id, title, meetingName, platform, startedAt, endedAt, status, updatedAt: endedAt }))
      .sort((a, b) => b.startedAt - a.startedAt),
  };
  for (const n of notes) store['note:' + n.id] = { ...n, updatedAt: n.endedAt };

  // A meeting in progress right now (the third launch sync), for the popup.
  const now = Date.now();
  store.live = {
    7: {
      tabId: 7, captions: 'ok', hint: '', updatedAt: now,
      meeting: { key: 'meet:abc-defg-hij', platform: 'meet', title: 'Weekly launch sync', url: 'https://meet.google.com/abc-defg-hij', startedAt: now - 12 * MIN },
      lines: [
        { s: 'Priya Shah', t: 'The annual toggle is fixed on mobile, and the Team button goes to the right checkout now.', at: now - 90e3 },
        { s: 'Sam Okafor', t: 'And the new coffee machine arrives on Monday.', at: now - 40e3 },
        { s: 'You', t: 'Then we are on track for Tuesday the 5th.', at: now - 10e3 },
      ],
    },
  };

  // AI search answer the mocked Ollama returns. [1] = last week's launch sync, [2] = the one before (ranked by keywords).
  const askAnswer = `The team **approved a new coffee machine, up to $400**, in last week's launch sync, right after the old one broke mid-meeting [1]. Sam owns buying it, marked high priority [1].

It first came up two weeks ago, when Sam was asked to get quotes after the machine leaked on Mei's desk [2]. Those quotes were still open a week later [1].

Still unresolved: who broke it [1].
SOURCES: 1, 2`;

  window.__DEMO = { store, askAnswer, models: ['llama3.2:latest', 'qwen2.5:7b'] };
})();
