# Ollie Project Instructions

Ollie means **On-device Local Life Interaction Engine**. It is a local-first macOS desktop pet that can become a programmable automation companion. The pet is the primary interaction surface. The menu bar is for configuration only.

## Design-First Workflow

- Use Storybook before app implementation for any visible UI or interaction.
- Treat stories as product contracts, not decorative demos.
- Start with user-visible states: hidden, arriving, idle, dragged, dropped, speaking, leaving, loading, empty, error, success, disabled, hover, focus, and pressed.
- For every approved story, record the minimum data contract it implies before adding backend code.
- Do not add Tauri commands, Rust modules, database tables, persistence files, endpoints, or workflow primitives until a story, technical spike, or documented platform requirement pulls them into scope.
- Keep YAML as a shareable/importable/exportable artifact generated from the UI. The UI is the primary authoring surface.
- Call the animated character a "pet", not a mascot.

## Storybook Standards

- Use Vite, React, TypeScript, Storybook, and Vitest for the prototype.
- Mock Tauri APIs in Storybook and tests; Storybook must run without a Rust backend.
- Prefer stories that show real product states over generic component galleries.
- Use Storybook interaction tests for flows such as test message, reminder validation, import warning preview, and drag/drop behavior.
- Keep design tokens explicit: spacing, typography, color, surfaces, borders, radii, focus, z-index, timing, easing, and reduced motion.
- Use a 4-point spacing system unless platform constraints require an exception.
- Dense configuration surfaces should stay quiet and scannable; the pet experience can be more playful.
- Verify keyboard focus, contrast, hit targets, text wrapping, responsive behavior, and reduced-motion behavior before calling a story accepted.

## Design System Enforcement

- Treat `docs/design-system.md` as the durable UI delivery contract and `src/design-system/tokens.css` as the sole source of shared visual values.
- Use semantic tokens and the documented 4-point scale; do not introduce raw feature colours or unexplained repeated spacing values.
- Build visible work from shared patterns before adding page-local CSS. New interactive patterns need default, hover, pressed, focus-visible, disabled, and pending states where applicable.
- Every visible slice needs a Storybook contract before Tauri integration. Storybook is the source of truth for visible product decisions, including applicable loading, empty, error, success, disabled, hover, focus, and pressed states.
- Run `npm run test:design-system`, `npm test`, `npm run test:visual`, and `npm run build` before handing off a production-facing UI change. Review relevant stories at normal and narrow widths.
- Keep pet-specific geometry deliberate: the pet and bubble stay within the 16px usable inset, bubbles sit beside the face, and all pet motion honours reduced-motion preferences.

## Local Development Loop

- Install dependencies: `npm install`.
- Run the Storybook prototype: `npm run storybook`; use the localhost URL reported by Storybook.
- Run the standalone Vite preview: `npm run dev`.
- Run the full Storybook interaction suite: `npm test`. The first run on a new machine also needs `npx playwright install chromium`.
- Validate the production frontend build: `npm run build`.
- Validate the static Storybook build: `npm run build-storybook`.
- Run the native macOS app: `npm run tauri:dev`.
- Run Rust domain tests: `npm run tauri:test`.
- Validate a native macOS bundle: `npm run tauri:build`.
- Keep the fastest useful loop first: change a story, view it in Storybook, run focused tests, then verify the integrated macOS behavior when that runtime exists.
- Vite owns emitted frontend assets. Keep TypeScript in `noEmit` mode so generated JavaScript never shadows the authored `.ts` or `.tsx` source files.
- When Tauri is introduced, add its macOS development, Rust unit-test, and packaging-validation commands here in the same change.
- Update this section in the same change that adds or renames a script, test target, or required local dependency.

## macOS Pet Surface

- The v1 pet uses a transparent window and is distributed directly as a signed and notarized macOS app. Do not target the Mac App Store unless the window model is explicitly revisited.
- The pet follows the user across Spaces and hides while another app is full screen.
- The pet surface must not steal keyboard focus. Only visible pet pixels and visible bubble controls may receive pointer input; transparent surroundings must pass through to the desktop.
- Keep the pet and speech bubbles within a 16px usable-surface inset. Speech bubbles must be positioned from their measured rendered bounds beside, never over, the pet's face: choose the roomier horizontal side, clamp the final placement, and align the side-tail's vertical offset to the mouth anchor.
- The default interaction ends with the pet leaving and hiding. Persist placement, not a permanently visible idle pet.
- Keep the cat's drag reaction playful and comfortable: a light scruff hold, a short gentle landing, then shake, groom, look, and jump away.

## Tauri 2 Practices

- Keep the Tauri command boundary narrow, typed, and explicit.
- Prefer async commands for work that can block the UI.
- Return `Result<T, E>` from fallible commands and serialize useful errors for the frontend.
- Use Tauri capabilities with least privilege. Scope permissions by window label and avoid merging broad capabilities across unrelated windows.
- Keep separate windows/webviews for separate trust levels where practical, such as pet surface, settings, workflow import review, and future advanced editor.
- Do not expose remote sources to Tauri APIs unless there is a documented need and explicit review.
- Use `tauri.conf.json` for runtime, build, bundle, window, tray/menu, and plugin configuration.
- Keep frontend scripts in `package.json` and Rust dependencies in `src-tauri/Cargo.toml`.
- Use Tauri mocks for frontend tests that need IPC behavior, and clear mocks between tests.
- Use end-to-end app tests only after the Storybook prototype and command contracts are stable.
- Do not enable production devtools for macOS distribution.

## Rust Practices

- Model domain concepts with small typed structs and enums before reaching for strings or dynamic maps.
- Keep IO, macOS/Tauri integration, and pure domain logic in separate modules.
- Use `Result` for expected failure and `panic!` only for programmer errors or unrecoverable invariants.
- Create meaningful error types; do not use `()` as an error type.
- Prefer pure functions for validation, workflow parsing, scheduling decisions, and permission checks so they can be unit tested without Tauri.
- Keep shared mutable state behind clear ownership boundaries managed by Tauri state or an application service.
- Avoid shell execution and broad filesystem/network access in early phases.
- Add tests close to the risk: Rust unit tests for domain logic, frontend tests for component behavior, Storybook interaction tests for product flows.
- Document public Rust APIs with short examples once they become reusable project primitives.

## Product Guardrails

- Core reminders and workflows must work without OpenAI, Codex, Ollama, or internet access.
- AI integration is optional and should propose editable workflows rather than silently creating runnable automation.
- Web access, secrets, filesystem watches, shell execution, and shared workflows require clear permission review.
- The first proof of value is a smooth, draggable pet that remembers its placement and has a polished manual "say something" action.
- Choppy movement, intrusive behavior, confusing permissions, or UI that feels secondary to backend cleverness are product failures.

## Learning Loop

Each substantial technical discussion should include:

1. The concept.
2. A small Ollie-specific worked example.
3. The decision and trade-off.
4. The implementation impact.

Favor learning through small spikes and visible prototypes over large invisible architecture.
