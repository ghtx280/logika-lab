use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use std::time::{Duration, Instant};

use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ScriptEntry {
    pub id: String,
    #[serde(default)]
    pub interpreter: Option<String>,
    pub url: String,
    pub sha256: String,
    #[serde(default)]
    pub description: Option<String>,
}

#[derive(Debug, Deserialize)]
struct Manifest {
    #[serde(default)]
    scripts: Vec<ScriptEntry>,
}

#[derive(Debug, Serialize)]
pub struct UpdateScriptResult {
    pub id: String,
    pub status: String,
    pub output: String,
}

fn http_get(url: &str) -> Result<Vec<u8>, String> {
    let response = ureq::get(url)
        .timeout(Duration::from_secs(10))
        .call()
        .map_err(|e| format!("HTTP {url}: {e}"))?;
    let mut bytes = Vec::new();
    response
        .into_reader()
        .read_to_end(&mut bytes)
        .map_err(|e| format!("Читання {url}: {e}"))?;
    Ok(bytes)
}

pub fn base_url(app_url: &str) -> String {
    match tauri::Url::parse(app_url) {
        Ok(url) => {
            let mut base = format!("{}://{}", url.scheme(), url.host_str().unwrap_or("127.0.0.1"));
            if let Some(port) = url.port() {
                base.push_str(&format!(":{port}"));
            }
            base
        }
        Err(_) => app_url.trim_end_matches('/').to_string(),
    }
}

fn platform() -> &'static str {
    if cfg!(target_os = "windows") {
        "windows"
    } else {
        "linux"
    }
}

fn sha256_hex(bytes: &[u8]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(bytes);
    let digest = hasher.finalize();
    digest.iter().map(|b| format!("{b:02x}")).collect()
}

fn applied_path(data: &Path) -> PathBuf {
    data.join("updates").join("applied.json")
}

fn load_applied(data: &Path) -> Vec<String> {
    fs::read_to_string(applied_path(data))
        .ok()
        .and_then(|raw| serde_json::from_str::<Vec<String>>(&raw).ok())
        .unwrap_or_default()
}

fn save_applied(data: &Path, applied: &[String]) {
    let path = applied_path(data);
    if let Some(parent) = path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    if let Ok(raw) = serde_json::to_string_pretty(applied) {
        let _ = fs::write(path, raw);
    }
}

fn log_line(data: &Path, line: &str) {
    let log_dir = data.join("logs");
    let _ = fs::create_dir_all(&log_dir);
    let log_path = log_dir.join("updates.log");
    if let Ok(mut file) = fs::OpenOptions::new().create(true).append(true).open(&log_path) {
        use std::io::Write;
        let _ = writeln!(file, "{line}");
    }
}

pub fn run_pending_updates(app_url: &str, data: &Path) -> Vec<UpdateScriptResult> {
    let mut results = Vec::new();
    let base = base_url(app_url);
    let manifest_url = format!("{base}/client-updates/{}.json", platform());
    let bytes = match http_get(&manifest_url) {
        Ok(b) => b,
        Err(e) => {
            log_line(data, &format!("[updates] manifest недоступний: {e}"));
            return results;
        }
    };
    let manifest: Manifest = match serde_json::from_slice(&bytes) {
        Ok(m) => m,
        Err(e) => {
            log_line(data, &format!("[updates] некоректний manifest: {e}"));
            return results;
        }
    };
    let mut applied = load_applied(data);
    for script in manifest.scripts {
        if applied.iter().any(|id| id == &script.id) {
            continue;
        }
        let safe_id: String = script
            .id
            .chars()
            .map(|c| if c.is_ascii_alphanumeric() || c == '-' || c == '_' { c } else { '_' })
            .collect();
        let script_url = if script.url.starts_with("http://") || script.url.starts_with("https://") {
            script.url.clone()
        } else {
            format!("{base}{}", script.url)
        };
        let body = match http_get(&script_url) {
            Ok(b) => b,
            Err(e) => {
                let msg = format!("[updates] {} не завантажено: {e}", script.id);
                log_line(data, &msg);
                results.push(UpdateScriptResult { id: script.id, status: "download_error".into(), output: msg });
                continue;
            }
        };
        let actual_hash = sha256_hex(&body);
        if actual_hash != script.sha256.to_lowercase() {
            let msg = format!(
                "[updates] {} hash не збігається: очікувалось {}, отримано {}",
                script.id, script.sha256, actual_hash
            );
            log_line(data, &msg);
            results.push(UpdateScriptResult { id: script.id, status: "hash_mismatch".into(), output: msg });
            continue;
        }
        let interpreter = script
            .interpreter
            .clone()
            .unwrap_or_else(|| if cfg!(windows) { "powershell".into() } else { "bash".into() });
        let ext = if interpreter == "bash" { "sh" } else { "ps1" };
        let script_path = data.join("updates").join(format!("{safe_id}.{ext}"));
        if let Some(parent) = script_path.parent() {
            let _ = fs::create_dir_all(parent);
        }
        if let Err(e) = fs::write(&script_path, &body) {
            let msg = format!("[updates] {} не записано: {e}", script.id);
            log_line(data, &msg);
            results.push(UpdateScriptResult { id: script.id, status: "write_error".into(), output: msg });
            continue;
        }
        let outcome = execute_script(&interpreter, &script_path, data, 180_000);
        log_line(data, &format!("[updates] {} ({interpreter}) -> {:?} {:?}", script.id, outcome.0, outcome.2));
        match outcome {
            (Some(true), output, _) => {
                applied.push(script.id.clone());
                save_applied(data, &applied);
                results.push(UpdateScriptResult { id: script.id, status: "applied".into(), output });
            }
            (_, output, err) => {
                results.push(UpdateScriptResult {
                    id: script.id,
                    status: "failed".into(),
                    output: format!("{output}\n{err}"),
                });
            }
        }
    }
    results
}

