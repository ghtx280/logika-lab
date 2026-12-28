#![cfg(target_os = "windows")]


use std::fs;
use std::io::Read;
use std::path::PathBuf;
use std::process::Command;
use std::time::Duration;

const WEBVIEW2_BOOTSTRAPPER_URL: &str = "https://go.microsoft.com/fwlink/p/?LinkId=2124703";
const WEBVIEW2_GUID: &str = "{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";

fn log_line(message: &str) {
    println!("[logika-lab] {message}");
    let data = crate::runner::data_dir();
    let dir = data.join("logs");
    let _ = fs::create_dir_all(&dir);
    if let Ok(mut file) = fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(dir.join("webview2.log"))
    {
        use std::io::Write;
        let _ = writeln!(file, "{message}");
    }
}

fn show_message(message: &str) {
    let safe = message.replace('\'', "''");
    let script = format!(
        "Add-Type -AssemblyName PresentationFramework; [System.Windows.MessageBox]::Show('{}','Logika Lab') | Out-Null",
        safe
    );
    let _ = Command::new("powershell")
        .args(["-NoProfile", "-WindowStyle", "Hidden", "-Command", &script])
        .status();
}

fn is_webview2_installed() -> bool {
    let keys = [
        format!("HKLM\\SOFTWARE\\WOW6432Node\\Microsoft\\EdgeUpdate\\Clients\\{WEBVIEW2_GUID}"),
        format!("HKLM\\SOFTWARE\\Microsoft\\EdgeUpdate\\Clients\\{WEBVIEW2_GUID}"),
        format!("HKCU\\Software\\Microsoft\\EdgeUpdate\\Clients\\{WEBVIEW2_GUID}"),
    ];
    for key in keys {
        let output = Command::new("reg").args(["query", &key, "/v", "pv"]).output();
        let Ok(output) = output else { continue };
        if !output.status.success() {
            continue;
        }
        let text = String::from_utf8_lossy(&output.stdout);
        for line in text.lines() {
            if !line.to_lowercase().contains("pv") {
                continue;
            }
            if let Some(value) = line.split_whitespace().last() {
                if !value.is_empty()
                    && value != "0.0.0.0"
                    && value.chars().any(|c| c.is_ascii_digit())
                {
                    return true;
                }
            }
        }
    }
    false
}

pub fn ensure_webview2() -> bool {
    if is_webview2_installed() {
        return true;
    }
    log_line("WebView2 Runtime не знайдено — завантажуємо офіційний bootstrapper");
    show_message("Logika Lab: встановлюємо компонент WebView2 (потрібен один раз для роботи інтерфейсу). Зачекайте, будь ласка…");
    let response = ureq::get(WEBVIEW2_BOOTSTRAPPER_URL)
        .timeout(Duration::from_secs(90))
        .call();
    let mut response = match response {
        Ok(r) => r,
        Err(error) => {
            let msg = format!("Не вдалося завантажити WebView2 bootstrapper: {error}");
            log_line(&msg);
            show_message("Logika Lab: не вдалося завантажити WebView2. Перевірте інтернет-з'єднання і запустіть застосунок ще раз.");
            return false;
        }
    };
    let mut bytes = Vec::new();
    if let Err(error) = response
        .into_reader()
        .take(30_000_000)
        .read_to_end(&mut bytes)
    {
        log_line(&format!("Помилка читання bootstrapper: {error}"));
        show_message("Logika Lab: помилка завантаження WebView2. Спробуйте ще раз.");
        return false;
    }
    if bytes.is_empty() {
        log_line("Порожній WebView2 bootstrapper");
        show_message("Logika Lab: не вдалося завантажити WebView2. Спробуйте ще раз.");
        return false;
    }
    let setup_path: PathBuf = std::env::temp_dir().join("LogikaLabWebView2Setup.exe");
    if let Err(error) = fs::write(&setup_path, &bytes) {
        log_line(&format!("Не вдалося записати WebView2 bootstrapper: {error}"));
        show_message("Logika Lab: не вдалося підготувати інсталятор WebView2.");
        return false;
    }
    log_line("Запускаємо WebView2 bootstrapper /silent /install");
    let status_result = Command::new(&setup_path).args(["/silent", "/install"]).status();
    let _ = fs::remove_file(&setup_path);
    let ok_status = matches!(&status_result, Ok(s) if s.success());
    let ok = ok_status && is_webview2_installed();
    if ok {
        log_line("WebView2 успішно встановлено");
        true
    } else {
        log_line(&format!("WebView2 не встановлено, status={status_result:?}"));
        show_message("Logika Lab: не вдалося автоматично встановити WebView2. Встановіть Microsoft Edge WebView2 Runtime вручну і запустіть застосунок ще раз.");
        false
    }
}
