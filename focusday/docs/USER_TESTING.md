# FocusDay user test plan

A three-week plan to find out, with real people, whether FocusDay is something they'll **use every day** and
**pay for**. It's built around what the app actually does today, and it measures from your own database, so you don't
need analytics trackers (the privacy policy promises none).

> **Be honest with yourself about what this can prove.** Ten people can tell you *why* things work or don't and
> where people get stuck. They cannot prove a market. Treat numbers here as directional, and the quotes as the real
> product.

## 1. What we need to learn

Four questions, in order. Each has a pass bar, **written down before the first session** so you can't talk yourself
into a good result afterwards.

| # | Question | How we'll know | Pass bar (edit before you start) |
|---|----------|----------------|----------------------------------|
| 1 | **Do they get it?** Can a stranger understand what it's for and get to a first plan alone? | 5-second test, observed first run | ≥ 7 of 8 reach a plan with no help; ≥ 6 of 8 describe it correctly in the 5-second test |
| 2 | **Is the plan believable?** Do they feel "I can actually do this today"? | Rating after the first plan (1 to 5) + their words | Median ≥ 4; ≤ 2 people say "too much" or "too vague" |
| 3 | **Do they come back?** | `npm run metrics`: finished tasks on 2+ and 3+ days, over the 7-day at-home phase | ≥ 4 of 8 finish tasks on 2+ days; ≥ 3 of 8 on 3+ days, without being nudged by you |
| 4 | **Would they pay?** | Their answers + a real purchase offer (section 7) | ≥ 3 of 8 say they'd pay *and* ≥ 1 actually pays when asked |

**Decide now what each outcome means:**

- **Go:** questions 1–3 pass, and at least some say they'd pay. → Fix the top issues, run round 2 with 5 new people, then think about launch.
- **Iterate:** 1 or 2 fails but people clearly have the problem. → Fix, re-test with 5 new people. Don't change everything at once.
- **Rethink:** people understand it and the plan is fine, but they don't come back or wouldn't pay. That's the most important failure: the product isn't solving a daily pain, and polishing won't fix it. Go back to the "what do they use today?" answers (section 5) and look for a different angle.

## 2. Who to test with

**8 people** for the moderated sessions, who then continue into the 7-day at-home phase. (Rule of thumb: ~5 people
surface most usability problems, so 8 leaves room for no-shows and a second pattern. It is *not* a statistical sample.)

**Who:** adults (18+) who often struggle to plan their day or start tasks. Many will have ADHD, but **don't require or ask
for a diagnosis**: it's health information, it excludes people who'd benefit, and you don't need it. Screen on behavior
instead (see the screener, appendix A). Aim for a mix: different ages, jobs, and at least 2 people who use a
phone more than a laptop.

**Not friends or family.** They'll be kind, and kind is useless here. Friends-of-friends who you've never talked to
about the idea are fine.

**Where to find them** (follow each community's rules; many ban recruiting posts without moderator approval, so ask first):

- ADHD communities and Discords where a moderator OKs a short research post
- ADHD coaches or therapists who'll share a notice with clients (never ask for client details)
- Your own wider network and social posts ("looking for people who find to-do lists overwhelming")
- Paid panels such as Prolific or UserInterviews, which can filter participants (check their current screeners and fees)

**Pay people.** Suggested range: **$30–50** for the 45-minute session and **$10–20** for finishing the 7-day follow-up
(adjust for your country). Pay even if someone stops partway. Say the amount up front.

## 3. Before you run anything: setup checklist

Real participants need the real thing. Check each box.

- [ ] **Real AI key.** Set `ANTHROPIC_API_KEY`. *Everything so far has only been tested in demo mode*, which is a
      simple stand-in planner. Real plan quality is the biggest unknown, so don't test without it. (Confirm the demo-mode
      badge is gone on a plan.)
- [ ] **Deployed over HTTPS** with `NODE_ENV=production`, `APP_URL` set to the real address, and `DATA_DIR` on a
      persistent disk.
- [ ] **Email works.** Set `SMTP_URL` and `MAIL_FROM`. Send verification emails to **Gmail, Outlook and iCloud**
      addresses and check they reach the inbox, not spam. *With verification on, a verification email stuck in spam
      stops a participant at step one.* Have the manual fix from appendix F ready anyway.
