# Design QA — desktop Storybook proposal

## Storybook contract

- Source of truth: `Desktop proposal/App shell` in Storybook.
- Reviewed state: Dashboard, with Dashboard selected in the rail; Upcoming and Recent activity panels visible.
- Viewport: 1440 × 1024 CSS pixels, browser density 1×.
- Review scope: navigation rail, dashboard primary action, Upcoming list, and Recent activity.

## Findings

No actionable P0, P1, or P2 findings.

- Fonts and typography: the story uses the system sans direction, compact 24px page title, and restrained 14–15px UI text. There is no truncation or unwanted wrapping at the review width.
- Spacing and layout rhythm: the 280px rail, content margins, two-column dashboard grouping, 16px compact gaps, and quiet 12px surface radii keep the two operational lists balanced.
- Colors and visual tokens: graphite canvas, raised purple-black surfaces, violet actions, cyan focus, and restrained success treatment implement the approved Ollie workflow direction.
- Assets: no raster imagery or decorative marks are required. UI icons use the existing MIT-licensed Storybook icon set and retain a consistent compact line treatment.
- Copy and content: dashboard strings, upcoming schedule, and completed activity labels match the approved content model.
- Interactions and accessibility: navigation, Visual editor/YAML tabs, OpenAI/Ollama enable toggles, and save feedback are keyboard-operable native controls with visible cyan focus. The Storybook interaction suite exercises those primary actions.
- Responsive check: CSS switches from rail/grid to stacked navigation and single-column panels at 900px/680px.

## Open questions

- Empty, loading, error, and disabled workflow/provider states are not yet separate proposal stories; they should be added before backend or Tauri work starts.
- Import/export behavior is represented as visible proposal controls only; their file-review workflow is intentionally out of scope for this front-end checkpoint.

## Implementation checklist

1. Review the dashboard, Workflow editor, and AI Providers stories with product feedback.
2. Agree the data contracts implied by the approved screens.
3. Add the remaining state stories before connecting the new shell to Tauri.

## Follow-up polish

- [P3] Add visual regression screenshots once the final screen content is agreed.

## Verification evidence

- `npm run build`: passed.
- `npm test`: 6 files and 23 tests passed.
- Browser-rendered primary interactions: Workflows navigation, YAML tab, Settings navigation, provider surface, and console check passed. The only console warning is a Storybook manager deprecation notice, not an app error.

final result: passed

---

# Design QA — workflow authoring extension

## Storybook contract

- Source of truth: `Desktop proposal/App shell — Workflow authoring` in Storybook.
- Viewport: 1440 × 1024 CSS pixels, browser density 1×.
- Reviewed states: workflow canvas, open searchable step picker, filtered `condition` result, nested `THEN` branch, and modal step editor.

## Findings

No actionable P0, P1, or P2 findings for the requested proposal scope.

- Layout and rhythm: the workflow list, editing canvas, nested branch, and 320px contextual picker have deliberate separation and 12–16px internal rhythm. The picker is contextual rather than a blocking modal, while editing uses a focused modal because it changes multiple step fields.
- Interaction and hierarchy: `Add step` opens a searchable command library; control flow reveals a visibly indented `THEN` branch; every step exposes an explicit edit action.
- Typography and colour: Ollie’s system-sans Pixierge palette is maintained. Command categories, result state, and focus all have visible non-colour cues through labels, grouping, and native controls.
- Accessibility: command search is a real input, picker close/edit/delete actions are labelled, the editor is a modal dialog, and inputs have visible cyan keyboard focus. Full screen-reader and focus-trap testing remains a follow-up implementation concern.
- Assets: no imagery is required for this workflow-authoring surface; existing consistent icon components are used for standard interface actions.

## Open questions

- The precise command vocabulary, parameter schema, variable scope rules, and YAML output are deliberately mocked. Those are the data contracts to agree before backend work.

## Verification evidence

- `npm run build`: passed.
- `npm test`: 6 files and 24 tests passed, including search, adding a command, and opening/updating the step editor.
- Browser check: filtered command result visible; no application console errors.

final result: passed
