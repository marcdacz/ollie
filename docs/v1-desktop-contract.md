# V1 desktop-pet contract

This contract is drawn from the **Native placement recovery** Storybook flow. It is
the only frontend/native boundary required for the first Tauri slice.

```ts
type PetPosition = { x: number; y: number };

interface OllieDesktopApi {
  getPetPlacement(): Promise<PetPosition | null>;
  savePetPlacement(position: PetPosition): Promise<void>;
  presentPetMessage(message: string): Promise<void>;
}
```

- Placement is a percentage within the usable pet surface; the native layer owns
  translating it to a specific macOS display and clamping it to the 16px inset.
- `presentPetMessage` makes the pet surface available but does not make it
  permanently visible. The frontend owns the short arriving/speaking/leaving
  sequence.
- Expected failures remain recoverable: no saved placement returns `null`; an
  unavailable persistence store returns a clear error and preserves the current
  placement.

This intentionally excludes schedules, workflows, network access, filesystem
access, secrets, and AI providers.
