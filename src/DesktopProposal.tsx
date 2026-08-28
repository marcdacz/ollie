import { useState } from 'react';

import {
  BellIcon,
  CalendarIcon,
  CheckIcon,
  ChecklistIcon,
  CogIcon,
  DashboardIcon,
  DownloadIcon,
  EditIcon,
  EllipsisIcon,
  LockIcon,
  PlusIcon,
  PlayHollowIcon,
  SearchIcon,
  ShareIcon,
  TrashIcon,
} from '@storybook/icons';

import { PageHeader } from './design-system/PageHeader';
import { Button, IconButton } from './design-system/components';
import { WorkflowActionBar } from './design-system/WorkflowActionBar';
import { WorkflowStepCard as StepCard, WorkflowStepEditor as StepEditor } from './workflow/WorkflowStepEditor';
type Screen = 'dashboard' | 'workflows' | 'settings';
type OllieTheme = 'workflow' | 'light';

interface DesktopProposalProps {
  initialScreen?: Screen;
  initialTheme?: OllieTheme;
}

const navItems = [{
  id: 'dashboard' as const,
  label: 'Dashboard',
  Icon: DashboardIcon,
}, {
  id: 'workflows' as const,
  label: 'Workflows',
  Icon: ChecklistIcon,
}, {
  id: 'settings' as const,
  label: 'Settings',
  Icon: CogIcon,
}];

export function DesktopProposal(
  {
    initialScreen = 'dashboard',
    initialTheme = 'workflow',
  }: DesktopProposalProps,
) {
  const [screen, setScreen] = useState<Screen>(initialScreen);
  const [showYaml, setShowYaml] = useState(false);
  const [saved, setSaved] = useState(false);
  const [theme, setTheme] = useState<OllieTheme>(initialTheme);

  const [draftCreated, setDraftCreated] = useState(false);

  function chooseScreen(next: Screen) {
    setScreen(next);
    setSaved(false);
  }

  function createWorkflow() {
    setDraftCreated(true);
    setScreen('workflows');
  }

  function saveChanges() {
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2400);
  }

  return (
    <main className='desktop-proposal' data-ollie-theme={theme} data-screen={screen}>
      <aside className='desktop-proposal__rail' aria-label='Main navigation'>
        <div className='desktop-proposal__brand'>Ollie</div>
        <nav className='desktop-proposal__nav' aria-label='Ollie'>
          {navItems.map((
            {
              id,
              label,
              Icon,
            },
          ) => (<button
            aria-current={screen === id ? 'page' : undefined}
            className={screen === id ? 'desktop-proposal__nav-item desktop-proposal__nav-item--active' : 'desktop-proposal__nav-item'}
            key={id}
            onClick={() => chooseScreen(id)}
            type='button'>
            <Icon aria-hidden='true' />
            <span>{label}</span>
          </button>))}
        </nav>
      </aside>

      <section className='desktop-proposal__content' aria-live='polite'>
        {screen === 'dashboard' ? <Dashboard onCreateWorkflow={createWorkflow} /> : null}
        {screen === 'workflows' ? <Workflows
          draftCreated={draftCreated}
          onSave={saveChanges}
          saved={saved}
          showYaml={showYaml}
          onToggleYaml={() => setShowYaml(current => !current)} /> : null}
        {screen === 'settings' ? <Settings
          onSave={saveChanges}
          onThemeChange={setTheme}
          saved={saved}
          theme={theme} /> : null}
      </section>
    </main>
  );
}

