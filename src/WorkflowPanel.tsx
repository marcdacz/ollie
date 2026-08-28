import { useEffect, useId, useState } from 'react';
import { createWorkflow, isOllieSayStep, workflowToYaml, type Workflow, type WorkflowStep } from './workflow';

interface WorkflowPanelProps {
  error?: string;
  loading?: boolean;
  onRunNow: (workflowId: string) => Promise<Workflow[]>;
  onSave: (workflow: Workflow) => Promise<Workflow>;
  saving?: boolean;
  workflows: Workflow[];
}

export function WorkflowPanel({ error = '', loading = false, onRunNow, onSave, saving = false, workflows }: WorkflowPanelProps) {
  const [draft, setDraft] = useState<Workflow | null>(null);
  const [showYaml, setShowYaml] = useState(false);
  const [localError, setLocalError] = useState('');
  const cronHintId = useId();

  useEffect(() => {
    if (!draft && workflows[0]) {
      setDraft(workflows[0]);
    }
  }, [draft, workflows]);

  const currentError = localError || error;

  function updateDraft(update: (workflow: Workflow) => Workflow) {
    setDraft((current) => current ? update(current) : current);
    setLocalError('');
  }

  async function save() {
    if (!draft) return;
    if (!draft.name.trim() || !draft.when.cron.expression.trim() || draft.steps.some((step) => !getStepText(step).trim())) {
      setLocalError('Give the workflow, its schedule, and every pet step some text before saving.');
      return;
    }
    setLocalError('');
    setDraft(await onSave({ ...draft, name: draft.name.trim() }));
  }

  async function runNow() {
    if (!draft) return;
    const updated = await onRunNow(draft.id);
    const workflow = updated.find((item) => item.id === draft.id);
    if (workflow) {
      setDraft(workflow);
    }
  }

  if (loading) {
    return <section aria-busy="true" aria-label="Workflows" className="workflow-panel"><p className="workflow-muted">Loading workflows…</p></section>;
  }

  if (!draft) {
    return (
      <section aria-label="Workflows" className="workflow-panel workflow-panel--empty">
        <div className="section-heading">
          <p className="eyebrow">Automations</p>
          <h2>Workflows</h2>
          <p>Let Ollie appear at the moments you choose.</p>
        </div>
        <p className="workflow-muted">No workflows yet.</p>
        <button className="send-button" onClick={() => setDraft(createWorkflow())} type="button">Create reminder</button>
      </section>
    );
  }

  return (
    <section aria-label="Workflows" className="workflow-panel">
      <div className="section-heading workflow-panel__heading">
        <div>
          <p className="eyebrow">Automations</p>
          <h2>Workflow</h2>
        </div>
        <button className="text-button" onClick={() => setDraft(createWorkflow())} type="button">New</button>
      </div>

      {workflows.length > 1 ? (
        <label className="workflow-field">
          <span>Editing</span>
          <select className="workflow-picker" onChange={(event) => setDraft(workflows.find((workflow) => workflow.id === event.target.value) ?? draft)} value={draft.id}>
            {workflows.map((workflow) => <option key={workflow.id} value={workflow.id}>{workflow.name}</option>)}
          </select>
        </label>
      ) : null}

      <label className="workflow-field">
        <span>Name</span>
        <input onChange={(event) => updateDraft((workflow) => ({ ...workflow, name: event.target.value }))} value={draft.name} />
      </label>

      <label className="workflow-enabled">
        <input checked={draft.enabled} onChange={(event) => updateDraft((workflow) => ({ ...workflow, enabled: event.target.checked }))} type="checkbox" />
        <span>Enabled</span>
      </label>

      <fieldset className="workflow-group">
        <legend>When</legend>
        <label className="workflow-field">
          <span>Cron schedule</span>
          <input aria-describedby={cronHintId} onChange={(event) => updateDraft((workflow) => ({ ...workflow, when: { cron: { ...workflow.when.cron, expression: event.target.value } } }))} placeholder="0 9 * * 1-5" value={draft.when.cron.expression} />
          <small id={cronHintId}>Minute, hour, day of month, month, day of week.</small>
        </label>
        <label className="workflow-field">
          <span>Timezone</span>
          <input onChange={(event) => updateDraft((workflow) => ({ ...workflow, when: { cron: { ...workflow.when.cron, timezone: event.target.value } } }))} value={draft.when.cron.timezone} />
        </label>
      </fieldset>

      <fieldset className="workflow-group">
        <legend>Steps</legend>
        <div className="workflow-steps">
          {draft.steps.map((step, index) => (
            <WorkflowStepEditor
              key={index}
              onChange={(nextStep) => updateDraft((workflow) => ({ ...workflow, steps: workflow.steps.map((current, currentIndex) => currentIndex === index ? nextStep : current) }))}
              onRemove={draft.steps.length > 1 ? () => updateDraft((workflow) => ({ ...workflow, steps: workflow.steps.filter((_, currentIndex) => currentIndex !== index) })) : undefined}
              step={step}
            />
          ))}
        </div>
        <div className="workflow-add-actions">
          <button className="text-button" onClick={() => updateDraft((workflow) => ({ ...workflow, steps: [...workflow.steps, { ollie_say: { text: '', display_for: '8s' } }] }))} type="button">+ Ollie says</button>
          <button className="text-button" onClick={() => updateDraft((workflow) => ({ ...workflow, steps: [...workflow.steps, { ollie_ask: { text: '', acknowledgement_label: 'Got it', expires_in: '30m' } }] }))} type="button">+ Ask for acknowledgement</button>
        </div>
      </fieldset>

      <div className="workflow-actions">
        <button className="send-button" disabled={saving} onClick={() => void save()} type="button">{saving ? 'Saving…' : 'Save workflow'}</button>
        <button className="secondary-button" disabled={saving || !draft.enabled} onClick={() => void runNow()} type="button">Run now</button>
      </div>
      {currentError ? <p className="field-error" role="alert">{currentError}</p> : null}

      <div className="workflow-status" aria-live="polite">
        <span>{draft.next_run ? `Next: ${formatDate(draft.next_run)}` : 'Save to calculate the next run.'}</span>
        {draft.last_run ? <span>Last: {formatStatus(draft.last_run.status)}</span> : null}
      </div>

      <button aria-expanded={showYaml} className="yaml-toggle" onClick={() => setShowYaml((visible) => !visible)} type="button">{showYaml ? 'Hide YAML' : 'Preview YAML'}</button>
      {showYaml ? <pre aria-label="Workflow YAML" className="workflow-yaml" tabIndex={0}>{workflowToYaml(draft)}</pre> : null}
    </section>
  );
}

