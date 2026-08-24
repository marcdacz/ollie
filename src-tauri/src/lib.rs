mod workflow;

use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use std::{
    collections::HashMap,
    fs,
    path::PathBuf,
    sync::{atomic::{AtomicU64, Ordering}, Mutex},
    thread,
    time::Duration,
};
use tauri::{
    image::Image,
    menu::{MenuBuilder, MenuItemBuilder},
    tray::TrayIconBuilder,
    AppHandle, Emitter, Manager, PhysicalPosition, Theme, WebviewWindow, WindowEvent,
};
use workflow::{
    due_run, next_run, parse_duration, read_workflows, validate_workflow, write_workflows, Workflow,
    WorkflowRunStatus, WorkflowRunSummary, WorkflowStep,
};

const PLACEMENT_FILE: &str = "pet-placement.json";
const PREFERENCES_FILE: &str = "cat-preferences.json";
const WORKFLOW_RUNS_FILE: &str = "workflow-runs.json";
const TRAY_ICON_ID: &str = "ollie-tray";
const TRAY_LIGHT_ICON: &[u8] = include_bytes!("../icons/tray-light.png");
const TRAY_DARK_ICON: &[u8] = include_bytes!("../icons/tray-dark.png");

#[derive(Clone, Copy, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
struct PetPlacement {
    x: f64,
    y: f64,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
struct CatPreferences {
    corner: String,
    theme: String,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct PetMessage {
    acknowledgement_required: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    acknowledgement_label: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    display_for_ms: Option<u64>,
    message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    run_id: Option<String>,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
struct ActiveWorkflowRun {
    expires_at: Option<DateTime<Utc>>,
    id: String,
    next_step: usize,
    started_at: DateTime<Utc>,
    status: WorkflowRunStatus,
    workflow_id: String,
}

#[derive(Default)]
struct WorkflowService {
    active_runs: Mutex<HashMap<String, ActiveWorkflowRun>>,
    next_run_id: AtomicU64,
    workflows: Mutex<Vec<Workflow>>,
}

fn tray_icon_for(theme: &Theme) -> Result<Image<'static>, String> {
    let bytes = match theme {
        Theme::Dark => TRAY_DARK_ICON,
        _ => TRAY_LIGHT_ICON,
    };
    Image::from_bytes(bytes)
        .map_err(|error| format!("Could not load Ollie's menu bar icon: {error}"))
}

fn update_tray_icon(app: &AppHandle, theme: &Theme) -> Result<(), String> {
    let tray = app
        .tray_by_id(TRAY_ICON_ID)
        .ok_or_else(|| "Ollie's menu bar icon is unavailable.".to_string())?;
    tray.set_icon_with_as_template(Some(tray_icon_for(theme)?), false)
        .map_err(|error| format!("Could not update Ollie's menu bar icon: {error}"))
}

impl Default for CatPreferences {
    fn default() -> Self {
        Self {
            corner: "bottom-right".into(),
            theme: "apricot".into(),
        }
    }
}

impl CatPreferences {
    fn validate(self) -> Result<Self, String> {
        if !matches!(self.corner.as_str(), "bottom-left" | "bottom-right") {
            return Err("Cat position must be bottom-left or bottom-right.".into());
        }
        if !matches!(self.theme.as_str(), "apricot" | "midnight" | "sage") {
            return Err("Cat colour is not available.".into());
        }
        Ok(self)
    }
}

impl PetPlacement {
    fn validate(self) -> Result<Self, String> {
        if !self.x.is_finite() || !self.y.is_finite() {
            return Err("Pet placement must use finite coordinates.".into());
        }

        Ok(Self {
            x: self.x.clamp(0.0, 100.0),
            y: self.y.clamp(0.0, 100.0),
        })
    }
}

fn placement_path(app: &AppHandle) -> Result<PathBuf, String> {
    let directory = app
        .path()
        .app_data_dir()
        .map_err(|error| format!("Could not find Ollie's local data folder: {error}"))?;
    fs::create_dir_all(&directory)
        .map_err(|error| format!("Could not prepare Ollie's local data folder: {error}"))?;
    Ok(directory.join(PLACEMENT_FILE))
}

fn read_placement(app: &AppHandle) -> Result<Option<PetPlacement>, String> {
    let contents = match fs::read_to_string(placement_path(app)?) {
        Ok(contents) => contents,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(None),
        Err(error) => return Err(format!("Could not read Ollie's saved spot: {error}")),
    };

    let placement = serde_json::from_str::<PetPlacement>(&contents)
        .map_err(|error| format!("Ollie's saved spot is not valid: {error}"))?;
    Ok(Some(placement.validate()?))
}

fn write_placement(app: &AppHandle, placement: PetPlacement) -> Result<(), String> {
    let contents = serde_json::to_vec(&placement)
        .map_err(|error| format!("Could not encode Ollie's saved spot: {error}"))?;
    fs::write(placement_path(app)?, contents)
        .map_err(|error| format!("Could not save Ollie's spot: {error}"))
}

fn preferences_path(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(placement_path(app)?.with_file_name(PREFERENCES_FILE))
}

fn workflow_runs_path(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(placement_path(app)?.with_file_name(WORKFLOW_RUNS_FILE))
}

fn read_active_workflow_runs(app: &AppHandle) -> Result<HashMap<String, ActiveWorkflowRun>, String> {
    let contents = match fs::read_to_string(workflow_runs_path(app)?) {
        Ok(contents) => contents,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(HashMap::new()),
        Err(error) => return Err(format!("Could not read Ollie's active workflow runs: {error}")),
    };
    serde_json::from_str(&contents)
        .map_err(|error| format!("Ollie's active workflow runs are not valid: {error}"))
}

fn write_active_workflow_runs(
    app: &AppHandle,
    active_runs: &HashMap<String, ActiveWorkflowRun>,
) -> Result<(), String> {
    let contents = serde_json::to_vec(active_runs)
        .map_err(|error| format!("Could not encode Ollie's active workflow runs: {error}"))?;
    let path = workflow_runs_path(app)?;
    let temporary_path = path.with_extension("json.tmp");
    fs::write(&temporary_path, contents)
        .map_err(|error| format!("Could not prepare Ollie's workflow run save: {error}"))?;
    fs::rename(&temporary_path, path)
        .map_err(|error| format!("Could not save Ollie's active workflow runs: {error}"))
}

fn persist_active_workflow_runs(app: &AppHandle, service: &WorkflowService) -> Result<(), String> {
    let active_runs = service
        .active_runs
        .lock()
        .map_err(|_| "Ollie's workflow service is unavailable.".to_string())?
        .clone();
    write_active_workflow_runs(app, &active_runs)
}

fn read_preferences(app: &AppHandle) -> Result<CatPreferences, String> {
    let contents = match fs::read_to_string(preferences_path(app)?) {
        Ok(contents) => contents,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => {
            return Ok(CatPreferences::default())
        }
        Err(error) => return Err(format!("Could not read Ollie's preferences: {error}")),
    };
    serde_json::from_str::<CatPreferences>(&contents)
        .map_err(|error| format!("Ollie's preferences are not valid: {error}"))?
        .validate()
}

fn write_preferences(app: &AppHandle, preferences: CatPreferences) -> Result<(), String> {
    let contents = serde_json::to_vec(&preferences)
        .map_err(|error| format!("Could not encode Ollie's preferences: {error}"))?;
    fs::write(preferences_path(app)?, contents)
        .map_err(|error| format!("Could not save Ollie's preferences: {error}"))
}

fn pet_window_placement(window: &WebviewWindow) -> Result<PetPlacement, String> {
    let monitor = window
        .current_monitor()
        .map_err(|error| format!("Could not find Ollie's display: {error}"))?
        .ok_or_else(|| "Ollie could not find a display for this spot.".to_string())?;
    let work_area = monitor.work_area();
    let window_size = window
        .outer_size()
        .map_err(|error| format!("Could not read Ollie's size: {error}"))?;
    let window_position = window
        .outer_position()
        .map_err(|error| format!("Could not read Ollie's position: {error}"))?;
    let available_width = work_area
        .size
        .width
        .saturating_sub(window_size.width)
        .max(1) as f64;
    let available_height = work_area
        .size
        .height
        .saturating_sub(window_size.height)
        .max(1) as f64;

    PetPlacement {
        x: (window_position.x - work_area.position.x) as f64 / available_width * 100.0,
        y: (window_position.y - work_area.position.y) as f64 / available_height * 100.0,
    }
    .validate()
}

#[tauri::command]
async fn get_pet_placement(app: AppHandle) -> Result<Option<PetPlacement>, String> {
    tauri::async_runtime::spawn_blocking(move || read_placement(&app))
        .await
        .map_err(|error| format!("Could not load Ollie's saved spot: {error}"))?
}

#[tauri::command]
async fn save_pet_placement(
    app: AppHandle,
    window: WebviewWindow,
    position: PetPlacement,
) -> Result<(), String> {
    let placement = if window.label() == "pet" {
        pet_window_placement(&window)?
    } else {
        position.validate()?
    };
    tauri::async_runtime::spawn_blocking(move || write_placement(&app, placement))
        .await
        .map_err(|error| format!("Could not save Ollie's spot: {error}"))?
}

#[tauri::command]
fn present_pet_message(
    app: AppHandle,
    message: String,
    acknowledgement_required: bool,
) -> Result<(), String> {
    present_workflow_message(&app, message, acknowledgement_required, None, None, None)
}

fn present_workflow_message(
    app: &AppHandle,
    message: String,
    acknowledgement_required: bool,
    acknowledgement_label: Option<String>,
    display_for: Option<Duration>,
    run_id: Option<String>,
) -> Result<(), String> {
    if message.trim().is_empty() || message.chars().count() > 140 {
        return Err("Pet messages must contain 1–140 characters.".into());
    }

    show_pet(app)?;
    let window = app
        .get_webview_window("pet")
        .ok_or_else(|| "Ollie's pet window is unavailable.".to_string())?;
    window
        .emit(
            "ollie://pet-message",
            PetMessage {
                acknowledgement_required,
                acknowledgement_label,
                display_for_ms: display_for.map(|duration| duration.as_millis().min(u64::MAX as u128) as u64),
                message,
                run_id,
            },
        )
        .map_err(|error| format!("Could not deliver Ollie's message: {error}"))
}

#[tauri::command]
fn list_workflows(service: tauri::State<'_, WorkflowService>) -> Result<Vec<Workflow>, String> {
    let workflows = service
        .workflows
        .lock()
        .map_err(|_| "Ollie's workflow service is unavailable.".to_string())?;
    let active_runs = service
        .active_runs
        .lock()
        .map_err(|_| "Ollie's workflow service is unavailable.".to_string())?;
    Ok(workflows
        .iter()
        .cloned()
        .map(|workflow| workflow_for_display(workflow, &active_runs))
        .collect())
}

#[tauri::command]
async fn save_workflow(
    app: AppHandle,
    service: tauri::State<'_, WorkflowService>,
    workflow: Workflow,
) -> Result<Workflow, String> {
    let workflow = validate_workflow(workflow)?;
    let workflow_id = workflow.id.clone();
    let saved = {
        let mut workflows = service
            .workflows
            .lock()
            .map_err(|_| "Ollie's workflow service is unavailable.".to_string())?;
        if let Some(index) = workflows.iter().position(|existing| existing.id == workflow_id) {
            workflows[index] = workflow;
        } else {
            workflows.push(workflow);
        }
        workflows
            .iter()
            .find(|existing| existing.id == workflow_id)
            .cloned()
            .ok_or_else(|| "Ollie could not find the saved workflow.".to_string())?
    };
    let workflows_for_write = service
        .workflows
        .lock()
        .map_err(|_| "Ollie's workflow service is unavailable.".to_string())?
        .clone();
    let app_for_write = app.clone();
    tauri::async_runtime::spawn_blocking(move || write_workflows(&app_for_write, &workflows_for_write))
        .await
        .map_err(|error| format!("Could not save Ollie's workflow: {error}"))??;
    Ok(workflow_for_display(saved, &HashMap::new()))
}

#[tauri::command]
fn run_workflow(
    app: AppHandle,
    service: tauri::State<'_, WorkflowService>,
    workflow_id: String,
) -> Result<(), String> {
    start_workflow_run(&app, &service, workflow_id.trim(), false)
}

#[tauri::command]
fn acknowledge_workflow_run(
    app: AppHandle,
    service: tauri::State<'_, WorkflowService>,
    run_id: String,
) -> Result<(), String> {
    let expired = {
        let mut active_runs = service
            .active_runs
            .lock()
            .map_err(|_| "Ollie's workflow service is unavailable.".to_string())?;
        let run = active_runs
            .get_mut(run_id.trim())
            .ok_or_else(|| "That workflow run is no longer waiting for acknowledgement.".to_string())?;
        if !matches!(run.status, WorkflowRunStatus::AwaitingAcknowledgement) {
            return Err("That workflow run is not waiting for acknowledgement.".into());
        }
        let expired = run.expires_at.is_some_and(|expires_at| expires_at <= Utc::now());
        if !expired {
            run.expires_at = None;
            run.status = WorkflowRunStatus::Running;
        }
        expired
    };
    persist_active_workflow_runs(&app, &service)?;

    if expired {
        finish_workflow_run(&app, &service, run_id.trim(), WorkflowRunStatus::TimedOut, Some("Acknowledgement expired.".into()))
    } else {
        advance_workflow_run(&app, &service, run_id.trim())
    }
}

fn start_workflow_run(
    app: &AppHandle,
    service: &WorkflowService,
    workflow_id: &str,
    scheduled: bool,
) -> Result<(), String> {
    let workflow = service
        .workflows
        .lock()
        .map_err(|_| "Ollie's workflow service is unavailable.".to_string())?
        .iter()
        .find(|workflow| workflow.id == workflow_id)
        .cloned()
        .ok_or_else(|| "Ollie could not find that workflow.".to_string())?;
    if scheduled && !workflow.enabled {
        return Ok(());
    }
    if service
        .active_runs
        .lock()
        .map_err(|_| "Ollie's workflow service is unavailable.".to_string())?
        .values()
        .any(|run| run.workflow_id == workflow.id)
    {
        return Err("This workflow already has an active run.".into());
    }

    let now = Utc::now();
    let id = format!("workflow-{}-{}", now.timestamp_millis(), service.next_run_id.fetch_add(1, Ordering::Relaxed));
    service
        .active_runs
        .lock()
        .map_err(|_| "Ollie's workflow service is unavailable.".to_string())?
        .insert(
            id.clone(),
            ActiveWorkflowRun {
                expires_at: None,
                id: id.clone(),
                next_step: 0,
                started_at: now,
                status: WorkflowRunStatus::Running,
                workflow_id: workflow.id,
            },
        );
    persist_active_workflow_runs(app, service)?;
    advance_workflow_run(app, service, &id)
}

fn advance_workflow_run(app: &AppHandle, service: &WorkflowService, run_id: &str) -> Result<(), String> {
    let run = service
        .active_runs
        .lock()
        .map_err(|_| "Ollie's workflow service is unavailable.".to_string())?
        .get(run_id)
        .cloned()
        .ok_or_else(|| "That workflow run no longer exists.".to_string())?;
    let workflow = service
        .workflows
        .lock()
        .map_err(|_| "Ollie's workflow service is unavailable.".to_string())?
        .iter()
        .find(|workflow| workflow.id == run.workflow_id)
        .cloned()
        .ok_or_else(|| "Ollie could not find the workflow for this run.".to_string())?;

    let Some(step) = workflow.steps.get(run.next_step) else {
        return finish_workflow_run(app, service, run_id, WorkflowRunStatus::Completed, None);
    };

    match step {
        WorkflowStep::OllieSay { ollie_say } => {
            let duration = parse_duration(&ollie_say.display_for, "Message display times")?;
            update_active_run(app, service, run_id, |active| {
                active.next_step += 1;
                active.status = WorkflowRunStatus::Running;
            })?;
            present_workflow_message(app, ollie_say.text.clone(), false, None, Some(duration), None)?;
            resume_after_message(app.clone(), run_id.to_string(), duration);
            Ok(())
        }
        WorkflowStep::OllieAsk { ollie_ask } => {
            let duration = parse_duration(&ollie_ask.expires_in, "Acknowledgement expiry times")?;
            let expires_at = Utc::now()
                + chrono::Duration::from_std(duration)
                    .map_err(|_| "The acknowledgement expiry is too large.".to_string())?;
            update_active_run(app, service, run_id, |active| {
                active.expires_at = Some(expires_at);
                active.next_step += 1;
                active.status = WorkflowRunStatus::AwaitingAcknowledgement;
            })?;
            present_workflow_message(
                app,
                ollie_ask.text.clone(),
                true,
                Some(ollie_ask.acknowledgement_label.clone()),
                None,
                Some(run_id.to_string()),
            )
        }
    }
}

fn update_active_run(
    app: &AppHandle,
    service: &WorkflowService,
    run_id: &str,
    update: impl FnOnce(&mut ActiveWorkflowRun),
) -> Result<(), String> {
    let mut active_runs = service
        .active_runs
        .lock()
        .map_err(|_| "Ollie's workflow service is unavailable.".to_string())?;
    let active = active_runs
        .get_mut(run_id)
        .ok_or_else(|| "That workflow run no longer exists.".to_string())?;
    update(active);
    drop(active_runs);
    persist_active_workflow_runs(app, service)
}

fn resume_after_message(app: AppHandle, run_id: String, duration: Duration) {
    thread::spawn(move || {
        thread::sleep(duration);
        let service = app.state::<WorkflowService>();
        let _ = advance_workflow_run(&app, &service, &run_id);
    });
}

fn finish_workflow_run(
    app: &AppHandle,
    service: &WorkflowService,
    run_id: &str,
    status: WorkflowRunStatus,
    message: Option<String>,
) -> Result<(), String> {
    let run = service
        .active_runs
        .lock()
        .map_err(|_| "Ollie's workflow service is unavailable.".to_string())?
        .remove(run_id)
        .ok_or_else(|| "That workflow run no longer exists.".to_string())?;
    persist_active_workflow_runs(app, service)?;
    let workflows_for_write = {
        let mut workflows = service
            .workflows
            .lock()
            .map_err(|_| "Ollie's workflow service is unavailable.".to_string())?;
        let workflow = workflows
            .iter_mut()
            .find(|workflow| workflow.id == run.workflow_id)
            .ok_or_else(|| "Ollie could not find the workflow for this run.".to_string())?;
        workflow.last_run = Some(WorkflowRunSummary {
            finished_at: Some(Utc::now().to_rfc3339()),
            message,
            started_at: run.started_at.to_rfc3339(),
            status,
        });
        workflows.clone()
    };
    write_workflows(app, &workflows_for_write)
}

fn workflow_for_display(
    mut workflow: Workflow,
    active_runs: &HashMap<String, ActiveWorkflowRun>,
) -> Workflow {
    workflow.next_run = if workflow.enabled {
        next_run(&workflow.when.cron, Utc::now())
            .ok()
            .map(|next| next.to_rfc3339())
    } else {
        None
    };
    if let Some(run) = active_runs.values().find(|run| run.workflow_id == workflow.id) {
        workflow.last_run = Some(WorkflowRunSummary {
            finished_at: None,
            message: None,
            started_at: run.started_at.to_rfc3339(),
            status: run.status.clone(),
        });
    }
    workflow
}

fn start_workflow_scheduler(app: AppHandle) {
    thread::spawn(move || {
        let mut last_tick = Utc::now();
        let mut has_observed_a_tick = false;
        loop {
            let now = Utc::now();
            let service = app.state::<WorkflowService>();
            if has_observed_a_tick && now - last_tick <= chrono::Duration::seconds(30) {
                let _ = start_due_workflows(&app, &service);
            }
            let _ = expire_workflow_runs(&app, &service);
            last_tick = now;
            has_observed_a_tick = true;
            thread::sleep(Duration::from_secs(15));
        }
    });
}

fn start_due_workflows(app: &AppHandle, service: &WorkflowService) -> Result<(), String> {
    let now = Utc::now();
    let mut due_workflow_ids = vec![];
    let workflows_for_write = {
        let mut workflows = service
            .workflows
            .lock()
            .map_err(|_| "Ollie's workflow service is unavailable.".to_string())?;
        let mut changed = false;
        for workflow in workflows.iter_mut().filter(|workflow| workflow.enabled) {
            let Some(due_at) = due_run(&workflow.when.cron, now)? else {
                continue;
            };
            let due_at = due_at.to_rfc3339();
            if workflow.last_scheduled_at.as_deref() == Some(due_at.as_str()) {
                continue;
            }
            workflow.last_scheduled_at = Some(due_at);
            due_workflow_ids.push(workflow.id.clone());
            changed = true;
        }
        changed.then(|| workflows.clone())
    };
    if let Some(workflows) = workflows_for_write {
        write_workflows(app, &workflows)?;
    }
    for workflow_id in due_workflow_ids {
        let _ = start_workflow_run(app, service, &workflow_id, true);
    }
    Ok(())
}

fn expire_workflow_runs(app: &AppHandle, service: &WorkflowService) -> Result<(), String> {
    let now = Utc::now();
    let expired_run_ids: Vec<_> = service
        .active_runs
        .lock()
        .map_err(|_| "Ollie's workflow service is unavailable.".to_string())?
        .values()
        .filter(|run| matches!(run.status, WorkflowRunStatus::AwaitingAcknowledgement))
        .filter(|run| run.expires_at.is_some_and(|expires_at| expires_at <= now))
        .map(|run| run.id.clone())
        .collect();
    for run_id in expired_run_ids {
        let _ = hide_pet(app.clone());
        finish_workflow_run(app, service, &run_id, WorkflowRunStatus::TimedOut, Some("Acknowledgement expired.".into()))?;
    }
    Ok(())
}

fn recover_workflow_runs(app: AppHandle) {
    let service = app.state::<WorkflowService>();
    let runs: Vec<_> = match service.active_runs.lock() {
        Ok(active_runs) => active_runs.values().cloned().collect(),
        Err(_) => return,
    };

    for run in runs {
        let can_resume = matches!(run.status, WorkflowRunStatus::AwaitingAcknowledgement)
            && run.expires_at.is_some_and(|expires_at| expires_at > Utc::now());
        if !can_resume {
            let status = if run.expires_at.is_some_and(|expires_at| expires_at <= Utc::now()) {
                WorkflowRunStatus::TimedOut
            } else {
                WorkflowRunStatus::Failed
            };
            let message = if matches!(&status, WorkflowRunStatus::TimedOut) {
                "Acknowledgement expired while Ollie was closed."
            } else {
                "Ollie was closed before this workflow finished."
            };
            let _ = finish_workflow_run(&app, &service, &run.id, status, Some(message.into()));
            continue;
        }

        let step = service
            .workflows
            .lock()
            .ok()
            .and_then(|workflows| workflows.iter().find(|workflow| workflow.id == run.workflow_id).cloned())
            .and_then(|workflow| workflow.steps.get(run.next_step.saturating_sub(1)).cloned());
        if let Some(WorkflowStep::OllieAsk { ollie_ask }) = step {
            if present_workflow_message(
                &app,
                ollie_ask.text,
                true,
                Some(ollie_ask.acknowledgement_label),
                None,
                Some(run.id.clone()),
            )
            .is_ok()
            {
                continue;
            }
        }
        let _ = finish_workflow_run(
            &app,
            &service,
            &run.id,
            WorkflowRunStatus::Failed,
            Some("Ollie could not resume this workflow after reopening.".into()),
        );
    }
}

#[tauri::command]
fn hide_pet(app: AppHandle) -> Result<(), String> {
    let window = app
        .get_webview_window("pet")
        .ok_or_else(|| "Ollie's pet window is unavailable.".to_string())?;
    window
        .hide()
        .map_err(|error| format!("Could not hide Ollie: {error}"))
}

fn show_pet(app: &AppHandle) -> Result<(), String> {
    let window = app
        .get_webview_window("pet")
        .ok_or_else(|| "Ollie's pet window is unavailable.".to_string())?;
    window
        .unminimize()
        .map_err(|error| format!("Could not restore Ollie: {error}"))?;
    place_cat_window(app, &window)?;
    window
        .show()
        .map_err(|error| format!("Could not show Ollie: {error}"))
}

fn place_cat_window(app: &AppHandle, window: &WebviewWindow) -> Result<(), String> {
    let preferences = read_preferences(app)?;
    let Some(monitor) = app
        .primary_monitor()
        .map_err(|error| format!("Could not find the primary display: {error}"))?
    else {
        return Ok(());
    };
    let work_area = monitor.work_area();
    let window_size = window
        .outer_size()
        .map_err(|error| format!("Could not read Ollie's size: {error}"))?;
    let x = if preferences.corner == "bottom-left" {
        work_area.position.x
    } else {
        work_area.position.x + work_area.size.width.saturating_sub(window_size.width) as i32
    };
    let y = work_area.position.y + work_area.size.height.saturating_sub(window_size.height) as i32;
    window
        .set_position(PhysicalPosition::new(x, y))
        .map_err(|error| format!("Could not place Ollie: {error}"))
}

#[tauri::command]
async fn get_cat_preferences(app: AppHandle) -> Result<CatPreferences, String> {
    tauri::async_runtime::spawn_blocking(move || read_preferences(&app))
        .await
        .map_err(|error| format!("Could not load Ollie's preferences: {error}"))?
}

#[tauri::command]
async fn save_cat_preferences(app: AppHandle, preferences: CatPreferences) -> Result<(), String> {
    let preferences = preferences.validate()?;
    let event_preferences = preferences.clone();
    let app_for_write = app.clone();
    tauri::async_runtime::spawn_blocking(move || write_preferences(&app_for_write, preferences))
        .await
        .map_err(|error| format!("Could not save Ollie's preferences: {error}"))??;
    if let Some(window) = app.get_webview_window("pet") {
        place_cat_window(&app, &window)?;
        window
            .emit("ollie://cat-preferences", event_preferences)
            .map_err(|error| format!("Could not update Ollie: {error}"))?;
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let saved_workflows = read_workflows(&app.handle())?;
            let active_workflow_runs = read_active_workflow_runs(&app.handle())?;
            app.manage(WorkflowService {
                active_runs: Mutex::new(active_workflow_runs),
                next_run_id: AtomicU64::new(1),
                workflows: Mutex::new(saved_workflows),
            });
            let show_pet_item = MenuItemBuilder::with_id("show-pet", "Show Ollie").build(app)?;
            let open_settings =
                MenuItemBuilder::with_id("open-settings", "Open settings…").build(app)?;
            let quit = MenuItemBuilder::with_id("quit", "Quit Ollie").build(app)?;
            let menu = MenuBuilder::new(app)
                .items(&[&show_pet_item, &open_settings])
                .separator()
                .item(&quit)
                .build()?;

            let theme = app
                .get_webview_window("settings")
                .and_then(|window| window.theme().ok())
                .unwrap_or(Theme::Light);

            TrayIconBuilder::with_id(TRAY_ICON_ID)
                .icon(tray_icon_for(&theme)?)
                .icon_as_template(false)
                .menu(&menu)
                .on_menu_event(|app, event| match event.id().as_ref() {
                    "show-pet" => {
                        let _ = show_pet(app);
                    }
                    "open-settings" => {
                        if let Some(window) = app.get_webview_window("settings") {
                            let _ = window.show();
                            let _ = window.set_focus();
                        }
                    }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .build(app)?;
            recover_workflow_runs(app.handle().clone());
            start_workflow_scheduler(app.handle().clone());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            acknowledge_workflow_run,
            get_cat_preferences,
            get_pet_placement,
            hide_pet,
            list_workflows,
            present_pet_message,
            run_workflow,
            save_pet_placement,
            save_cat_preferences,
            save_workflow
        ])
        .on_window_event(|window, event| {
            if let WindowEvent::ThemeChanged(theme) = event {
                let _ = update_tray_icon(window.app_handle(), theme);
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running Ollie");
}

#[cfg(test)]
mod tests {
    use super::PetPlacement;

    #[test]
    fn clamps_saved_placement_to_the_usable_surface() {
        let placement = PetPlacement { x: -12.0, y: 140.0 }.validate().unwrap();
        assert_eq!(placement.x, 0.0);
        assert_eq!(placement.y, 100.0);
    }

    #[test]
    fn rejects_non_finite_placement() {
        assert!(PetPlacement {
            x: f64::NAN,
            y: 50.0
        }
        .validate()
        .is_err());
    }
}
