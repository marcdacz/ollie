import { useState } from 'react';
import { EditIcon, PlusIcon, TrashIcon } from '@storybook/icons';
import { Button, IconButton } from '../design-system/components';

export function WorkflowStepCard({ category, detail, index, nested = false, onAddNested, onEdit, title }: { category: string; detail: string; index?: number; nested?: boolean; onAddNested?: () => void; onEdit: () => void; title: string }) {
  return <article className={nested ? 'desktop-proposal__step-card desktop-proposal__step-card--nested' : 'desktop-proposal__step-card'}>{index ? <span className="desktop-proposal__step-index">{index}</span> : null}<div><small>{category}</small><p className="desktop-proposal__step-title">{title}</p><p>{detail}</p></div><div className="desktop-proposal__step-actions">{onAddNested ? <Button onClick={onAddNested} size="compact" variant="secondary"><PlusIcon aria-hidden="true" /> Add inside</Button> : null}<IconButton aria-label={`Edit ${title}`} onClick={onEdit} variant="ghost"><EditIcon aria-hidden="true" /></IconButton><IconButton aria-label={`Delete ${title}`} variant="ghost"><TrashIcon aria-hidden="true" /></IconButton></div></article>;
}

export function WorkflowStepEditor({ mode = 'edit', onClose }: { mode?: 'add' | 'edit'; onClose: () => void }) {
  const [updated, setUpdated] = useState(false);
  const title = mode === 'add' ? 'Add step' : 'Edit step';
  const action = mode === 'add' ? 'Add step' : 'Update step';
  return <aside aria-labelledby="step-editor-title" className="desktop-proposal__step-editor"><header><h2 id="step-editor-title">{title}</h2><Button onClick={onClose} size="compact" variant="ghost">Close</Button></header><div className="desktop-proposal__step-editor-body"><div className="desktop-proposal__step-editor-title"><small>OLLIE</small><h3>Say something</h3><p>Show Ollie’s message beside the pet at the scheduled moment.</p></div><label>Message<textarea defaultValue="Time for a small stretch. Take a breath, then get back to it." /></label><label>Show for<select defaultValue="8 seconds"><option>8 seconds</option><option>15 seconds</option><option>Until acknowledged</option></select></label><label>Result variable <input defaultValue="stretch_reminder" /></label><div className="desktop-proposal__editor-actions"><Button onClick={() => setUpdated(true)}>{updated ? (mode === 'add' ? 'Step added' : 'Step updated') : action}</Button><Button onClick={onClose} variant="secondary">Cancel</Button></div></div></aside>;
}
