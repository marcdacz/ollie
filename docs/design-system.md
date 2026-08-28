# Ollie Design System

Ollie has two complementary surfaces: a warm, low-distraction pet and a quiet settings experience. They share interaction, accessibility, spacing, and feedback rules while retaining different visual emphasis. Storybook is the source of truth for all visible product decisions and states.

## Non-negotiable rules

- Use semantic tokens from `src/design-system/tokens.css`; feature styles must not introduce raw colours.
- Use the 4-point spacing scale only: 4, 8, 12, 16, 24, 32, 40, and 48px. A repeated exception becomes a documented token.
- Use 12px or 16px inside compact groups and 24px or 32px between sections.
- Primary configuration containers, including workflow lists and settings, span the available main-content width. Keep their shared page inset and internal padding consistent; do not introduce narrower page-local maximum widths.
- Controls use the shared 40px default height or a documented 32px compact height. Pet bubble acknowledgement actions use the dedicated compact token.
- Preserve visible keyboard focus. Do not remove outlines without a token-based replacement.
- Every interactive component must specify default, hover, pressed, focus-visible, disabled, and pending states where it can be asynchronous.
- Status needs text and semantic treatment; colour alone never communicates success, warning, or failure.
- Pet bubbles use `--pet-usable-inset` and must be measured beside the pet’s face, never over it. Motion is short, state-driven, and reduced-motion-safe.
- Use `Button` for labelled actions and `IconButton` for one labelled icon action. Choose `primary`, `secondary`, `ghost`, or `danger`; choose the 40px default, 32px compact, or square icon size. Do not create a page-specific button family.
- Use a semantic theme (`data-ollie-theme`) when a surface needs a different visual character. Themes remap roles such as `--action` and `--surface`; components do not receive feature-specific colour classes.
- Extract a pattern only after its composition appears in at least two product locations. Patterns compose shared components; they do not reimplement their styles.

## Delivery contract

1. Add or update a Storybook story before connecting a visible interaction to Tauri; use that story, not an external reference image, as the review source of truth.
2. Include loading, empty, error, success, disabled, hover, focus, and pressed states that apply to the slice.
3. Run `npm run test:design-system`, `npm test`, `npm run test:visual`, and `npm run build` for a production-facing change.
4. Review relevant stories at normal and narrow widths. Snapshot changes must be intentional.
5. When introducing a component, add its complete state matrix to Storybook and extend `scripts/check-design-system.mjs` if a simple mechanical rule can prevent regression.

## Component and pattern map

- Foundations: `tokens.css` defines primitive values, semantic roles, layout geometry, and motion.
- Components: `components.tsx` owns reusable interaction contracts. It currently exports `Button`, `IconButton`, and `StatusMessage`.
- Patterns: `WorkflowActionBar.tsx` owns the repeated placement of workflow-level actions while its children remain shared buttons.
- Screens: screens import components and patterns; their stories are the review contract. They do not copy their markup into a Storybook-only version.

## Temporary exception

`DesktopProposal` is an exploratory, scoped dark workflow design. It now uses the semantic `workflow` theme for shared controls. Its remaining `--dp-*` values are isolated layout/surface migration debt; new shared controls must use design-system tokens and components rather than adding to that local family.
