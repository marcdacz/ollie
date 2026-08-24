use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf};
use tauri::{
    image::Image,
    menu::{MenuBuilder, MenuItemBuilder},
    tray::TrayIconBuilder,
    AppHandle, Emitter, Manager, PhysicalPosition, Theme, WebviewWindow, WindowEvent,
};

const PLACEMENT_FILE: &str = "pet-placement.json";
const PREFERENCES_FILE: &str = "cat-preferences.json";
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
    message: String,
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
    if message.trim().is_empty() || message.chars().count() > 140 {
        return Err("Pet messages must contain 1–140 characters.".into());
    }

    show_pet(&app)?;
    let window = app
        .get_webview_window("pet")
        .ok_or_else(|| "Ollie's pet window is unavailable.".to_string())?;
    window
        .emit(
            "ollie://pet-message",
            PetMessage {
                acknowledgement_required,
                message,
            },
        )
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
