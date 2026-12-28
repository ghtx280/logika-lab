fn main() {
    let attributes = tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "app_info",
            "python_start",
            "python_poll",
            "python_stdin",
            "python_stop",
            "check_updates",
            "run_script",
            "open_external",
        ]),
    );
    tauri_build::try_build(attributes).expect("failed to run tauri-build");
}
