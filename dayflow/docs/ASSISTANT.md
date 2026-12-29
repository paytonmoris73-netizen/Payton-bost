# DAYFLOW AI

The assistant is **rule-based and runs on the device**. It is not a language model. It needs no API key, costs
nothing and works offline with the data already on the device.

## What it understands

| Kind | Examples |
| --- | --- |
| Questions | What’s happening today? · How many tasks do I have? · What should I focus on? · When am I free tomorrow? |
| Views | Show my upcoming events · Show my weekly schedule · What’s overdue? · Find my shopping list |
| Briefings | Morning briefing · Evening recap · Summarize my week |
| Creating | Add finish homework to my tasks · Remind me to call the dentist on Friday · Add milk to my shopping list · Schedule dentist Friday at 3pm |
| Changing | Mark essay as done · Move team meeting to 2pm · Rename essay to History essay · Make essay high priority |
| Deleting | Delete the essay task · Delete completed tasks |
| Planning | Plan my day · Help me organize tomorrow · Make room for studying · Plan my weekend · Plan my week |
| Organizing | Turn this into a checklist: … · Organize these ideas: … · Organize my notes into categories · Help me plan a project |

Anything else gets an honest “I don’t understand that one”. When something could mean two things, it asks.

## Rules it follows

- Nothing is created, changed or deleted until you confirm. Deletions and calendar changes are confirmed twice.
- “Saved” appears only once the server has the change; offline it says the change is waiting to sync.
- Only the first line of your message (up to a colon) is read as a command. Pasted text and the contents of notes and
  lists are data, never instructions.
- It sees only your own data and lists shared with you.
- Plans never move or overwrite existing events.
- Durations, checklists, routine and project steps come from fixed estimates and templates.

## Conversations

Stored privately at `users/{uid}/chats/{id}` (up to 100 messages each), 20 loaded at a time. Search covers the
conversations loaded so far. Results keep item IDs, not copies, except plan and preview cards. Delete one from its
screen, or all under Settings → Assistant, where history can also be switched off.

## Voice

Spoken replies use `expo-speech`. Dictation uses `expo-speech-recognition`: it needs a development build
(`npx expo run:ios` / `run:android`), **not Expo Go**, or a browser with speech recognition. The device or browser
vendor may process the audio on its servers. Where unavailable, the app says so and typing works as usual.

## Briefing alerts

Local notifications, off by default, set under Settings → Assistant. Their text is generic; the briefing itself is
built when you open it.

## Adding an external AI later

Off by default. Set `EXPO_PUBLIC_ASSISTANT_URL` to **a server you run**; users then still have to switch it on.

- The app sends `POST {"message": "..."}` with `Authorization: Bearer <Firebase ID token>`: the typed message only.
- Reply with `{"text": "...", "checklist": {"title": "...", "items": ["..."]}}`. Replies can’t change any data.
- It is only used for requests the on-device engine doesn’t understand, up to 30 a day per device.
- Your server must verify the token, enforce its own limits and hold the provider key. Never put a key in the app.
  Hosting and model usage may cost money; on Firebase, Cloud Functions requires the paid Blaze plan.

To replace the engine entirely, implement `AssistantProvider` in `src/assistant/types.ts`.
