import type { ReactNode } from 'react';

/** Shared placement for workflow-level controls such as import, run, and save. */
export function WorkflowActionBar({ children }: { children: ReactNode }) {
  return <div className="ollie-workflow-action-bar">{children}</div>;
}
