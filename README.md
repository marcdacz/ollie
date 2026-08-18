# Ollie

Ollie is a little on-device companion for your Mac: part desktop pet, part gentle nudge, part tiny pocket of delight in the workday.

Choose a pet, place it where it feels at home, and let it pop in when there is something worth your attention. Ollie can remind you to stand up, drink water, take a breath, share a bit of trivia, or simply say something encouraging before slipping quietly away again.

Ollie is being made to feel like a companion, not a distraction. It should be playful when invited, useful when needed, and happily invisible when it is not.

Over time, Ollie will also let you create your own little routines: simple automations that connect an event to a helpful moment with your pet. Those routines stay understandable, editable, and firmly in your control.

## Development

The browser prototype uses `npm run dev`; `npm run storybook` shows the pet and
native-boundary contracts. The native macOS development loop is `npm run tauri:dev`.
Run `npm run tauri:test` for Rust domain tests and `npm run tauri:build` to make a
macOS app bundle (signing and notarization are intentionally a separate release step).

## A Few Promises

- Ollie works locally first, including its core reminders.
- Your pet is there for you, not for attention.
- Any powerful capability earns your clear permission.
- AI can help draft ideas, but you remain in charge of what runs.

## License

This project is licensed under the [Apache License 2.0](LICENSE).