- [ ] **Stripe in test mode** (`sk_test_…`, a test price, and a webhook pointing at your deployed URL). Tell
      participants it's test mode and nothing is charged (test card `4242 4242 4242 4242`). Verify one full test
      upgrade and cancel yourself first.
- [ ] **Legal pages filled in.** Set the five `VITE_*` values before `npm run build`. Participants will read the
      privacy policy, so the yellow "Draft" banner shouldn't be showing. (And you should have had it reviewed.)
- [ ] **Backups** of the database file on a schedule. Participants' data is real.
- [ ] **You can see server errors** (hosting logs). In particular watch for "Couldn't build your plan", which
      means the AI call failed or returned something unreadable.
- [ ] **Fix the known issues in section 8 first**, so sessions aren't wasted on things you already know are broken.
- [ ] **Pilot with 2 people** (anyone, friends are fine for this one). You're testing *the session and the setup*, not the
      product. Fix whatever breaks, then start the real sessions.

## 4. The sessions (45 minutes, remote, moderated)

Video call with screen share, camera optional. Participants use **their own phone or laptop**, whichever they'd really
use. Ask permission to record (screen + voice). Offer a **no-recording, notes-only** option and don't make it awkward.

**ADHD-friendly logistics:** a text reminder the evening before and 1 hour before; a calendar invite with the link;
10-minute grace for lateness; easy rescheduling; and say plainly "you can pause, stop, or skip anything".

### Timeline

| Min | What |
|-----|------|
| 0–5 | Welcome, consent, how it works (script below) |
| 5–10 | Warm-up: how they plan their day today |
| 10–13 | 5-second test of the landing page |
| 13–30 | Tasks 1–3 (think aloud) |
| 30–38 | Pricing and trust |
| 38–45 | Wrap-up questions, explain the 7 days, thank them |

### Opening script (read it, don't improvise)

> "Thanks for doing this. I'm testing an app, **not you**. You can't do anything wrong, and if something's confusing
> that's the app's fault, which is exactly what I want to find out. I'll ask you to think out loud as you go. Please be
> honest, including if you don't like it. You won't hurt my feelings, and honest is the most useful thing you can give
> me. I won't be able to help much while you're using it, because I want to see what happens when I'm not there. If you
> want to stop or skip anything, just say so. Is it OK if I record the screen and your voice? The recording is only for
> me, it'll be deleted after [N days], and I'll only use your first name or a code in any notes."

### Warm-up (don't skip: it tells you who the competition is)

- "Walk me through how you decided what to do **yesterday**."
- "What do you use to keep track of things now? (Paper, notes app, a to-do app, calendar, nothing?)"
- "What's the most annoying thing about how that works?"
- "Have you ever paid for something to help with this? What? Did you keep using it?"

### 5-second test

Show **only the landing page**, for about 5 seconds, then hide it.

- "What do you think this is?"
- "Who do you think it's for?"
- "What would you do next?"

*Pass:* they say something like "a planner / helps organize my day". *Fail signals:* "a to-do list" (undifferentiated),
or can't say who it's for.

### Task 1: First plan (the most important 15 minutes)

> "Imagine it's the evening before a busy day. Use FocusDay to plan tomorrow. Use your **real to-do list** if you're
> comfortable, or this made-up one if you'd rather not share: *call the dentist, reply to Sam about the trip, laundry,
> finish Thursday's slides, buy a birthday gift, renew passport.*"

**Don't** tell them where to click. Watch for and note:

