use std::fs;
use std::io::{Cursor, Read};
use std::path::{Path, PathBuf};

#[cfg(unix)]
use std::os::unix::fs::PermissionsExt;

use sha2::{Digest, Sha256};

#[cfg(all(not(debug_assertions), target_os = "linux"))]
static EMBEDDED_RUNTIME: &[u8] = include_bytes!("../resources/runtime-linux-x64.zip");

#[cfg(all(not(debug_assertions), target_os = "windows"))]
static EMBEDDED_RUNTIME: &[u8] = include_bytes!("../resources/runtime-win32-x64.zip");

#[cfg(all(not(debug_assertions), any(target_os = "linux", target_os = "windows")))]
static EMBEDDED_RUNTIME_HASH: std::sync::OnceLock<String> = std::sync::OnceLock::new();

#[cfg(all(not(debug_assertions), any(target_os = "linux", target_os = "windows")))]
fn embedded_runtime_hash() -> &'static str {
    EMBEDDED_RUNTIME_HASH.get_or_init(|| {
        let mut hasher = Sha256::new();
        hasher.update(EMBEDDED_RUNTIME);
        let digest = hasher.finalize();
        digest.iter().map(|b| format!("{b:02x}")).collect()
    })
}

pub fn runtime_dir(data: &Path) -> PathBuf {
    data.join("runtime").join("current")
}

pub fn ensure_runtime(data: &Path) -> Result<(), String> {
    #[cfg(all(not(debug_assertions), any(target_os = "linux", target_os = "windows")))]
    {
        return extract_embedded(data);
    }
    #[cfg(not(all(not(debug_assertions), any(target_os = "linux", target_os = "windows"))))]
    {
        let _ = data;
        Ok(())
    }
}

#[cfg(all(not(debug_assertions), any(target_os = "linux", target_os = "windows")))]
fn extract_embedded(data: &Path) -> Result<(), String> {
    let current = runtime_dir(data);
    let hash = embedded_runtime_hash().to_string();
    let marker = current.join(".runtime-hash");
    if let Ok(existing) = fs::read_to_string(&marker) {
        if existing.trim() == hash && current.join(if cfg!(windows) { "python.exe" } else { "bin/python3" }).is_file() {
            return Ok(());
        }
    }
    let runtime_root = data.join("runtime");
    fs::create_dir_all(&runtime_root).map_err(|e| format!("Не вдалося створити {}: {e}", runtime_root.display()))?;
    let tmp = runtime_root.join(format!("extract-{}", std::process::id()));
    let _ = fs::remove_dir_all(&tmp);
    fs::create_dir_all(&tmp).map_err(|e| format!("Не вдалося створити {}: {e}", tmp.display()))?;

    let mut archive = zip::ZipArchive::new(Cursor::new(EMBEDDED_RUNTIME))
        .map_err(|e| format!("Не вдалося відкрити вбудований архів Python: {e}"))?;
    for i in 0..archive.len() {
        let mut entry = archive
            .by_index(i)
            .map_err(|e| format!("Помилка архіву runtime: {e}"))?;
        let Some(rel) = entry.enclosed_name().map(|p| p.to_path_buf()) else {
            continue;
        };
        let out_path = tmp.join(&rel);
        if entry.is_dir() {
            fs::create_dir_all(&out_path).ok();
            continue;
        }
        if let Some(parent) = out_path.parent() {
            fs::create_dir_all(parent).map_err(|e| format!("mkdir {}: {e}", parent.display()))?;
        }
        let mut buf = Vec::with_capacity(entry.size() as usize);
        entry
            .read_to_end(&mut buf)
            .map_err(|e| format!("Читання {}: {e}", rel.display()))?;
        fs::write(&out_path, &buf).map_err(|e| format!("Запис {}: {e}", out_path.display()))?;
        #[cfg(unix)]
        {
            let mode = entry.unix_mode().unwrap_or(0o644);
            let mut perms = mode & 0o777;
            if rel.starts_with("bin") {
                if let Some(name) = rel.file_name().and_then(|n| n.to_str()) {
                    if name.starts_with("python") {
                        perms |= 0o111;
                    }
                }
            }
            if perms == 0 {
                perms = 0o644;
            }
            let _ = fs::set_permissions(&out_path, fs::Permissions::from_mode(perms));
        }
    }
    let _ = fs::write(tmp.join(".runtime-hash"), &hash);

    // Замінюємо current на свіжорозпакований рантайм.
    if current.exists() {
        fs::remove_dir_all(&current)
            .map_err(|e| format!("Не вдалося видалити старий runtime {}: {e}", current.display()))?;
    }
    if fs::rename(&tmp, &current).is_err() {
        copy_dir_all(&tmp, &current)?;
        let _ = fs::remove_dir_all(&tmp);
    }
    println!("[logika-lab] runtime extracted to {}", current.display());
    Ok(())
}

#[cfg(all(not(debug_assertions), any(target_os = "linux", target_os = "windows")))]
fn copy_dir_all(src: &Path, dst: &Path) -> Result<(), String> {
    fs::create_dir_all(dst).map_err(|e| format!("mkdir {}: {e}", dst.display()))?;
    for entry in fs::read_dir(src).map_err(|e| format!("read_dir {}: {e}", src.display()))? {
        let entry = entry.map_err(|e| e.to_string())?;
        let ty = entry.file_type().map_err(|e| e.to_string())?;
        let to = dst.join(entry.file_name());
        if ty.is_dir() {
            copy_dir_all(&entry.path(), &to)?;
        } else {
            fs::copy(entry.path(), &to).map_err(|e| format!("copy {}: {e}", to.display()))?;
            #[cfg(unix)]
            if let Ok(meta) = fs::metadata(entry.path()) {
                let _ = fs::set_permissions(&to, meta.permissions());
            }
        }
    }
    Ok(())
}