function Dashboard(
  {
    onCreateWorkflow,
  }: {
    onCreateWorkflow: () => void;
  },
) {
  return (
    <>
      <PageHeader
        actions={<Button
          onClick={onCreateWorkflow}
          ><PlusIcon aria-hidden='true' />Create workflow</Button>}
        description='Ollie helps you automate the little things so you can spend more time with what matters.'
        title='Dashboard' />
      <div className='desktop-proposal__dashboard-grid'>
        <Panel className='desktop-proposal__upcoming' title='Upcoming'>
          <ScheduleItem
            Icon={CalendarIcon}
            label='Wind-down reminder'
            sublabel='Today at 9:00 PM'
            time='in 2h 31m' />
          <ScheduleItem
            Icon={BellIcon}
            label='Morning intention'
            sublabel='Tomorrow at 8:00 AM'
            time='in 13h 31m' />
          <ScheduleItem
            Icon={CalendarIcon}
            label='Weekly jira triage'
            sublabel='Tomorrow at 9:00 AM'
            time='in 14h 31m' />
          <Button className='desktop-proposal__text-action' size='compact' variant='ghost'>View all scheduled</Button>
        </Panel>
        <Panel className='desktop-proposal__activity' title='Recent activity'>
          <ActivityItem label='Weekly jira triage' time='Today at 9:00 AM' />
          <ActivityItem label='Morning intention' time='Today at 8:00 AM' />
          <Button className='desktop-proposal__text-action' size='compact' variant='ghost'>View all activity</Button>
        </Panel>
      </div>
    </>
  );
}

