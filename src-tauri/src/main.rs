// Reference Board: the board itself is app/index.html. This file adds what a
// web page can't do on its own: the Windows Save dialog, an install check for
// updates, and the plugins for shortcuts, window state and updates.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::ipc::{InvokeBody, Request};
use tauri::Manager;
use tauri_plugin_dialog::DialogExt;
use tauri_plugin_window_state::StateFlags;

/// Decodes the %XX escapes of encodeURIComponent.
fn percent_decode(s: &str) -> String {
    let b = s.as_bytes();
    let mut out = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' && i + 2 < b.len() {
            if let Ok(v) = u8::from_str_radix(&s[i + 1..i + 3], 16) {
                out.push(v);
                i += 3;
                continue;
            }
        }
        out.push(b[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// Shows the Save dialog and writes the bytes sent as the request body.
/// The file name comes in the x-name header, URI-encoded.
#[tauri::command]
async fn save_file(app: tauri::AppHandle, request: Request<'_>) -> Result<bool, String> {
    let name = request
        .headers()
        .get("x-name")
        .and_then(|v| v.to_str().ok())
        .map(percent_decode)
        .unwrap_or_else(|| "board.png".into());
    let InvokeBody::Raw(bytes) = request.body() else {
        return Err("EINVAL: expected file bytes".into());
    };
    let is_json = name.to_lowercase().ends_with(".json");
    let mut dialog = app.dialog().file().set_file_name(&name);
    dialog = if is_json {
        dialog.add_filter("Board file", &["json"])
    } else {
        dialog.add_filter("PNG image", &["png"])
    };
    if let Ok(dir) = app.path().picture_dir() {
        dialog = dialog.set_directory(dir);
    }
    let Some(path) = dialog.blocking_save_file() else {
        return Err("ECANCELED".into());
    };
    let path = path.into_path().map_err(|e| e.to_string())?;
    std::fs::write(&path, bytes).map_err(|e| e.to_string())?;
    Ok(true)
}

/// True when running from an install (the installer puts uninstall.exe next
/// to the app). The portable exe updates through update_portable instead.
#[tauri::command]
fn is_installed() -> bool {
    std::env::current_exe()
        .ok()
        .and_then(|p| p.parent().map(|d| d.join("uninstall.exe").exists()))
        .unwrap_or(false)
}

/// Updates the portable exe: downloads the new portable build next to it,
/// then a hidden PowerShell waits for this app to close, swaps the file in
/// and starts it again. Paths reach the script through environment variables.
#[tauri::command]
async fn update_portable(app: tauri::AppHandle, version: String) -> Result<(), String> {
    let ok = !version.is_empty()
        && version.split('.').count() == 3
        && version.split('.').all(|p| !p.is_empty() && p.chars().all(|c| c.is_ascii_digit()));
    if !ok {
        return Err("bad version".into());
    }
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    let name = exe.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
    let new = exe.with_file_name(format!("{name}.update"));
    let url = format!(
        "https://github.com/Alfajoose/reference-board/releases/download/v{version}/Reference-Board-{version}-portable.exe"
    );
    portable::download(&url, &new).await?;
    let size = std::fs::metadata(&new).map(|m| m.len()).unwrap_or(0);
    if size < 1_000_000 {
        let _ = std::fs::remove_file(&new);
        return Err("download incomplete".into());
    }
    portable::swap_and_restart(&exe, &new)?;
    app.exit(0);
    Ok(())
}

#[cfg(windows)]
mod portable {
    use std::os::windows::process::CommandExt;
    use std::path::Path;
    use std::process::Command;
    const NO_WINDOW: u32 = 0x0800_0000;

    pub async fn download(url: &str, to: &Path) -> Result<(), String> {
        let (url, to) = (url.to_string(), to.to_path_buf());
        let status = tauri::async_runtime::spawn_blocking(move || {
            Command::new("curl.exe")
                .args(["-fsSL", "--retry", "2", "-o"])
                .arg(&to)
                .arg(&url)
                .creation_flags(NO_WINDOW)
                .status()
        })
        .await
        .map_err(|e| e.to_string())?
        .map_err(|e| e.to_string())?;
        if status.success() { Ok(()) } else { Err("download failed".into()) }
    }

    pub fn swap_and_restart(exe: &Path, new: &Path) -> Result<(), String> {
        let script = "Wait-Process -Id ([int]$env:RB_PID) -ErrorAction SilentlyContinue; Start-Sleep -Milliseconds 400; \
            for ($i = 0; $i -lt 20; $i++) { try { Move-Item -LiteralPath $env:RB_NEW -Destination $env:RB_EXE -Force -ErrorAction Stop; break } catch { Start-Sleep -Milliseconds 250 } }; \
            Start-Process -FilePath $env:RB_EXE";
        Command::new("powershell.exe")
            .args(["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", script])
            .env("RB_PID", std::process::id().to_string())
            .env("RB_NEW", new)
            .env("RB_EXE", exe)
            .creation_flags(NO_WINDOW)
            .spawn()
            .map(|_| ())
            .map_err(|e| e.to_string())
    }
}

#[cfg(not(windows))]
mod portable {
    use std::path::Path;
    pub async fn download(_: &str, _: &Path) -> Result<(), String> { Err("only on Windows".into()) }
    pub fn swap_and_restart(_: &Path, _: &Path) -> Result<(), String> { Err("only on Windows".into()) }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.show();
                let _ = w.set_focus();
            }
        }))
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_state_flags(StateFlags::SIZE | StateFlags::POSITION | StateFlags::MAXIMIZED)
                .build(),
        )
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![save_file, is_installed, update_portable])
        .run(tauri::generate_context!())
        .expect("error while running Reference Board");
}
