use base64::prelude::*;
use image::imageops::FilterType;
use std::io::Cursor;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use tauri::{
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    Emitter, Manager,
};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, Shortcut, ShortcutState};
use xcap::Monitor;

#[derive(serde::Serialize)]
pub struct SystemStats {
    pub cpu_usage: f32,
    pub total_memory_mb: u64,
    pub used_memory_mb: u64,
    pub free_memory_mb: u64,
    pub memory_usage_percent: f32,
    pub os_name: String,
}

#[tauri::command]
fn capture_screen() -> Result<String, String> {
    let monitors = Monitor::all().map_err(|e| format!("Không thể phát hiện màn hình: {}", e))?;
    let monitor = monitors
        .into_iter()
        .find(|m| m.is_primary().unwrap_or(false))
        .or_else(|| Monitor::all().ok()?.into_iter().next())
        .ok_or_else(|| "Không tìm thấy màn hình nào để chụp".to_string())?;

    let img = monitor
        .capture_image()
        .map_err(|e| format!("Lỗi chụp màn hình: {}", e))?;

    let dynamic_img = image::DynamicImage::ImageRgba8(img);

    // Nén và resize màn hình về tối đa 1280px để tối ưu dung lượng và tốc độ gửi tới AI Vision
    let resized = if dynamic_img.width() > 1280 || dynamic_img.height() > 1280 {
        dynamic_img.resize(1280, 1280, FilterType::Triangle)
    } else {
        dynamic_img
    };

    let mut buffer = Vec::new();
    let mut cursor = Cursor::new(&mut buffer);
    resized
        .write_to(&mut cursor, image::ImageFormat::Jpeg)
        .map_err(|e| format!("Lỗi nén ảnh JPEG: {}", e))?;

    let base64_str = BASE64_STANDARD.encode(&buffer);
    Ok(base64_str)
}

#[tauri::command]
fn open_url(url: String) -> Result<String, String> {
    let trimmed = url.trim();
    if !trimmed.starts_with("http://") && !trimmed.starts_with("https://") {
        return Err("URL không hợp lệ. Chỉ chấp nhận các liên kết bắt đầu bằng http:// hoặc https://".to_string());
    }
    open::that(trimmed).map_err(|e| format!("Không thể mở trình duyệt: {}", e))?;
    Ok(format!("Đã mở trang web: {}", trimmed))
}

#[tauri::command]
fn open_app(app_name: String) -> Result<String, String> {
    let lower = app_name.trim().to_lowercase();
    let command_to_run = match lower.as_str() {
        "notepad" | "ghi chú" => "notepad.exe",
        "calc" | "calculator" | "máy tính" => "calc.exe",
        "explorer" | "tệp" | "thư mục" => "explorer.exe",
        "taskmgr" | "task manager" => "taskmgr.exe",
        "code" | "vs code" | "vscode" => "code",
        "mspaint" | "paint" | "vẽ" => "mspaint.exe",
        _ => return Err(format!("Ứng dụng '{}' không nằm trong danh sách an toàn cho phép mở tự động.", app_name)),
    };

    open::that(command_to_run).map_err(|e| format!("Không thể mở ứng dụng '{}': {}", app_name, e))?;
    Ok(format!("Đã mở ứng dụng: {}", app_name))
}

#[tauri::command]
fn get_system_stats() -> Result<SystemStats, String> {
    let mut sys = sysinfo::System::new_all();
    sys.refresh_all();
    std::thread::sleep(sysinfo::MINIMUM_CPU_UPDATE_INTERVAL);
    sys.refresh_cpu_usage();

    let total_mem = sys.total_memory() / 1024 / 1024;
    let used_mem = sys.used_memory() / 1024 / 1024;
    let free_mem = total_mem.saturating_sub(used_mem);
    let mem_percent = if total_mem > 0 {
        (used_mem as f32 / total_mem as f32) * 100.0
    } else {
        0.0
    };

    let cpu_usage = sys.global_cpu_usage();
    let os_name = sysinfo::System::name().unwrap_or_else(|| "Windows".to_string());

    Ok(SystemStats {
        cpu_usage: (cpu_usage * 10.0).round() / 10.0,
        total_memory_mb: total_mem,
        used_memory_mb: used_mem,
        free_memory_mb: free_mem,
        memory_usage_percent: (mem_percent * 10.0).round() / 10.0,
        os_name,
    })
}

#[tauri::command]
fn write_to_clipboard(text: String) -> Result<String, String> {
    let mut clipboard = arboard::Clipboard::new().map_err(|e| format!("Lỗi truy cập clipboard: {}", e))?;
    clipboard.set_text(&text).map_err(|e| format!("Không thể lưu vào clipboard: {}", e))?;
    Ok("Đã sao chép vào clipboard thành công".to_string())
}

#[tauri::command]
fn read_from_clipboard() -> Result<String, String> {
    let mut clipboard = arboard::Clipboard::new().map_err(|e| format!("Lỗi truy cập clipboard: {}", e))?;
    let text = clipboard.get_text().map_err(|e| format!("Không thể đọc clipboard: {}", e))?;
    Ok(text)
}