- Do they find the sign-up? Do they hesitate at email/password, or the consent line?
- **Verification email:** how long until it arrives? Do they find it? Do they come back to the tab?
- What do they type: neat list, or messy dump? (If they tidy it first, the "messy is fine" promise isn't landing.)
- Do they touch hours/energy? Do they understand them?
- First reaction to the plan: surprise, relief, doubt? Read their face and their words.
- **Ask after the plan appears:** "Does this feel doable for tomorrow?" "Anything here you'd change?" "How accurate are the time estimates?"
- Rate: "On 1 to 5, how realistic does this plan feel?" (write the number down.)

### Task 2: Doing a task

> "It's now tomorrow morning. Start the first task the way you would for real."

Watch: do they notice the tiny first step? Use the timer? Press **I'm stuck**? Ask them to try it if they don't, then ask
"was that helpful?" and "what did you expect to happen?". Note anything confusing about Done / Not now.

### Task 3: Make it a habit

> "Suppose you wanted this app to remind you each morning. Show me how."

Don't point at Settings. Did they find it unaided? Did the "Want a daily nudge?" card appear and did they read it?
(Reminders are emailed, so also ask: "Would an email work for you, or would you want a phone notification instead?"
This answer matters a lot.)

### Pricing and trust

- "Free has 1 plan a day. Pro raises that. Looking at the pricing, what do you think of it?" (Let them find the pricing section.)
- "**What would you expect to pay** for something like this, per month?" (Ask before they see the price if you can, then show it.)
- "At what price would this be **so cheap** you'd doubt it works? **A good deal? Getting expensive? Too expensive?**"
  (Four numbers. Write them down.)
- "If this cost [real price] a month, would you start paying **today**? What would need to be true?"
- Privacy: "Your to-do list goes to an AI service to make the plan. How do you feel about that?" Watch honestly:
  concern here is a *finding*, not an objection to argue with.
- "If you wanted to delete everything, where would you look?" (Tests the Settings → Your data discoverability.)

### Wrap-up questions

- "What's the **one** thing you liked most? The one thing you'd change first?"
- "How would you describe this to a friend?" (Their words become your landing page.)
- "If you could no longer use it, how disappointed would you be: very, somewhat, or not at all? Why?"
- "Anything I should have asked?"

Then explain the next 7 days (section 6), confirm the best way to reach them, and pay them for the session straight away.

### Moderator rules

- **Never defend or explain the product.** If they say "I didn't see that button": "tell me what you were looking for".
- Use "What did you expect to happen?" and "Tell me more about that." Avoid "Did you like it?" (leading).
- **Silence is data.** Count to five before helping.
- If they're stuck for 60+ seconds, note the exact spot, then give the smallest hint and write "needed hint".
- Write down what they **do**, which beats what they say. Someone who says "love it!" and never tapped the timer didn't.
- Don't promise it helps with ADHD or any health outcome. (Your own terms say it isn't treatment. Say that if asked.)

## 5. What to write down in every session

One row per observation. Use a spreadsheet; one tab per participant, one master tab.

| Participant | Minute | Where in the app | What happened (what they did / said, verbatim if possible) | Severity |
|---|---|---|---|---|

**Severity:**

- **Blocker:** couldn't continue without help (e.g. never found the verification email)
- **Major:** big hesitation, wrong turn, or confusion that cost over a minute
- **Minor:** small hiccup, cosmetic, or a preference
- **Delight:** visibly pleased, or something they'd tell a friend about (these tell you what to protect)

After **each** session, spend 10 minutes writing the top 3 things you learned while it's fresh. Don't wait until the end.

## 6. The 7 days at home (this is where the truth is)

A usability session tells you if it's *usable*. Only real life tells you if they *come back*.

- **Day 0:** end of the session. "Over the next week, use FocusDay whenever you'd normally plan your day, **only if it's
  genuinely useful**. Don't use it to be polite." Encourage turning on the morning email reminder. Tell them you'll
  look at **anonymous counts** of usage but never read their tasks.
- **Day 1, 3, 5:** *don't message them* unless you must. Your nagging would pollute the result. (They'll get the
  app's own reminder emails if they opted in, which is the realistic nudge.)
- **Day 3 (one message):** "Quick check-in, 2 questions, 1 minute: How's it going? 😊 / 😐 / 😞 and what's the one
  thing you'd change?" Reply optional.
- **Day 7:** 15-minute call or form. Ask:
  1. "Walk me through the last time you used it. What happened?"
  2. "Which days did you skip, and what was going on?"
  3. "Did the reminder email help, annoy you, or get ignored?"
  4. "What did you do instead on days you didn't use it?"
  5. "How disappointed would you be if it disappeared: very, somewhat, not at all?"
  6. "Would you pay for it? Show the real offer (section 7)."
