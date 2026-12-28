use std::fs;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::process::{ChildStdin, Command, Stdio};
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::{Duration, Instant};

use serde::Serialize;
use tauri::State;
use crate::runtime;
use crate::updates as app_updates;

pub struct RunnerState {
    active: Mutex<Option<ActiveRun>>,
    next_id: AtomicU64,
}

impl RunnerState {
    pub fn new() -> Self {
        Self {
            active: Mutex::new(None),
            next_id: AtomicU64::new(1),
        }
    }
}

struct RunShared {
    stdout: String,
    stderr: String,
    done: bool,
    exit_code: Option<i32>,
    killed: bool,
    error: Option<String>,
}

struct ActiveRun {
    id: u64,
    shared: Arc<Mutex<RunShared>>,
    stdin: Arc<Mutex<Option<ChildStdin>>>,
    pid: u32,
}

#[derive(Serialize)]
pub struct PollResult {
    run_id: u64,
    stdout: String,
    stderr: String,
    done: bool,
    exit_code: Option<i32>,
    killed: bool,
    error: Option<String>,
}

#[derive(Serialize)]
pub struct StartResult {
    run_id: u64,
    workspace: String,
    python: String,
}

pub fn home_dir() -> PathBuf {
    std::env::var_os("HOME")
        .or_else(|| std::env::var_os("USERPROFILE"))
        .map(PathBuf::from)
        .unwrap_or_else(|| PathBuf::from("."))
}

pub fn data_dir() -> PathBuf {
    if let Ok(custom) = std::env::var("LOGIKA_LAB_DATA_DIR") {
        if !custom.trim().is_empty() {
            return PathBuf::from(custom);
        }
    }
    home_dir().join("LogikaLab")
}

pub fn find_python(data: &Path) -> Option<PathBuf> {
    if let Ok(custom) = std::env::var("LOGIKA_PYTHON") {
        let path = PathBuf::from(custom);
        if path.is_file() {
            return Some(path);
        }
    }
    let candidates = [
        data.join("runtime/current/bin/python3"),
        data.join("runtime/current/bin/python"),
        data.join("runtime/current/python.exe"),
        data.join("runtime/linux-x64/bin/python3"),
        data.join("runtime/win32-x64/python.exe"),
        data.join("runtime/win-x64/python.exe"),
    ];
    candidates.into_iter().find(|p| p.is_file())
}

fn copy_file_if_changed(src: &Path, dst: &Path) -> Result<(), String> {
    if !src.is_file() {
        return Ok(());
    }
    if let Some(parent) = dst.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("Не вдалося створити {}: {e}", parent.display()))?;
    }
    let need_copy = match (fs::metadata(src), fs::metadata(dst)) {
        (Ok(sm), Ok(dm)) => sm.len() != dm.len() || sm.modified().ok() != dm.modified().ok(),
        _ => true,
    };
    if need_copy {
        fs::copy(src, dst).map_err(|e| format!("Не вдалося скопіювати {}: {e}", src.display()))?;
    }
    Ok(())
}

fn copy_dir_files(src: &Path, dst: &Path) -> Result<(), String> {
    if !src.is_dir() {
        return Ok(());
    }
    fs::create_dir_all(dst).map_err(|e| format!("Не вдалося створити {}: {e}", dst.display()))?;
    let entries = fs::read_dir(src).map_err(|e| format!("Не вдалося прочитати {}: {e}", src.display()))?;
    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_file() {
            if let Some(name) = path.file_name() {
                copy_file_if_changed(&path, &dst.join(name))?;
            }
        }
    }
    Ok(())
}

fn local_asset_sources() -> Vec<PathBuf> {
    let mut sources = Vec::new();
    if let Ok(custom) = std::env::var("LOGIKA_ASSETS_DIR") {
        if !custom.trim().is_empty() {
            sources.push(PathBuf::from(custom));
        }
    }
    let manifest_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    sources.push(manifest_dir.join("../static/python-assets"));
    sources.push(manifest_dir.join("assets"));
    sources
}


