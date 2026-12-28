#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod runner;
mod runtime;
#[cfg(target_os = "windows")]
mod webview2;
mod updates;

use tauri::{WebviewUrl, WebviewWindowBuilder};
use std::process::{Command, Stdio};

fn app_url() -> String {
    if let Ok(env_url) = std::env::var("LOGIKA_LAB_URL") {
        if !env_url.trim().is_empty() {
            return env_url;
        }
    }
    option_env!("LOGIKA_LAB_URL")
        .map(|s| s.to_string())
        .unwrap_or_else(|| "http://127.0.0.1:5180".to_string())
}

const BRIDGE_SCRIPT: &str = r#"
(function () {
  function invoke(cmd, args) {
    var internals = window.__TAURI_INTERNALS__;
    if (internals && typeof internals.invoke === 'function') {
      return internals.invoke(cmd, args || {});
    }
    if (window.__TAURI__ && window.__TAURI__.core && typeof window.__TAURI__.core.invoke === 'function') {
      return window.__TAURI__.core.invoke(cmd, args || {});
    }
    return Promise.reject(new Error('Tauri IPC недоступний'));
  }
  window.__LOGIKA_NATIVE__ = {
    version: '1',
    platform: navigator.userAgent.indexOf('Windows') >= 0 ? 'windows' : 'linux',
    info: function () { return invoke('app_info'); },
    start: function (payload) { return invoke('python_start', payload || {}); },
    poll: function () { return invoke('python_poll'); },
    stdin: function (line) { return invoke('python_stdin', { line: String(line) }); },
    stop: function () { return invoke('python_stop'); },
    checkUpdates: function () { return invoke('check_updates'); },
    runScript: function (kind, script) { return invoke('run_script', { kind: String(kind), script: String(script) }); },
    openExternal: function (url) { return invoke('open_external', { url: String(url) }); }
  };
})();
"#;

fn open_external_url(raw: &str) -> Result<(), String> {
    println!("[logika-lab] open_external_url {raw}");
    let parsed: tauri::Url = raw.parse().map_err(|e| format!("Некоректне посилання '{raw}': {e}"))?;
    let scheme = parsed.scheme();
    if scheme != "http" && scheme != "https" {
        return Err(format!("Дозволені лише http/https посилання (отримано {scheme})"));
    }
    #[cfg(target_os = "linux")]
    {
        Command::new("xdg-open")
            .arg(parsed.as_str())
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|e| format!("Не вдалося відкрити браузер: {e}"))?;
    }
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        Command::new("rundll32")
            .args(["url.dll,FileProtocolHandler", parsed.as_str()])
            .creation_flags(CREATE_NO_WINDOW)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|e| format!("Не вдалося відкрити браузер: {e}"))?;
    }
    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(parsed.as_str())
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|e| format!("Не вдалося відкрити браузер: {e}"))?;
    }
    Ok(())
}

#[tauri::command]
fn open_external(url: String) -> Result<(), String> {
    open_external_url(&url)
}

#[tauri::command]
fn app_info() -> serde_json::Value {
    println!("[logika-lab] app_info invoked");
    runner::app_info_json(&app_url())
}

#[tauri::command]
fn check_updates() -> serde_json::Value {
    let data = runner::data_dir();
    let results = updates::run_pending_updates(&app_url(), &data);
    serde_json::to_value(results).unwrap_or_else(|_| serde_json::json!([]))
}

#[tauri::command]
fn run_script(kind: String, script: String) -> Result<serde_json::Value, String> {
    let data = runner::data_dir();
    updates::run_manual_script(&kind, &script, &data)
}

fn main() {
    let initial_url = app_url();
    runner::set_app_url(initial_url.clone());
    #[cfg(target_os = "windows")]
    {
        if !webview2::ensure_webview2() {
            std::process::exit(1);
        }
    }
    tauri::Builder::default()
        .manage(runner::RunnerState::new())
        .invoke_handler(tauri::generate_handler![
            app_info,
            runner::python_start,
            runner::python_poll,
            runner::python_stdin,
            runner::python_stop,
            check_updates,
            run_script,
            open_external
        ])
        .setup(|app| {
            let url = app_url();
            let parsed: tauri::Url = url
                .parse()
                .map_err(|e| format!("Некоректний LOGIKA_LAB_URL '{url}': {e}"))?;
            let app_scheme = parsed.scheme().to_string();
            let app_host = parsed.host_str().unwrap_or("").to_string();
            let app_port = parsed.port_or_known_default();
            let _window = WebviewWindowBuilder::new(app, "main", WebviewUrl::External(parsed))
                .title("Logika Lab")
                .inner_size(1280.0, 800.0)
                .min_inner_size(800.0, 520.0)
                .maximized(true)
                .initialization_script(BRIDGE_SCRIPT)
                .on_navigation(move |url| {
                    let scheme = url.scheme();
                    if scheme != "http" && scheme != "https" {
                        return true;
                    }
                    let same_origin = scheme == app_scheme
                        && url.host_str().unwrap_or("") == app_host
                        && url.port_or_known_default() == app_port;
                    if same_origin {
                        true
                    } else {
                        let _ = open_external_url(url.as_str());
                        false
                    }
                })
                .on_new_window(|url, _features| {
                    if url.scheme() == "http" || url.scheme() == "https" {
                        let _ = open_external_url(url.as_str());
                    }
                    tauri::webview::NewWindowResponse::Deny
                })
                .build()?;
            let url_for_updates = app_url();
            std::thread::spawn(move || {
                let data = runner::data_dir();
                let _ = std::fs::create_dir_all(&data);
                let _ = runner::sync_assets_from_site(&url_for_updates, &data);
                let _ = updates::run_pending_updates(&url_for_updates, &data);
            });
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Logika Lab");
}