fn execute_script(
    interpreter: &str,
    script_path: &Path,
    data: &Path,
    timeout_ms: u64,
) -> (Option<bool>, String, String) {
    let mut cmd = if cfg!(windows) {
        match interpreter {
            "powershell" | "pwsh" => {
                let mut c = Command::new("powershell");
                c.args(["-NoProfile", "-ExecutionPolicy", "Bypass", "-File"]).arg(script_path);
                c
            }
            "cmd" => {
                let mut c = Command::new("cmd");
                c.args(["/C"]).arg(script_path);
                c
            }
            _ => {
                let mut c = Command::new("powershell");
                c.args(["-NoProfile", "-ExecutionPolicy", "Bypass", "-File"]).arg(script_path);
                c
            }
        }
    } else {
        match interpreter {
            "bash" | "sh" => {
                let mut c = Command::new("bash");
                c.arg(script_path);
                c
            }
            other => {
                let mut c = Command::new(other);
                c.arg(script_path);
                c
            }
        }
    };
    cmd.current_dir(data)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    let mut child = match cmd.spawn() {
        Ok(child) => child,
        Err(e) => return (None, String::new(), format!("Не вдалося запустити {interpreter}: {e}")),
    };
    let deadline = Instant::now() + Duration::from_millis(timeout_ms);
    loop {
        match child.try_wait() {
            Ok(Some(status)) => {
                let output = child.wait_with_output().ok();
                let stdout = output
                    .as_ref()
                    .map(|o| String::from_utf8_lossy(&o.stdout).to_string())
                    .unwrap_or_default();
                let stderr = output
                    .as_ref()
                    .map(|o| String::from_utf8_lossy(&o.stderr).to_string())
                    .unwrap_or_default();
                return (Some(status.success()), stdout, stderr);
            }
            Ok(None) => {
                if Instant::now() >= deadline {
                    let _ = child.kill();
                    return (Some(false), String::new(), "Перевищено час виконання скрипту".into());
                }
                std::thread::sleep(Duration::from_millis(50));
            }
            Err(e) => return (None, String::new(), format!("Помилка очікування: {e}")),
        }
    }
}

pub fn run_manual_script(kind: &str, script: &str, data: &Path) -> Result<serde_json::Value, String> {
    let kind = kind.to_string();
    if kind != "bash" && kind != "powershell" && kind != "cmd" {
        return Err(format!("Непідтримуваний тип скрипту: {kind}"));
    }
    if script.len() > 200_000 {
        return Err("Скрипт завеликий".into());
    }
    let ext = if kind == "bash" { "sh" } else { "ps1" };
    let dir = data.join("updates");
    fs::create_dir_all(&dir).map_err(|e| format!("Не вдалося створити {}: {e}", dir.display()))?;
    let name = format!("manual-{}.{ext}", std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_millis()).unwrap_or(0));
    let path = dir.join(name);
    fs::write(&path, script).map_err(|e| format!("Не вдалося записати скрипт: {e}"))?;
    let (ok, stdout, stderr) = execute_script(&kind, &path, data, 120_000);
    log_line(data, &format!("[manual] {kind} ok={ok:?} stderr={stderr}"));
    Ok(serde_json::json!({
        "ok": ok.unwrap_or(false),
        "stdout": stdout,
        "stderr": stderr,
    }))
}
