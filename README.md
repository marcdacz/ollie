# Ollie

Ollie is a little on-device companion for your Mac: part desktop pet, part gentle nudge, part tiny pocket of delight in the workday.

Choose whether Ollie peeks from the bottom-left or bottom-right corner, pick a colour theme, and let it pop in when there is something worth your attention. Ollie can remind you to stand up, drink water, take a breath, share a bit of trivia, or simply say something encouraging before slipping quietly away again.

Ollie is being made to feel like a companion, not a distraction. It should be playful when invited, useful when needed, and happily invisible when it is not.

Over time, Ollie will also let you create your own little routines: simple automations that connect an event to a helpful moment with your pet. Those routines stay understandable, editable, and firmly in your control.

## Development

Install dependencies with `npm install`, then use the fastest loop for the change
you are making:

- `npm run dev` runs the browser preview at the reported local URL.
- `npm run storybook` runs the pet and settings stories, including the custom-message flow.
- `npm test` runs Storybook interaction tests.
- `npm run build` type-checks and produces the production frontend build.
- `npm run tauri:dev` runs the native macOS app.
- `npm run tauri:test` runs Rust domain tests.
- `npm run tauri:build` produces a macOS app bundle. Signing and notarization are a separate release step.

## Current pet experience

- Ollie has a transparent desktop surface and stays fixed to the selected bottom corner; it is not draggable.
- The pet can use the Slate, Midnight, or Sage colour themes.
- A test message plays Ollie's peek, eye-roll, blink, and hide sequence.
- A message can require acknowledgement. In that mode, Ollie stays visible and repeats the eye-roll/blink loop until the user selects **OK**, then hides.

## A Few Promises

- Ollie works locally first, including its core reminders.
- Your pet is there for you, not for attention.
- Any powerful capability earns your clear permission.
- AI can help draft ideas, but you remain in charge of what runs.

## License

This project is licensed under the [Apache License 2.0](LICENSE).