- **Measure with `npm run metrics`** (appendix E): how many finished tasks on 2+ and 3+ different days, and who turned
  on reminders. *Behavior beats opinion:* if someone says "I'd definitely use this daily" and the numbers say they used
  it once, believe the numbers, and ask what happened.

## 7. Would they really pay? Test with a real offer

"I'd pay for that" is cheap. **Money is the real test.** At the day-7 wrap-up, make a real, low-pressure offer:

> "FocusDay is still early. If you'd like to keep using it, I can offer a founding price of **[price]** a month. It
> works exactly as shown, and you can cancel any time. No pressure at all. Would you like a payment link?"

Use a **real** Stripe price for this (live mode, a small pilot cohort) rather than test mode. Count how many accept.
*One real payer out of 8 is worth more than eight "I'd definitely buy it"s.* If everyone says yes and nobody pays,
that's your answer.

## 8. Things I'd check or fix before the first session

Known gaps from the build. Most can burn a whole session if you find them live.

1. **AI plan quality is unverified.** All tests ran in demo mode. Run `npm run check:ai` with your real
   `ANTHROPIC_API_KEY` set: it sends 12 varied brain-dumps (messy, very short, very long, emotional, Spanish, duplicates,
   not enough time, a planted instruction) plus 3 "I'm stuck" requests through the real planner, flags rule breaks
   (over the 70% time budget, too many tasks for the energy level, dropped items, long titles, weak first steps) and
   prints every plan. About 15 API calls. Then read every plan yourself. Look for padding, silly tasks, and
   plans that ignore the energy setting. Check the server log for parse failures.
2. ~~The upgrade screen promised unlimited "I'm stuck" help.~~ **Fixed:** it now shows Pro's real daily limits from the
   server (up to 20 plans and 100 "I'm stuck" a day), like the landing page, and no longer lists sync as a Pro perk
   (free accounts sync too).
3. ~~The focus timer can drift.~~ **Fixed:** it now computes time left from the clock, so locked phones and background tabs stay accurate. Still glance at it on a real phone.
4. **Only tested in desktop Chromium at phone size.** Test on a real iPhone (Safari) and a real Android phone.
   Pay attention to the time picker, the keyboard covering the text area, and signing in.
5. **Email deliverability** (section 3).
6. **Reminders are email only.** If participants say "I'd need a phone notification", that's a major finding: push
   notifications are the logical next build.
7. **One plan per day on the free tier.** A participant who wants to redo their plan in the session will hit the
   paywall. That's useful to observe, but have the quota reset ready (appendix F) so you can continue.
8. **Daily limits reset at midnight UTC**, not local time, so an evening user may see odd resets.
9. Plans **can't be edited by hand**: you can only complete, skip, or start over. Expect people to ask for it.

## 9. Making sense of it (week 3)

1. Pool every observation row. **Count how many participants** hit each problem. One person is an anecdote;
   3 of 8 is a pattern.
2. Rank patterns: Blockers first, then Majors by count.
3. Group the "what they use today" answers. Who do you really compete with?
4. Pull out their **own words** for the problem and the value. Use them in your landing page.
5. Fill the table in section 1 with the actual results and compare with your pre-written bars. No moving the goalposts.
6. Write a one-page decision: **Go / Iterate / Rethink**, the top five fixes, and what round 2 will test.

## 10. Looking after participants

- **Consent is real.** Plain language, and "you can stop any time and still get paid".
- **No diagnosis questions.** No health history. If someone volunteers it, don't probe or write it down.
- **Tell them what's collected:** their email and the app's data are covered by the Privacy Policy. In this study you
  also have notes and a recording.
- **Use codes** (P1, P2…) in notes. Keep recordings in one private place and **delete them** after the stated period.
- **Their to-do lists may be personal.** Always offer the made-up list. Never share a participant's content outside the team.
- **Don't claim it treats or helps ADHD.** It's a planning tool.
- **Delete test data afterwards,** or let participants delete their own accounts from Settings and tell them how.

## 11. Timeline

| When | What |
|------|------|
| Week 0 | Section 3 checklist and section 8 fixes. Write the pass bars. Pilot with 2 people. Start recruiting. |
| Week 1 | 8 moderated sessions (about 2 a day is plenty). Debrief note after each. Quick fixes only for true Blockers. |
| Week 2 | 7-day at-home phase for everyone. Day-3 check-in. Day-7 calls. Real payment offer. |
| Week 3 | Analysis, decision memo, and plan round 2. |

