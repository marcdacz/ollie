export type WorkflowRunStatus = 'completed' | 'failed' | 'awaiting_acknowledgement' | 'timed_out' | 'running';

export interface WorkflowRunSummary {
  finished_at?: string;
  message?: string;
  started_at: string;
  status: WorkflowRunStatus;
}

export interface CronTrigger {
  expression: string;
  timezone: string;
}

export interface OllieSayStep {
  ollie_say: {
    display_for: string;
    text: string;
  };
}

export interface OllieAskStep {
  ollie_ask: {
    acknowledgement_label: string;
    expires_in: string;
    text: string;
  };
}

export type WorkflowStep = OllieSayStep | OllieAskStep;

export interface Workflow {
  enabled: boolean;
  id: string;
  last_run?: WorkflowRunSummary;
  name: string;
  next_run?: string;
  steps: WorkflowStep[];
  when: {
    cron: CronTrigger;
  };
}

export function createWorkflow(): Workflow {
  return {
    enabled: true,
    id: crypto.randomUUID(),
    name: 'New reminder',
    steps: [{ ollie_say: { text: 'Time for a small stretch.', display_for: '8s' } }],
    when: {
      cron: {
        expression: '0 9 * * 1-5',
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Australia/Melbourne',
      },
    },
  };
}

export function isOllieSayStep(step: WorkflowStep): step is OllieSayStep {
  return 'ollie_say' in step;
}

export function workflowToYaml(workflow: Workflow): string {
  const lines = [
    `name: ${yamlString(workflow.name)}`,
    `enabled: ${workflow.enabled}`,
    '',
    'when:',
    '  cron:',
    `    expression: ${yamlString(workflow.when.cron.expression)}`,
    `    timezone: ${yamlString(workflow.when.cron.timezone)}`,
    '',
    'steps:',
  ];

  for (const step of workflow.steps) {
    if (isOllieSayStep(step)) {
      lines.push(
        '  - ollie_say:',
        `      text: ${yamlString(step.ollie_say.text)}`,
        `      display_for: ${step.ollie_say.display_for}`,
      );
    } else {
      lines.push(
        '  - ollie_ask:',
        `      text: ${yamlString(step.ollie_ask.text)}`,
        `      acknowledgement_label: ${yamlString(step.ollie_ask.acknowledgement_label)}`,
        `      expires_in: ${step.ollie_ask.expires_in}`,
      );
    }
  }

  return lines.join('\n');
}

function yamlString(value: string) {
  return JSON.stringify(value);
}