function Workflows(
  {
    draftCreated,
    onSave,
    onToggleYaml,
    saved,
    showYaml,
  }: {
    draftCreated: boolean;
    onSave: () => void;
    onToggleYaml: () => void;
    saved: boolean;
    showYaml: boolean;
  },
) {
  const [mode, setMode] = useState<'list' | 'editor'>('list');
  const [showCommandPicker, setShowCommandPicker] = useState(false);
  const [showStepEditor, setShowStepEditor] = useState(false);
  const [stepEditorMode, setStepEditorMode] = useState<'add' | 'edit'>('edit');
  const [commandQuery, setCommandQuery] = useState('');
  const [addedCommand, setAddedCommand] = useState<string>();
  const [openMenu, setOpenMenu] = useState<string>();
  const [runFeedback, setRunFeedback] = useState('');

  const workflows = [{
    name: 'Weekday stretch',
    description: 'A gentle reminder to take a movement break.',
    trigger: 'Weekdays at 9:00 AM',
  }, {
    name: 'Drink water',
    description: 'A small hydration nudge throughout the day.',
    trigger: 'Every 2 hours',
  }, {
    name: 'Take a break',
    description: 'A reset between focused work sessions.',
    trigger: 'Weekdays at 3:00 PM',
  }];

  const commands = [{
    category: 'OLLIE',
    name: 'Say something',
    description: 'Show a message beside the pet.',
  }, {
    category: 'OLLIE',
    name: 'Ask for acknowledgement',
    description: 'Wait until the person responds.',
  }, {
    category: 'CONTROL FLOW',
    name: 'If condition',
    description: 'Run steps only when a condition matches.',
  }, {
    category: 'CONTROL FLOW',
    name: 'Wait',
    description: 'Pause before the next step.',
  }, {
    category: 'SCHEDULE',
    name: 'Schedule trigger',
    description: 'Start at a chosen time or cadence.',
  }].filter(
    command => `${command.category} ${command.name} ${command.description}`.toLowerCase().includes(commandQuery.toLowerCase()),
  );

  if (mode === 'editor') return (
    <WorkflowAuthoring
      addedCommand={addedCommand}
      commandQuery={commandQuery}
      commands={commands}
      draftCreated={draftCreated}
      onAddCommand={command => {
        setAddedCommand(command);
        setShowCommandPicker(false);
        setStepEditorMode('add');
        setShowStepEditor(true);
        setCommandQuery('');
      }}
      onBack={() => setMode('list')}
      onCloseCommandPicker={() => setShowCommandPicker(false)}
      onCloseStepEditor={() => setShowStepEditor(false)}
      onEditStep={() => {
        setShowCommandPicker(false);
        setStepEditorMode('edit');
        setShowStepEditor(true);
      }}
      onOpenCommandPicker={() => {
        setShowStepEditor(false);
        setShowCommandPicker(true);
      }}
      onToggleYaml={onToggleYaml}
      setCommandQuery={setCommandQuery}
      showCommandPicker={showCommandPicker}
      showStepEditor={showStepEditor}
      showYaml={showYaml}
      stepEditorMode={stepEditorMode} />
  );

  if (mode === 'list') return (
    <><PageHeader actions={<><Button variant='secondary'>Import</Button><Button variant='secondary'>Export</Button><Button
            onClick={() => setMode('editor')}><PlusIcon aria-hidden='true' />New workflow</Button></>} className='desktop-proposal__workflow-list-header' description='Create, import, and manage the moments Ollie helps with.' title='Workflows' /><section
        className='desktop-proposal__workflow-table-wrap'
        aria-label='Existing workflows'><table className='desktop-proposal__workflow-table'><thead><tr><th>Name</th><th>Description</th><th>Trigger</th><th><span className='sr-only'>Edit</span></th><th><span className='sr-only'>Delete</span></th><th><span className='sr-only'>More actions</span></th></tr></thead><tbody>{workflows.map(workflow => <tr key={workflow.name}><td><button
                  className='desktop-proposal__workflow-name'
                  onClick={() => setMode('editor')}
                  type='button'>{workflow.name}</button></td><td>{workflow.description}</td><td><span className='desktop-proposal__trigger'><CalendarIcon aria-hidden='true' />{workflow.trigger}</span></td><td><button
                  aria-label={`Edit ${workflow.name}`}
                  className='desktop-proposal__table-icon'
                  onClick={() => setMode('editor')}
                  type='button'><EditIcon aria-hidden='true' /></button></td><td><button
                  aria-label={`Delete ${workflow.name}`}
                  className='desktop-proposal__table-icon'
                  type='button'><TrashIcon aria-hidden='true' /></button></td><td className='desktop-proposal__more-cell'><button
                  aria-expanded={openMenu === workflow.name}
                  aria-label={`More actions for ${workflow.name}`}
                  className='desktop-proposal__table-icon'
                  onClick={() => setOpenMenu(openMenu === workflow.name ? undefined : workflow.name)}
                  type='button'><EllipsisIcon aria-hidden='true' /></button>{openMenu === workflow.name ? <div className='desktop-proposal__row-menu'><button
                    onClick={() => {
                      setRunFeedback(`${workflow.name} is running now.`);
                      setOpenMenu(undefined);
                    }}
                    type='button'><PlayHollowIcon aria-hidden='true' />Run now</button></div> : null}</td></tr>)}</tbody></table>{runFeedback ? <p className='desktop-proposal__run-feedback' role='status'>{runFeedback}</p> : null}</section></>
  );

  return (
    <><PageHeader actions={<><Button variant='secondary'><PlayHollowIcon aria-hidden='true' />Run now</Button><Button onClick={onSave}>{saved ? 'Saved' : 'Save changes'}</Button></>} description='Build the exact sequence Ollie should run.' title={draftCreated ? 'New workflow' : 'Weekday stretch'}><button
            className='desktop-proposal__back-link'
            onClick={() => setMode('list')}
            type='button'>← All workflows</button></PageHeader><section
        className={showCommandPicker ? 'desktop-proposal__workflow-editor desktop-proposal__workflow-editor--full desktop-proposal__workflow-editor--picking' : 'desktop-proposal__workflow-editor desktop-proposal__workflow-editor--full'}
        aria-label='Workflow editor'><div className='desktop-proposal__editor-heading'><div><h2>Visual editor</h2><p>Weekdays at 9:00 AM</p></div><div className='desktop-proposal__tabs' role='tablist'><button
              aria-selected={!showYaml}
              onClick={() => showYaml && onToggleYaml()}
              role='tab'
              type='button'>Visual editor</button><button
              aria-selected={showYaml}
              onClick={() => !showYaml && onToggleYaml()}
              role='tab'
              type='button'>YAML</button></div></div>{showYaml ? <pre className='desktop-proposal__yaml'>name: Weekday stretch{`\n`}enabled: true{`\n\n`}when:{`\n`}cron: "0 9 * * 1-5"{`\n\n`}steps:{`\n`}- ollie_say: "Time for a small stretch."</pre> : <div className='desktop-proposal__builder'><div className='desktop-proposal__builder-toolbar'><h3>Steps</h3><button
              className='desktop-proposal__secondary-button'
              onClick={() => setShowCommandPicker(true)}
              type='button'><PlusIcon aria-hidden='true' />Add step</button></div><StepCard
            category='SCHEDULE'
            detail='Weekdays at 9:00 AM'
            index={1}
            onEdit={() => setShowStepEditor(true)}
            title='Schedule trigger' /><StepCard
            category='OLLIE'
            detail='Time for a small stretch.'
            index={2}
            onEdit={() => setShowStepEditor(true)}
            title='Say something' /><StepCard
            category='CONTROL FLOW'
            detail='If the acknowledgement has not arrived'
            index={3}
            onAddNested={() => setShowCommandPicker(true)}
            onEdit={() => setShowStepEditor(true)}
            title='If condition' /><div className='desktop-proposal__nested-steps'><p>THEN</p><StepCard
              category='OLLIE'
              detail='Send a gentle follow-up after 10 minutes'
              nested
              onEdit={() => setShowStepEditor(true)}
              title='Say something' /></div>{addedCommand ? <StepCard
            category='ADDED STEP'
            detail='Ready to configure'
            index={4}
            onEdit={() => setShowStepEditor(true)}
            title={addedCommand} /> : null}<button
            className='desktop-proposal__builder-add'
            onClick={() => setShowCommandPicker(true)}
            type='button'><PlusIcon aria-hidden='true' />Add a step</button></div>}{showCommandPicker ? <aside aria-label='Add a step' className='desktop-proposal__command-picker'><header><h3>Add a step</h3><button
              aria-label='Close command picker'
              onClick={() => setShowCommandPicker(false)}
              type='button'>Close</button></header><label className='desktop-proposal__command-search'><SearchIcon aria-hidden='true' /><input
              autoFocus
              onChange={event => setCommandQuery(event.target.value)}
              placeholder='Search commands'
              value={commandQuery} /></label><div className='desktop-proposal__command-list'>{commands.length ? commands.map(command => <button
              key={command.name}
              onClick={() => {
                setAddedCommand(command.name);
                setShowCommandPicker(false);
                setCommandQuery('');
              }}
              type='button'><small>{command.category}</small><strong>{command.name}</strong><span>{command.description}</span></button>) : <p>No commands match that search.</p>}</div></aside> : null}</section>{showStepEditor ? <StepEditor onClose={() => setShowStepEditor(false)} /> : null}</>
  );
}