fn mark_synced(data: &Path) {
    let _ = fs::write(data.join("assets").join(".synced"), format!("{}", std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0)));
}

fn synced_recently(data: &Path) -> bool {
    let marker = data.join("assets").join(".synced");
    let Ok(raw) = fs::read_to_string(marker) else { return false; };
    let Ok(ts) = raw.trim().parse::<u64>() else { return false; };
    let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0);
    now.saturating_sub(ts) < 300
}

pub fn sync_assets_from_site(app_url: &str, data: &Path) -> Result<(), String> {
    if synced_recently(data) {
        return Ok(());
    }
    let base = app_updates::base_url(app_url);
    let manifest_url = format!("{base}/python-assets/manifest.json");
    let response = match ureq::get(&manifest_url).timeout(Duration::from_secs(5)).call() {
        Ok(r) => r,
        Err(e) => return Err(format!("manifest недоступний: {e}")),
    };
    let mut text = String::new();
    response
        .into_reader()
        .read_to_string(&mut text)
        .map_err(|e| format!("читання manifest: {e}"))?;
    let names: Vec<String> = serde_json::from_str(&text).map_err(|e| format!("JSON manifest: {e}"))?;
    let dest = data.join("assets");
    fs::create_dir_all(&dest).map_err(|e| format!(" assets dir: {e}"))?;
    for name in names {
        let valid = !name.is_empty()
            && name.len() <= 128
            && name.chars().all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '_' || c == '-');
        if !valid {
            continue;
        }
        let url = format!("{base}/python-assets/{}", name);
        match ureq::get(&url).timeout(Duration::from_secs(8)).call() {
            Ok(resp) => {
                let mut bytes = Vec::new();
                if resp.into_reader().read_to_end(&mut bytes).is_ok() && !bytes.is_empty() {
                    let tmp = dest.join(format!("{name}.tmp"));
                    if fs::write(&tmp, &bytes).is_ok() {
                        let _ = fs::rename(&tmp, dest.join(&name));
                    }
                }
            }
            Err(_) => { /* пропускаємо окремий файл */ }
        }
    }
    mark_synced(data);
    Ok(())
}

pub fn sync_assets(data: &Path) -> Result<(), String> {
    let dest = data.join("assets");
    for src in local_asset_sources() {
        if src.is_dir() {
            copy_dir_files(&src, &dest)?;
        }
    }
    Ok(())
}

pub fn prepare_workspace(data: &Path, task_id: Option<i64>, course_id: Option<i64>) -> Result<PathBuf, String> {
    let folder = match (course_id, task_id) {
        (Some(cid), Some(tid)) => format!("course-{cid}/task-{tid}"),
        (None, Some(tid)) => format!("task-{tid}"),
        _ => "scratch".to_string(),
    };
    let ws = data.join("workspace").join(folder);
    fs::create_dir_all(&ws).map_err(|e| format!("Не вдалося створити робочу папку {}: {e}", ws.display()))?;
    sync_assets(data)?;
    copy_dir_files(&data.join("assets"), &ws)?;
    Ok(ws)
}

fn kill_tree(pid: u32) {
    if pid == 0 {
        return;
    }
    #[cfg(unix)]
    {
        unsafe {
            let _ = libc::kill(-(pid as i32), libc::SIGKILL);
            let _ = libc::kill(pid as i32, libc::SIGKILL);
        }
    }
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        let _ = Command::new("taskkill")
            .args(["/PID", &pid.to_string(), "/T", "/F"])
            .creation_flags(CREATE_NO_WINDOW)
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .status();
    }
}

fn stop_run(run: &ActiveRun) {
    {
        if let Ok(mut shared) = run.shared.lock() {
            if shared.done {
                return;
            }
            shared.killed = true;
        }
    }
    kill_tree(run.pid);
}