interface WorkflowStepEditorProps {
  onChange: (step: WorkflowStep) => void;
  onRemove?: () => void;
  step: WorkflowStep;
}

function WorkflowStepEditor({ onChange, onRemove, step }: WorkflowStepEditorProps) {
  const isSay = isOllieSayStep(step);
  const details = isSay ? step.ollie_say : step.ollie_ask;

  return (
    <article className="workflow-step">
      <div className="workflow-step__header">
        <label>
          <span className="sr-only">Step kind</span>
          <select aria-label="Step kind" onChange={(event) => onChange(event.target.value === 'ollie_say' ? { ollie_say: { text: details.text, display_for: '8s' } } : { ollie_ask: { text: details.text, acknowledgement_label: 'Got it', expires_in: '30m' } })} value={isSay ? 'ollie_say' : 'ollie_ask'}>
            <option value="ollie_say">Ollie says</option>
            <option value="ollie_ask">Ask for acknowledgement</option>
          </select>
        </label>
        {onRemove ? <button className="icon-button" aria-label="Remove step" onClick={onRemove} type="button">×</button> : null}
      </div>
      <label className="workflow-field">
        <span>Message</span>
        <textarea maxLength={140} onChange={(event) => onChange(isSay ? { ollie_say: { ...step.ollie_say, text: event.target.value } } : { ollie_ask: { ...step.ollie_ask, text: event.target.value } })} value={details.text} />
      </label>
      {isSay ? (
        <label className="workflow-field workflow-field--inline">
          <span>Show for</span>
          <input aria-label="Show for" onChange={(event) => onChange({ ollie_say: { ...step.ollie_say, display_for: event.target.value } })} value={step.ollie_say.display_for} />
        </label>
      ) : (
        <>
          <label className="workflow-field workflow-field--inline">
            <span>Button label</span>
            <input onChange={(event) => onChange({ ollie_ask: { ...step.ollie_ask, acknowledgement_label: event.target.value } })} value={step.ollie_ask.acknowledgement_label} />
          </label>
          <label className="workflow-field workflow-field--inline">
            <span>Expires in</span>
            <input onChange={(event) => onChange({ ollie_ask: { ...step.ollie_ask, expires_in: event.target.value } })} value={step.ollie_ask.expires_in} />
          </label>
        </>
      )}
    </article>
  );
}

function getStepText(step: WorkflowStep) {
  return isOllieSayStep(step) ? step.ollie_say.text : step.ollie_ask.text;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? value : new Intl.DateTimeFormat(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' }).format(date);
}

function formatStatus(status: string) {
  return status.replaceAll('_', ' ');
}
