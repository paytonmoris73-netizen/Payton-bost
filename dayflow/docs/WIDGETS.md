# Home-screen widgets (not built)

DAYFLOW ships **no native widgets**, and nothing in the app pretends to be one.

Ready now:
- `src/logic/widgets.ts`: the data a widget would show (today's tasks, next event, progress, reminders), with deep links.
- Deep links: `dayflow://capture` opens Quick Capture, `dayflow://task?id=…` opens a task.

Still needed, none of which works in Expo Go:
1. A development build (`npx expo run:ios` / `run:android`).
2. iOS: a WidgetKit extension in SwiftUI, with an App Group to share the snapshot. A config plugin or
   `expo-widgets` can generate the target; check its status for your Expo SDK first. Building needs a Mac or EAS.
3. Android: an AppWidgetProvider (or Jetpack Glance) added through a config plugin.
4. Writing the snapshot to shared storage whenever tasks or events change, then asking the widget to reload.
5. Testing on real devices.
