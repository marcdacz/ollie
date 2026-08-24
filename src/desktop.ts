import { invoke } from '@tauri-apps/api/core';
import { defaultCatPreferences, isCatPreferences, type CatPreferences } from './cat';
import type { Workflow } from './workflow';

export interface OllieDesktopApi {
  acknowledgeWorkflowRun(runId: string): Promise<void>;
  getCatPreferences(): Promise<CatPreferences>;
  hidePet(): Promise<void>;
  listWorkflows(): Promise<Workflow[]>;
  presentPetMessage(message: string, acknowledgementRequired: boolean): Promise<void>;
  runWorkflow(workflowId: string): Promise<void>;
  saveCatPreferences(preferences: CatPreferences): Promise<void>;
  saveWorkflow(workflow: Workflow): Promise<Workflow>;
}

const PREFERENCES_STORAGE_KEY = 'ollie.cat-preferences.v1';
const WORKFLOWS_STORAGE_KEY = 'ollie.workflows.v1';

export const browserDesktopApi: OllieDesktopApi = {
  async acknowledgeWorkflowRun() {
    // The browser preview completes acknowledgement locally.
  },
  async getCatPreferences() {
    try {
      const saved = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
      const parsed: unknown = saved ? JSON.parse(saved) : null;
      return isCatPreferences(parsed) ? parsed : defaultCatPreferences;
    } catch {
      return defaultCatPreferences;
    }
  },
  async listWorkflows() {
    try {
      const saved = window.localStorage.getItem(WORKFLOWS_STORAGE_KEY);
      const parsed: unknown = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed as Workflow[] : [];
    } catch {
      return [];
    }
  },
  async presentPetMessage() {
    // Storybook and the browser preview keep the interaction local.
  },
  async runWorkflow() {
    // Storybook controls delivery states directly.
  },
  async hidePet() {
    // Storybook and the browser preview keep the interaction local.
  },
  async saveCatPreferences(preferences) {
    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(preferences));
  },
  async saveWorkflow(workflow) {
    const workflows = await browserDesktopApi.listWorkflows();
    const next = [...workflows.filter((saved) => saved.id !== workflow.id), workflow];
    window.localStorage.setItem(WORKFLOWS_STORAGE_KEY, JSON.stringify(next));
    return workflow;
  },
};

const tauriDesktopApi: OllieDesktopApi = {
  acknowledgeWorkflowRun: (runId) => invoke<void>('acknowledge_workflow_run', { runId }),
  getCatPreferences: () => invoke<CatPreferences>('get_cat_preferences'),
  hidePet: () => invoke<void>('hide_pet'),
  listWorkflows: () => invoke<Workflow[]>('list_workflows'),
  presentPetMessage: (message, acknowledgementRequired) => invoke<void>('present_pet_message', { message, acknowledgementRequired }),
  runWorkflow: (workflowId) => invoke<void>('run_workflow', { workflowId }),
  saveCatPreferences: (preferences) => invoke<void>('save_cat_preferences', { preferences }),
  saveWorkflow: (workflow) => invoke<Workflow>('save_workflow', { workflow }),
};

export function getDesktopApi(): OllieDesktopApi {
  return '__TAURI_INTERNALS__' in window ? tauriDesktopApi : browserDesktopApi;
}