#[tauri::command]
pub fn python_start(
    state: State<'_, RunnerState>,
    code: String,
    task_id: Option<i64>,
    course_id: Option<i64>,
    timeout_ms: Option<u64>,
) -> Result<StartResult, String> {
    println!("[logika-lab] python_start code_len={}", code.len());
    let data = data_dir();
    fs::create_dir_all(&data).map_err(|e| format!("Не вдалося створити {}: {e}", data.display()))?;
    runtime::ensure_runtime(&data)?;
    let python = find_python(&data).ok_or_else(|| {
        format!(
            "Python-рантайм не знайдено. Очікується {}/runtime/current/bin/python3",
            data.display()
        )
    })?;
    if let Ok(url) = std::env::var("LOGIKA_LAB_URL") {
        let _ = sync_assets_from_site(&url, &data);
    }
    let workspace = prepare_workspace(&data, task_id, course_id)?;
    let script_path = workspace.join("main.py");
    fs::write(&script_path, code.as_bytes())
        .map_err(|e| format!("Не вдалося записати main.py: {e}"))?;

    // Зупиняємо попередній запуск, якщо він ще живий.
    {
        let mut guard = state.active.lock().map_err(|_| "Помилка стану раннера")?;
        if let Some(prev) = guard.take() {
            stop_run(&prev);
        }
    }

    let mut cmd = Command::new(&python);
    cmd.arg("-u").arg("main.py");
    cmd.current_dir(&workspace);
    cmd.env("PYTHONUNBUFFERED", "1")
        .env("PYTHONIOENCODING", "utf-8")
        .env("PYTHONUTF8", "1")
        .env("PYTHONDONTWRITEBYTECODE", "1");
    cmd.stdin(Stdio::piped()).stdout(Stdio::piped()).stderr(Stdio::piped());
    #[cfg(unix)]
    {
        use std::os::unix::process::CommandExt;
        cmd.process_group(0);
    }
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        cmd.creation_flags(CREATE_NO_WINDOW);
    }
    let mut child = cmd
        .spawn()
        .map_err(|e| format!("Не вдалося запустити Python ({}): {e}", python.display()))?;
    let pid = child.id();
    let stdin = child.stdin.take().map(|s| Arc::new(Mutex::new(Some(s)))).unwrap_or_else(|| Arc::new(Mutex::new(None)));
    let shared = Arc::new(Mutex::new(RunShared {
        stdout: String::new(),
        stderr: String::new(),
        done: false,
        exit_code: None,
        killed: false,
        error: None,
    }));

    if let Some(mut out) = child.stdout.take() {
        let shared = shared.clone();
        thread::spawn(move || {
            let mut buf = [0u8; 4096];
            loop {
                match out.read(&mut buf) {
                    Ok(0) => break,
                    Ok(n) => {
                        let text = String::from_utf8_lossy(&buf[..n]).to_string();
                        if let Ok(mut s) = shared.lock() {
                            if s.stdout.len() < 2_000_000 {
                                s.stdout.push_str(&text);
                            }
                        }
                    }
                    Err(_) => break,
                }
            }
        });
    }
    if let Some(mut err) = child.stderr.take() {
        let shared = shared.clone();
        thread::spawn(move || {
            let mut buf = [0u8; 4096];
            loop {
                match err.read(&mut buf) {
                    Ok(0) => break,
                    Ok(n) => {
                        let text = String::from_utf8_lossy(&buf[..n]).to_string();
                        if let Ok(mut s) = shared.lock() {
                            if s.stderr.len() < 2_000_000 {
                                s.stderr.push_str(&text);
                            }
                        }
                    }
                    Err(_) => break,
                }
            }
        });
    }
    {
        let shared_wait = shared.clone();
        thread::spawn(move || {
            let status = child.wait();
            if let Ok(mut s) = shared_wait.lock() {
                s.done = true;
                match status {
                    Ok(st) => s.exit_code = st.code(),
                    Err(e) => {
                        s.error = Some(format!("Помилка очікування процесу: {e}"));
                    }
                }
            }
        });
    }
    if let Some(ms) = timeout_ms {
        if ms > 0 {
            let shared_timeout = shared.clone();
            thread::spawn(move || {
                let deadline = Instant::now() + Duration::from_millis(ms);
                loop {
                    {
                        if let Ok(s) = shared_timeout.lock() {
                            if s.done {
                                return;
                            }
                        }
                    }
                    if Instant::now() >= deadline {
                        let should_kill = {
                            if let Ok(mut s) = shared_timeout.lock() {
                                if !s.done {
                                    s.killed = true;
                                    true
                                } else {
                                    false
                                }
                            } else {
                                false
                            }
                        };
                        if should_kill {
                            kill_tree(pid);
                        }
                        return;
                    }
                    thread::sleep(Duration::from_millis(50));
                }
            });
        }
    }

    let run_id = state.next_id.fetch_add(1, Ordering::SeqCst);
    let active = ActiveRun {
        id: run_id,
        shared,
        stdin,
        pid,
    };
    {
        let mut guard = state.active.lock().map_err(|_| "Помилка стану раннера")?;
        *guard = Some(active);
    }
    Ok(StartResult {
        run_id,
        workspace: workspace.display().to_string(),
        python: python.display().to_string(),
    })
}

