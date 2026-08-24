use chrono::{DateTime, Utc};
use chrono_tz::Tz;
use cron::Schedule;
use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf, str::FromStr};
use tauri::{AppHandle, Manager};

pub const WORKFLOWS_FILE: &str = "workflows.yaml";

#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct Workflow {
    pub enabled: bool,
    pub id: String,
    #[serde(default)]
    pub last_run: Option<WorkflowRunSummary>,
    #[serde(default)]
    pub last_scheduled_at: Option<String>,
    pub name: String,
    #[serde(default)]
    pub next_run: Option<String>,
    pub steps: Vec<WorkflowStep>,
    pub when: WorkflowWhen,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct WorkflowWhen {
    pub cron: CronTrigger,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct CronTrigger {
    pub expression: String,
    pub timezone: String,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(untagged)]
pub enum WorkflowStep {
    OllieAsk { ollie_ask: OllieAsk },
    OllieSay { ollie_say: OllieSay },
}

#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct OllieSay {
    pub display_for: String,
    pub text: String,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct OllieAsk {
    pub acknowledgement_label: String,
    pub expires_in: String,
    pub text: String,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum WorkflowRunStatus {
    AwaitingAcknowledgement,
    Completed,
    Failed,
    Running,
    TimedOut,
}

#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct WorkflowRunSummary {
    #[serde(default)]
    pub finished_at: Option<String>,
    #[serde(default)]
    pub message: Option<String>,
    pub started_at: String,
    pub status: WorkflowRunStatus,
}

pub fn workflows_path(app: &AppHandle) -> Result<PathBuf, String> {
    let directory = app
        .path()
        .app_data_dir()
        .map_err(|error| format!("Could not find Ollie's local data folder: {error}"))?;
    fs::create_dir_all(&directory)
        .map_err(|error| format!("Could not prepare Ollie's local data folder: {error}"))?;
    Ok(directory.join(WORKFLOWS_FILE))
}

pub fn read_workflows(app: &AppHandle) -> Result<Vec<Workflow>, String> {
    let contents = match fs::read_to_string(workflows_path(app)?) {
        Ok(contents) => contents,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(vec![]),
        Err(error) => return Err(format!("Could not read Ollie's workflows: {error}")),
    };

    serde_yaml::from_str(&contents).map_err(|error| format!("Ollie's workflow file is not valid: {error}"))
}

pub fn write_workflows(app: &AppHandle, workflows: &[Workflow]) -> Result<(), String> {
    let contents = serde_yaml::to_string(workflows)
        .map_err(|error| format!("Could not encode Ollie's workflows: {error}"))?;
    let path = workflows_path(app)?;
    let temporary_path = path.with_extension("yaml.tmp");
    fs::write(&temporary_path, contents)
        .map_err(|error| format!("Could not prepare Ollie's workflow save: {error}"))?;
    fs::rename(&temporary_path, path)
        .map_err(|error| format!("Could not save Ollie's workflows: {error}"))
}

pub fn validate_workflow(mut workflow: Workflow) -> Result<Workflow, String> {
    workflow.id = workflow.id.trim().to_owned();
    workflow.name = workflow.name.trim().to_owned();
    if workflow.id.is_empty() {
        return Err("A workflow needs an id.".into());
    }
    if workflow.name.is_empty() || workflow.name.chars().count() > 80 {
        return Err("Workflow names must contain 1–80 characters.".into());
    }
    if workflow.steps.is_empty() || workflow.steps.len() > 12 {
        return Err("A workflow needs between 1 and 12 steps.".into());
    }

    parse_schedule(&workflow.when.cron)?;
    for step in &workflow.steps {
        match step {
            WorkflowStep::OllieSay { ollie_say } => {
                validate_message(&ollie_say.text)?;
                parse_duration(&ollie_say.display_for, "Message display times")?;
            }
            WorkflowStep::OllieAsk { ollie_ask } => {
                validate_message(&ollie_ask.text)?;
                if ollie_ask.acknowledgement_label.trim().is_empty()
                    || ollie_ask.acknowledgement_label.chars().count() > 24
                {
                    return Err("Acknowledgement labels must contain 1–24 characters.".into());
                }
                parse_duration(&ollie_ask.expires_in, "Acknowledgement expiry times")?;
            }
        }
    }

    workflow.next_run = None;
    Ok(workflow)
}

pub fn next_run(cron: &CronTrigger, now: DateTime<Utc>) -> Result<DateTime<Utc>, String> {
    let timezone = Tz::from_str(cron.timezone.trim())
        .map_err(|_| "Use an IANA timezone such as Australia/Melbourne.".to_string())?;
    let schedule = parse_schedule(cron)?;
    schedule
        .after(&now.with_timezone(&timezone))
        .next()
        .map(|next| next.with_timezone(&Utc))
        .ok_or_else(|| "That cron schedule has no future run.".to_string())
}

pub fn due_run(cron: &CronTrigger, now: DateTime<Utc>) -> Result<Option<DateTime<Utc>>, String> {
    let timezone = Tz::from_str(cron.timezone.trim())
        .map_err(|_| "Use an IANA timezone such as Australia/Melbourne.".to_string())?;
    let schedule = parse_schedule(cron)?;
    let lookback = now - chrono::Duration::seconds(20);
    Ok(schedule
        .after(&lookback.with_timezone(&timezone))
        .next()
        .map(|candidate| candidate.with_timezone(&Utc))
        .filter(|candidate| *candidate <= now))
}

pub fn parse_duration(value: &str, label: &str) -> Result<std::time::Duration, String> {
    let trimmed = value.trim();
    if trimmed.len() < 2 {
        return Err(format!("{label} use a number followed by s, m, or h."));
    }
    let (amount, unit) = trimmed.split_at(trimmed.len() - 1);
    let amount = amount
        .parse::<u64>()
        .map_err(|_| format!("{label} use a number followed by s, m, or h."))?;
    if amount == 0 {
        return Err(format!("{label} must be longer than zero."));
    }
    let seconds = match unit {
        "s" => amount,
        "m" => amount.saturating_mul(60),
        "h" => amount.saturating_mul(3_600),
        _ => return Err(format!("{label} use a number followed by s, m, or h.")),
    };
    if seconds > 86_400 {
        return Err(format!("{label} cannot be longer than 24 hours."));
    }
    Ok(std::time::Duration::from_secs(seconds))
}

fn parse_schedule(cron: &CronTrigger) -> Result<Schedule, String> {
    let fields: Vec<_> = cron.expression.split_whitespace().collect();
    if fields.len() != 5 {
        return Err("Cron schedules need five fields: minute, hour, day of month, month, day of week.".into());
    }
    let expanded = format!("0 {} *", cron.expression.trim());
    Schedule::from_str(&expanded).map_err(|_| "That cron schedule is not valid.".into())
}

fn validate_message(message: &str) -> Result<(), String> {
    let length = message.trim().chars().count();
    if !(1..=140).contains(&length) {
        return Err("Pet messages must contain 1–140 characters.".into());
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn cron(expression: &str) -> CronTrigger {
        CronTrigger { expression: expression.into(), timezone: "Australia/Melbourne".into() }
    }

    #[test]
    fn supports_five_field_cron_schedules() {
        let next = next_run(&cron("0 9 * * 1-5"), "2026-08-23T22:59:00Z".parse().unwrap()).unwrap();
        assert_eq!(next.to_rfc3339(), "2026-08-23T23:00:00+00:00");
    }

    #[test]
    fn rejects_durations_without_a_unit() {
        assert!(parse_duration("30", "Expiry").is_err());
        assert_eq!(parse_duration("30m", "Expiry").unwrap().as_secs(), 1_800);
    }
}
