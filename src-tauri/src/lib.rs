use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf};
use tauri::{
    menu::{MenuBuilder, MenuItemBuilder},
    tray::TrayIconBuilder,
    AppHandle, Emitter, Manager, PhysicalPosition, WebviewWindow,
};

const PLACEMENT_FILE: &str = "pet-placement.json";
const PREFERENCES_FILE: &str = "cat-preferences.json";
const PET_WIDTH: u32 = 156;
const PET_HEIGHT: u32 = 120;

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

impl Default for CatPreferences {
    fn default() -> Self {
        Self { corner: "bottom-right".into(), theme: "apricot".into() }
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

fn read_preferences(app: &AppHandle) -> Result<CatPreferences, String> {
    let contents = match fs::read_to_string(preferences_path(app)?) {
        Ok(contents) => contents,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(CatPreferences::default()),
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

fn place_pet_window(app: &AppHandle, window: &WebviewWindow) -> Result<(), String> {
    let Some(placement) = read_placement(app)? else {
        return Ok(());
    };
    let Some(monitor) = window
        .current_monitor()
        .map_err(|error| format!("Could not find Ollie's display: {error}"))?
        .or(app
            .primary_monitor()
            .map_err(|error| format!("Could not find the primary display: {error}"))?)
    else {
        return Ok(());
    };

    let monitor_position = monitor.position();
    let monitor_size = monitor.size();
    let available_width = monitor_size.width.saturating_sub(PET_WIDTH) as f64;
    let available_height = monitor_size.height.saturating_sub(PET_HEIGHT) as f64;
    let x = monitor_position.x + (available_width * placement.x / 100.0).round() as i32;
    let y = monitor_position.y + (available_height * placement.y / 100.0).round() as i32;
    window
        .set_position(PhysicalPosition::new(x, y))
        .map_err(|error| format!("Could not place Ollie: {error}"))
}

fn pet_window_placement(window: &WebviewWindow) -> Result<PetPlacement, String> {
    let monitor = window
        .current_monitor()
        .map_err(|error| format!("Could not find Ollie's display: {error}"))?
        .ok_or_else(|| "Ollie could not find a display for this spot.".to_string())?;
    let monitor_position = monitor.position();
    let monitor_size = monitor.size();
    let window_position = window
        .outer_position()
        .map_err(|error| format!("Could not read Ollie's position: {error}"))?;
    let available_width = monitor_size.width.saturating_sub(PET_WIDTH).max(1) as f64;
    let available_height = monitor_size.height.saturating_sub(PET_HEIGHT).max(1) as f64;

    PetPlacement {
        x: (window_position.x - monitor_position.x) as f64 / available_width * 100.0,
        y: (window_position.y - monitor_position.y) as f64 / available_height * 100.0,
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
fn present_pet_message(app: AppHandle, message: String) -> Result<(), String> {
    if message.trim().is_empty() || message.chars().count() > 140 {
        return Err("Pet messages must contain 1–140 characters.".into());
    }

    let window = app
        .get_webview_window("pet")
        .ok_or_else(|| "Ollie's pet window is unavailable.".to_string())?;
    place_pet_window(&app, &window)?;
    window
        .show()
        .map_err(|error| format!("Could not show Ollie: {error}"))?;
    window
        .emit("ollie://pet-message", message)
        .map_err(|error| format!("Could not deliver Ollie's message: {error}"))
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
    let monitor_position = monitor.position();
    let monitor_size = monitor.size();
    let x = if preferences.corner == "bottom-left" {
        monitor_position.x
    } else {
        monitor_position.x + monitor_size.width.saturating_sub(PET_WIDTH) as i32
    };
    let y = monitor_position.y + monitor_size.height.saturating_sub(PET_HEIGHT + 16) as i32;
    window.set_position(PhysicalPosition::new(x, y))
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
        window.emit("ollie://cat-preferences", event_preferences)
            .map_err(|error| format!("Could not update Ollie: {error}"))?;
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let show_pet_item = MenuItemBuilder::with_id("show-pet", "Show Ollie").build(app)?;
            let open_settings =
                MenuItemBuilder::with_id("open-settings", "Open settings…").build(app)?;
            let quit = MenuItemBuilder::with_id("quit", "Quit Ollie").build(app)?;
            let menu = MenuBuilder::new(app)
                .items(&[&show_pet_item, &open_settings])
                .separator()
                .item(&quit)
                .build()?;

            TrayIconBuilder::with_id("ollie-tray")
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
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_cat_preferences,
            get_pet_placement,
            hide_pet,
            present_pet_message,
            save_pet_placement,
            save_cat_preferences
        ])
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