#[tauri::command]
fn hide_window(window: tauri::Window) -> Result<(), String> {
    window.hide().map_err(|e| format!("Lỗi ẩn cửa sổ: {}", e))
}

#[tauri::command]
fn show_window(window: tauri::Window) -> Result<(), String> {
    window.show().map_err(|e| format!("Lỗi hiện cửa sổ: {}", e))?;
    window.set_focus().map_err(|e| format!("Lỗi tiêu điểm cửa sổ: {}", e))?;
    Ok(())
}

#[tauri::command]
fn exit_app(app_handle: tauri::AppHandle) {
    app_handle.exit(0);
}

#[tauri::command]
fn set_click_through(window: tauri::Window, ignore: bool) -> Result<(), String> {
    window.set_ignore_cursor_events(ignore).map_err(|e| format!("Lỗi đổi chế độ xuyên chuột: {}", e))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .on_window_event(|window, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .setup(|app| {
            let clickthrough_state = Arc::new(AtomicBool::new(false));
            let ct_for_tray = clickthrough_state.clone();
            let ct_for_hotkey = clickthrough_state.clone();

            // Setup Tray Menu
            let show_item = MenuItem::with_id(app, "toggle_pet", "🐾 Hiện / Ẩn Nyaa (Alt+N)", true, None::<&str>)?;
            let clickthrough_item = MenuItem::with_id(app, "toggle_clickthrough", "👻 Bật/Tắt Xuyên chuột (Alt+X)", true, None::<&str>)?;
            let chat_item = MenuItem::with_id(app, "open_chat", "💬 Mở Trò chuyện", true, None::<&str>)?;
            let settings_item = MenuItem::with_id(app, "open_settings", "⚙️ Cài đặt", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "quit", "❌ Thoát Nyaa", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show_item, &clickthrough_item, &chat_item, &settings_item, &quit_item])?;

            let icon = app.default_window_icon().unwrap().clone();
            let _tray = TrayIconBuilder::new()
                .icon(icon)
                .menu(&menu)
                .show_menu_on_left_click(false)
                .tooltip("Nyaa AI Desktop Companion")
                .on_menu_event(move |app, event| {
                    match event.id.as_ref() {
                        "toggle_pet" => {
                            if let Some(window) = app.get_webview_window("main") {
                                if window.is_visible().unwrap_or(false) {
                                    let _ = window.hide();
                                } else {
                                    let _ = window.show();
                                    let _ = window.set_focus();
                                }
                            }
                        }
                        "toggle_clickthrough" => {
                            let new_val = !ct_for_tray.load(Ordering::SeqCst);
                            ct_for_tray.store(new_val, Ordering::SeqCst);
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.set_ignore_cursor_events(new_val);
                                let _ = window.emit("nyaa-clickthrough-changed", new_val);
                            }
                        }
                        "open_chat" => {
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.set_focus();
                                let _ = window.emit("nyaa-navigate", "chat");
                            }
                        }
                        "open_settings" => {
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.set_focus();
                                let _ = window.emit("nyaa-navigate", "settings");
                            }
                        }
                        "quit" => {
                            app.exit(0);
                        }
                        _ => {}
                    }
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        let app = tray.app_handle();
                        if let Some(window) = app.get_webview_window("main") {
                            if window.is_visible().unwrap_or(false) {
                                let _ = window.hide();
                            } else {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                    }
                })
                .build(app)?;

            // Register Global Shortcut Alt+N (Toggle Show/Hide)
            if let Ok(shortcut_n) = "alt+n".parse::<Shortcut>() {
                let app_handle_n = app.handle().clone();
                let _ = app.global_shortcut().on_shortcut(shortcut_n, move |_app, _shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        if let Some(window) = app_handle_n.get_webview_window("main") {
                            if window.is_visible().unwrap_or(false) {
                                let _ = window.hide();
                            } else {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                    }
                });
            }

            // Register Global Shortcut Alt+X (Toggle Click-Through)
            if let Ok(shortcut_x) = "alt+x".parse::<Shortcut>() {
                let app_handle_x = app.handle().clone();
                let ct_x = ct_for_hotkey.clone();
                let _ = app.global_shortcut().on_shortcut(shortcut_x, move |_app, _shortcut, event| {
                    if event.state() == ShortcutState::Pressed {
                        let new_val = !ct_x.load(Ordering::SeqCst);
                        ct_x.store(new_val, Ordering::SeqCst);
                        if let Some(window) = app_handle_x.get_webview_window("main") {
                            let _ = window.set_ignore_cursor_events(new_val);
                            let _ = window.emit("nyaa-clickthrough-changed", new_val);
                        }
                    }
                });
            }

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            capture_screen,
            open_url,
            open_app,
            get_system_stats,
            write_to_clipboard,
            read_from_clipboard,
            hide_window,
            show_window,
            exit_app,
            set_click_through
        ])
        .run(tauri::generate_context!())
        .expect("error while running Nyaa desktop companion");
}
