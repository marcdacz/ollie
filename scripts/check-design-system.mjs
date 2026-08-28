import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const tokens = readFileSync(resolve(root, 'src/design-system/tokens.css'), 'utf8');
const components = readFileSync(resolve(root, 'src/design-system/components.css'), 'utf8');
const componentSource = readFileSync(resolve(root, 'src/design-system/components.tsx'), 'utf8');
const requiredTokens = [
  '--canvas', '--surface', '--surface-raised', '--surface-sunken', '--content', '--content-muted',
  '--border', '--action', '--action-hover', '--action-pressed', '--focus', '--status-success',
  '--status-warning', '--status-danger', '--pet-usable-inset', '--duration-fast', '--duration-normal',
];
const spacingTokens = ['--space-1', '--space-2', '--space-3', '--space-4', '--space-6', '--space-8', '--space-10', '--space-12'];

for (const token of [...requiredTokens, ...spacingTokens]) {
  if (!tokens.includes(`${token}:`)) throw new Error(`Missing required design token: ${token}`);
}

if (/#[0-9a-f]{3,8}\b/i.test(components)) {
  throw new Error('Component CSS must use semantic tokens rather than raw colour literals.');
}

for (const contract of ['ollie-button--primary', 'ollie-button--secondary', 'ollie-button--ghost', 'ollie-button--danger', 'ollie-button--compact', 'ollie-button--icon']) {
  if (!components.includes(contract)) throw new Error(`Missing shared button contract: ${contract}`);
}

for (const exportedComponent of ['export function Button', 'export function IconButton', 'export function StatusMessage']) {
  if (!componentSource.includes(exportedComponent)) throw new Error(`Missing shared component export: ${exportedComponent}`);
}

for (const source of ['src/DesktopProposal.tsx', 'src/workflow/WorkflowStepEditor.tsx']) {
  const contents = readFileSync(resolve(root, source), 'utf8');
  if (!contents.includes("from './design-system/components'") && !contents.includes("from '../design-system/components'")) {
    throw new Error(`${source} must use a shared design-system component.`);
  }
}

for (const source of ['src/PetPreferencesPanel.tsx', 'src/TestMessagePanel.tsx']) {
  const contents = readFileSync(resolve(root, source), 'utf8');
  if (/style=\{\{[^}]*#[0-9a-f]/i.test(contents)) {
    throw new Error(`${source} contains a raw colour literal.`);
  }
}

console.log('Design-system contract passed.');
