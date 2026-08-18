export type PetState =
  | 'hidden'
  | 'arriving'
  | 'idle'
  | 'held'
  | 'gentle-drop'
  | 'land'
  | 'shake'
  | 'groom'
  | 'look'
  | 'speaking'
  | 'jump-away';

export interface PetPosition {
  x: number;
  y: number;
}

export const defaultPetPosition: PetPosition = { x: 72, y: 88 };