function WorkflowAuthoring(
  {
    addedCommand,
    commandQuery,
    commands,
    draftCreated,
    onAddCommand,
    onBack,
    onCloseCommandPicker,
    onCloseStepEditor,
    onEditStep,
    onOpenCommandPicker,
    onToggleYaml,
    setCommandQuery,
    showCommandPicker,
    showStepEditor,
    showYaml,
    stepEditorMode,
  }: {
    addedCommand?: string;
    commandQuery: string;
    commands: {
      category: string;
      name: string;
      description: string;
    }[];
    draftCreated: boolean;
    onAddCommand: (command: string) => void;
    onBack: () => void;
    onCloseCommandPicker: () => void;
    onCloseStepEditor: () => void;
    onEditStep: () => void;
    onOpenCommandPicker: () => void;
    onToggleYaml: () => void;
    setCommandQuery: (query: string) => void;
    showCommandPicker: boolean;
    showStepEditor: boolean;
    showYaml: boolean;
    stepEditorMode: 'add' | 'edit';
  },
) {
  const initialWorkflowName = draftCreated ? 'New workflow' : 'Weekday stretch';
  const initialWorkflowDescription = 'Build the exact sequence Ollie should run.';
  const [workflowName, setWorkflowName] = useState(initialWorkflowName);
  const [workflowDescription, setWorkflowDescription] = useState(initialWorkflowDescription);
  const [workflowNameDraft, setWorkflowNameDraft] = useState(initialWorkflowName);
  const [workflowDescriptionDraft, setWorkflowDescriptionDraft] = useState(initialWorkflowDescription);
  const [editingWorkflowDetails, setEditingWorkflowDetails] = useState(false);
  const hasSidePanel = showCommandPicker || showStepEditor;

  function openWorkflowDetails() {
    setWorkflowNameDraft(workflowName);
    setWorkflowDescriptionDraft(workflowDescription);
    setEditingWorkflowDetails(true);
  }

  function saveWorkflowDetails() {
    setWorkflowName(workflowNameDraft.trim() || initialWorkflowName);
    setWorkflowDescription(workflowDescriptionDraft.trim() || initialWorkflowDescription);
    setEditingWorkflowDetails(false);
  }

  function cancelWorkflowDetails() {
    setWorkflowNameDraft(workflowName);
    setWorkflowDescriptionDraft(workflowDescription);
    setEditingWorkflowDetails(false);
  }

  return (
    <><header
        className='desktop-proposal__page-toolbar desktop-proposal__workflow-page-toolbar'><div><button className='desktop-proposal__back-link' onClick={onBack} type='button'>← All workflows</button>{editingWorkflowDetails ? <form className='desktop-proposal__workflow-details-form' onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); saveWorkflowDetails(); } if (event.key === 'Escape') { event.preventDefault(); cancelWorkflowDetails(); } }} onSubmit={event => { event.preventDefault(); saveWorkflowDetails(); }}><label className='sr-only' htmlFor='workflow-name'>Workflow name</label><input aria-label='Workflow name' autoFocus id='workflow-name' onChange={event => setWorkflowNameDraft(event.target.value)} value={workflowNameDraft} /><label className='sr-only' htmlFor='workflow-description'>Description</label><input aria-label='Description' id='workflow-description' onChange={event => setWorkflowDescriptionDraft(event.target.value)} value={workflowDescriptionDraft} /></form> : <><div className='desktop-proposal__workflow-title-row'><h1>{workflowName}</h1><button aria-label='Edit workflow details' className='desktop-proposal__workflow-details-edit' onClick={openWorkflowDetails} type='button'><EditIcon aria-hidden='true' /></button></div><p>{workflowDescription}</p></>}</div><div className='desktop-proposal__workflow-page-actions'><div className='desktop-proposal__tabs' role='tablist'><button
              aria-selected={!showYaml}
              onClick={() => showYaml && onToggleYaml()}
              role='tab'
              type='button'>Visual editor</button><button
              aria-selected={showYaml}
              onClick={() => !showYaml && onToggleYaml()}
              role='tab'
            type='button'>YAML</button></div><WorkflowActionBar><IconButton aria-label='Import workflow' variant='secondary'><DownloadIcon aria-hidden='true' /></IconButton><IconButton aria-label='Export workflow' variant='secondary'><ShareIcon aria-hidden='true' /></IconButton><Button variant='secondary'><PlayHollowIcon aria-hidden='true' />Run now</Button></WorkflowActionBar></div></header><section
        className={hasSidePanel ? 'desktop-proposal__workflow-editor desktop-proposal__workflow-editor--full desktop-proposal__workflow-editor--with-side-panel' : 'desktop-proposal__workflow-editor desktop-proposal__workflow-editor--full'}
        aria-label='Workflow editor'>{showYaml ? <pre className='desktop-proposal__yaml'>name: Weekday stretch{`\n`}enabled: true{`\n\n`}when:{`\n`}cron: "0 9 * * 1-5"{`\n\n`}steps:{`\n`}- ollie_say: "Time for a small stretch."</pre> : <div className='desktop-proposal__builder'><div className='desktop-proposal__builder-toolbar'><h2>Steps</h2><Button onClick={onOpenCommandPicker} variant='secondary'><PlusIcon aria-hidden='true' />Add step</Button></div><StepCard
            category='SCHEDULE'
            detail='Weekdays at 9:00 AM'
            index={1}
            onEdit={onEditStep}
            title='Schedule trigger' /><StepCard
            category='OLLIE'
            detail='Time for a small stretch.'
            index={2}
            onEdit={onEditStep}
            title='Say something' /><StepCard
            category='CONTROL FLOW'
            detail='If the acknowledgement has not arrived'
            index={3}
            onAddNested={onOpenCommandPicker}
            onEdit={onEditStep}
            title='If condition' /><div className='desktop-proposal__nested-steps'><p>THEN</p><StepCard
              category='OLLIE'
              detail='Send a gentle follow-up after 10 minutes'
              nested
              onEdit={onEditStep}
              title='Say something' /></div>{addedCommand ? <StepCard
            category='ADDED STEP'
            detail='Ready to configure'
            index={4}
            onEdit={onEditStep}
            title={addedCommand} /> : null}</div>}{showCommandPicker ? <aside aria-label='Add a step' className='desktop-proposal__command-picker'><header><h3>Add a step</h3><button
              aria-label='Close command picker'
              onClick={onCloseCommandPicker}
              type='button'>Close</button></header><label className='desktop-proposal__command-search'><SearchIcon aria-hidden='true' /><input
              autoFocus
              onChange={event => setCommandQuery(event.target.value)}
              placeholder='Search commands'
              value={commandQuery} /></label><div className='desktop-proposal__command-list'>{commands.length ? commands.map(command => <button
              key={command.name}
              onClick={() => onAddCommand(command.name)}
              type='button'><small>{command.category}</small><strong>{command.name}</strong><span>{command.description}</span></button>) : <p>No commands match that search.</p>}</div></aside> : null}{showStepEditor ? <StepEditor mode={stepEditorMode} onClose={onCloseStepEditor} /> : null}</section></>
  );
}