---

## Appendices

### A. Screener (4 questions, 2 minutes)

1. How old are you? *(Must be 18+.)*
2. "My to-do list or plans for the day often feel overwhelming, or I struggle to get started." *Never / Sometimes / Often / Almost always.* *(Include Often and Almost always.)*
3. What do you mostly use to plan your day now? *(Paper / phone notes / a to-do app / calendar / nothing.)*
4. Which device will you use for the session? *(Phone / laptop / both.)*

Don't ask about diagnoses or medication. Add a contact email and times they could do.

### B. Recruitment message (adapt to each community's rules)

> **Help test a new daily planner, paid**
> I'm building a planner for people who find to-do lists overwhelming. I'd love your honest reaction.
> It's a 45-minute video call (camera optional) plus using the app for a week, and I'll pay **$[X]** for the call and
> **$[Y]** for the week. I'm testing the app, not you. [Link to a 4-question form]. Thank you!

### C. Consent (read aloud and also send in writing)

> I'm [name], testing an app called FocusDay. The session lasts about 45 minutes. I'll ask you to use the app and
> talk about it. With your permission I'll record the screen and audio for my own notes; I won't share the recording and
> I'll delete it after [N days]. You can stop or skip anything at any time and you'll still be paid. I won't ask for
> health information. If you use the app with your own tasks, they are stored as described in the app's Privacy Policy
> and you can download or delete them under Settings. Do you agree to take part?

### D. Observation cheat sheet (keep next to you)

Landing: 5-second answer · scrolled to pricing? · clicked Start free or Sign in?
Sign-up: hesitation · read the consent line? · verification email time · found it? · returned to tab?
Plan: how they wrote the dump · touched hours/energy? · reaction to plan · realism rating (1–5)
Doing: saw the first step? · used the timer? · pressed "I'm stuck" (helpful?) · Done / Not now clarity
Habit: found Settings unaided? · saw the nudge card? · email vs notification preference
Pricing: expected price · 4 price points · would pay today? · privacy reaction · found delete?
Wrap: best thing · worst thing · "friend" description · disappointed if gone (very/somewhat/not)

### E. Measuring from your own data

From the project folder, on the machine that holds the database (set `DATA_DIR` to match your deployment):

```bash
npm run metrics
```

```bash
npm run metrics -- --since 2026-12-30
```

This prints aggregate counts only (no emails or plan text): sign-ups, confirmed emails, first plan, finished a task,
planned or finished tasks on 2+ and 3+ different days, reminders on, and Pro. Use `--since` to look at just the study
cohort. It counts people by account, so ask participants to use the email address you gave them in your notes, and map
your participant codes to accounts yourself (keep that mapping private).

### F. Admin commands you'll want during sessions

Each runs from the project folder with `DATA_DIR` pointing at your database. Replace the email.

**Manually confirm someone's email** (if the verification email is stuck in spam):

```bash
node --no-warnings -e "const {DatabaseSync}=require('node:sqlite');new DatabaseSync(process.env.DATA_DIR+'/focusday.db').prepare('UPDATE users SET email_verified_at=? WHERE email=?').run(Date.now(),process.argv[1])" person@example.com
```

**Reset someone's free daily limit** (so they can make another plan in the session):

```bash
node --no-warnings -e "const {DatabaseSync}=require('node:sqlite');new DatabaseSync(process.env.DATA_DIR+'/focusday.db').prepare('DELETE FROM usage WHERE user_id=(SELECT id FROM users WHERE email=?)').run(process.argv[1])" person@example.com
```

**Delete a participant's account and data after the study** (or have them do it under Settings → Delete my account):

```bash
node --no-warnings -e "const {DatabaseSync}=require('node:sqlite');const d=new DatabaseSync(process.env.DATA_DIR+'/focusday.db');d.exec('PRAGMA foreign_keys=ON');d.prepare('DELETE FROM users WHERE email=?').run(process.argv[1])" person@example.com
```

*(That last command doesn't cancel a Stripe subscription. For anyone who subscribed, cancel in the Stripe dashboard first.)*
