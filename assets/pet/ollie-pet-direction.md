# Ollie Pet Direction — Tide

**Status:** Selected concept direction

Concept reference: `ollie-pet-reference.png`

## Character idea

Ollie is a small, soft grey liquid bot with a low asymmetric body and a dark pill-shaped display. The display holds two pale eyes. A diagonal tide layer slopes upward to the right, where one blue glint lives. Ollie is quiet, curious, and physically responsive rather than hyperactive.

## Production rules

- Treat the Tide concept board as a direction, not as final animation art. `ollie-pet-reference.png` is the approved transparent runtime reference, while animation remains code-native.
- Rebuild the pet from a small set of deliberate, code-native cartoon shapes: outer gel body, diagonal tide layer, display, two eyes, and one blue glint.
- Use a muted fog-grey body, graphite display, off-white eyes, and a single cool-blue highlight.
- No furry texture, painterly rendering, chrome, glow, particles, or complex mechanical detail.
- Preserve the low left shelf, the higher right shoulder, the diagonal tide direction, and the wide display at every size and state.

## Motion language

- Idle: a slow one- to two-pixel tide settle and occasional staggered blink.
- Arrive: drop, shallow squash, tide rises a little, then settle and look around.
- Drag: body stretches softly toward the cursor; tide, display, and eyes lag slightly.
- Drop: short landing squash, tide sloshes upward, then recover and look up.
- Speak: eye movement plus a small rhythmic display pulse; no mouth is required.
- Leave: compress into a low puddle, slide or spring away, then hide.

## Acceptance check

At 64px, Ollie must still read as the same pet from the left-to-right tide direction, display placement, eye spacing, and one blue glint. New animations must modify these primitives rather than generate a new character image.