function Settings(
  {
    onSave,
    onThemeChange,
    saved,
    theme,
  }: {
    onSave: () => void;
    onThemeChange: (theme: OllieTheme) => void;
    saved: boolean;
    theme: OllieTheme;
  },
) {
  const [tab, setTab] = useState<'general' | 'integrations'>('general');
  const [launchAtLogin, setLaunchAtLogin] = useState(true);
  const [colour, setColour] = useState('marmalade');
  const [showFeedback, setShowFeedback] = useState('');

  function showOllie() {
    setShowFeedback('Ollie is saying hello.');
    window.setTimeout(() => setShowFeedback(''), 2400);
  }

  function toggleTheme() {
    onThemeChange(theme === 'light' ? 'workflow' : 'light');
  }

  return (
    <>
      <PageHeader
        description='Set up Ollie once, then leave the rest to the pet.'
        title='Settings' />
      <div className='desktop-proposal__settings-tabs' role='tablist' aria-label='Settings sections'>
        <button aria-selected={tab === 'general'} onClick={() => setTab('general')} role='tab' type='button'>General</button>
        <button aria-selected={tab === 'integrations'} onClick={() => setTab('integrations')} role='tab' type='button'>Integrations</button>
      </div>
      {tab === 'general' ? <section className='desktop-proposal__settings-section' aria-label='General settings'>
        <div className='desktop-proposal__setting-row'>
          <div><h2>Start Ollie at login</h2><p>Have Ollie ready whenever you sign in to your Mac.</p></div>
          <label className='desktop-proposal__switch'><input aria-label='Start Ollie at login' checked={launchAtLogin} onChange={() => setLaunchAtLogin(current => !current)} type='checkbox' /><span /></label>
        </div>
        <div className='desktop-proposal__setting-row'>
          <div><h2>Appearance</h2><p>Use the light colour scheme across Ollie’s settings.</p></div>
          <label className='desktop-proposal__switch desktop-proposal__theme-control'><input aria-label='Use light theme' checked={theme === 'light'} onChange={toggleTheme} type='checkbox' /><span /><b>Light</b></label>
        </div>
        <div className='desktop-proposal__setting-row desktop-proposal__setting-row--colour'>
          <div><h2>Ollie’s colour</h2><p>Choose the coat that feels most at home on your desktop.</p></div>
          <div className='desktop-proposal__colour-options' role='radiogroup' aria-label='Ollie’s colour'>
            <ColourOption checked={colour === 'marmalade'} colour='marmalade' label='Marmalade' onChange={setColour} />
            <ColourOption checked={colour === 'smoke'} colour='smoke' label='Smoke' onChange={setColour} />
            <ColourOption checked={colour === 'midnight'} colour='midnight' label='Midnight' onChange={setColour} />
          </div>
        </div>
        <div className='desktop-proposal__setting-row'>
          <div><h2>Show Ollie</h2><p>Make sure the pet is visible and ready for a quick hello.</p></div>
          <Button onClick={showOllie} variant='secondary'>Show Ollie</Button>
        </div>
        {showFeedback ? <p className='desktop-proposal__settings-feedback' role='status'>{showFeedback}</p> : null}
      </section> : <section className='desktop-proposal__settings-section' aria-label='Integrations'>
        <div className='desktop-proposal__integrations-heading'><div><h2>Integrations</h2><p>Connect an AI provider only when you want Ollie to use it. Core reminders work without one.</p></div><Button variant='secondary'><PlusIcon aria-hidden='true' />Add integration</Button></div>
        <div className='desktop-proposal__integrations-list'>
          <IntegrationRow detail='GPT-5.2 · API key stored on this Mac' label='OpenAI' status='Connected' />
          <IntegrationRow detail='llama3.1:8b · Runs locally' label='Ollama' status='Available locally' />
        </div>
        <div className='desktop-proposal__settings-note'><LockIcon aria-hidden='true' /><span>Provider keys are stored locally and never added to a workflow export.</span></div>
      </section>}
      <footer className='desktop-proposal__save-bar'><span><LockIcon aria-hidden='true' /><span><b>Changes stay on this Mac.</b><small>You can update these settings any time.</small></span></span><Button onClick={onSave}>{saved ? 'Saved' : 'Save changes'}</Button></footer>
    </>
  );
}