#[tauri::command]
pub fn python_poll(state: State<'_, RunnerState>) -> Result<PollResult, String> {
    let guard = state.active.lock().map_err(|_| "Помилка стану раннера")?;
    let run = guard.as_ref().ok_or_else(|| "Немає активного запуску".to_string())?;
    let mut s = run.shared.lock().map_err(|_| "Помилка стану запуску")?;
    let res = PollResult {
        run_id: run.id,
        stdout: std::mem::take(&mut s.stdout),
        stderr: std::mem::take(&mut s.stderr),
        done: s.done,
        exit_code: s.exit_code,
        killed: s.killed,
        error: s.error.clone(),
    };
    if res.done {
        println!("[logika-lab] poll done exit={:?} killed={} stdout_len={} stderr_len={}", res.exit_code, res.killed, res.stdout.len(), res.stderr.len());
    }
    Ok(res)
}

#[tauri::command]
pub fn python_stdin(state: State<'_, RunnerState>, line: String) -> Result<(), String> {
    let guard = state.active.lock().map_err(|_| "Помилка стану раннера")?;
    let run = guard.as_ref().ok_or_else(|| "Немає активного запуску".to_string())?;
    let mut stdin_guard = run.stdin.lock().map_err(|_| "Помилка stdin")?;
    if let Some(stdin) = stdin_guard.as_mut() {
        let payload = if line.ends_with('\n') { line } else { format!("{line}\n") };
        stdin.write_all(payload.as_bytes()).map_err(|e| format!("Не вдалося записати stdin: {e}"))?;
        stdin.flush().map_err(|e| format!("Не вдалося скинути stdin: {e}"))?;
        Ok(())
    } else {
        Err("stdin недоступний".to_string())
    }
}

#[tauri::command]
pub fn python_stop(state: State<'_, RunnerState>) -> Result<(), String> {
    let guard = state.active.lock().map_err(|_| "Помилка стану раннера")?;
    if let Some(run) = guard.as_ref() {
        stop_run(run);
    }
    Ok(())
}

pub fn app_info_json(app_url: &str) -> serde_json::Value {
    let data = data_dir();
    let python = find_python(&data).map(|p| p.display().to_string());
    serde_json::json!({
        "name": "Logika Lab",
        "platform": if cfg!(target_os = "windows") { "windows" } else { "linux" },
        "dataDir": data.display().to_string(),
        "workspaceDir": data.join("workspace").display().to_string(),
        "assetsDir": data.join("assets").display().to_string(),
        "python": python,
        "appUrl": app_url,
    })
}