function ColourOption({ checked, colour, label, onChange }: { checked: boolean; colour: string; label: string; onChange: (colour: string) => void }) {
  return <label className='desktop-proposal__colour-option'><input checked={checked} name='ollie-colour' onChange={() => onChange(colour)} type='radio' value={colour} /><span className={`desktop-proposal__colour-swatch desktop-proposal__colour-swatch--${colour}`} /><span>{label}</span></label>;
}

function IntegrationRow({ detail, label, status }: { detail: string; label: string; status: string }) {
  return <article className='desktop-proposal__integration-row'><div><h3>{label}</h3><p>{detail}</p></div><span className='desktop-proposal__status'>{status}</span><Button size='compact' variant='secondary'>Manage</Button></article>;
}

function Panel(
  {
    children,
    className = '',
    title,
  }: {
    children: React.ReactNode;
    className?: string;
    title: string;
  },
) {
  return <section className={`desktop-proposal__panel ${className}`}><h2>{title}</h2>{children}</section>;
}

function ScheduleItem(
  {
    Icon,
    label,
    sublabel,
    time,
  }: {
    Icon: typeof CalendarIcon;
    label: string;
    sublabel: string;
    time: string;
  },
) {
  return <div className='desktop-proposal__schedule'><span><Icon aria-hidden='true' /></span><div><strong>{label}</strong><p>{sublabel}</p></div><small>{time}</small></div>;
}

function ActivityItem(
  {
    label,
    time,
    warning = false,
  }: {
    label: string;
    time: string;
    warning?: boolean;
  },
) {
  return (
    <div className='desktop-proposal__activity-item'><span
        className={warning ? 'desktop-proposal__dot desktop-proposal__dot--warning' : 'desktop-proposal__dot'}>{warning ? null : <CheckIcon aria-hidden='true' />}</span><div><strong>{label}</strong><p>{time}</p></div></div>
  );
}
