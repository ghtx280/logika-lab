# Logika Lab

Навчальний ігровий клієнт платформи Logika: SvelteKit-сайт (Vercel + Turso) + Tauri v2-застосунок
для нативного запуску Python (портable CPython 3.12 з Tkinter і pygame всередині).

## Продакшн

- Сайт: https://logika-lab-d3249d.vercel.app
- Релізи (один файл): https://github.com/ghtx280/logika-lab/releases
- Linux-завантаження: https://github.com/ghtx280/logika-lab/releases/latest/download/LogikaLab-linux-x64

## Архітектура

- **Сайт** (`src/`): вхід через Logika, курси → модулі → уроки → завдання, збереження відповідей/чернеток,
  прогрес. Деплоїться на Vercel; дані — Turso (libSQL). Локально без Turso працює SQLite.
- **Застосунок** (`src-tauri/`): Tauri v2, максимізоване вікно відкриває сайт (у релізі — https://logika-lab-d3249d.vercel.app,
  у dev — `LOGIKA_LAB_URL`). Через Tauri IPC інжектить у сторінку `window.__LOGIKA_NATIVE__`.
- **Python-раннер** (Rust): команди `python_start`, `python_poll`, `python_stdin`, `python_stop`.
  Запускає `python` із портативного рантайму в `~/LogikaLab/runtime/current` (Windows:
  `%USERPROFILE%\LogikaLab\runtime\current`), `cwd` — робоча папка завдання
  `workspace/course-<id>/task-<id>` або `workspace/task-<id>`. Справжні вікна pygame/Tkinter,
  `input()` через stdin, Stop вбиває дерево процесів (`taskkill /T /F` на Windows, група процесів на Linux).
- **Один файл**: стиснений Python-рантайм вшитий у Tauri-бінарник і розпаковується при першому запуску
  в `~/LogikaLab/runtime/current` (Linux: portable ELF, Windows: portable .exe). WebView2 на Windows
  за потреби довантажується з інтернету (не вшивається).
- **Ассети/картинки**: `static/python-assets/` (Arkanoid, Chrome Dinosaur). Застосунок при старті/запуску
  синхронізує manifest із сайту в `~/LogikaLab/assets` і копіює файли в робочу папку завдання — Python бачить
  `Ball.png`, `Block*.png` тощо так само, як на платформі.
- **Скрипти оновлення з сайту**: `static/client-updates/{linux,windows}.json` — manifest скриптів
  (`id`, `interpreter`, `url`, `sha256`). Застосунок при старті перевіряє manifest, завантажує нові
  скрипти, перевіряє sha256 і виконує (`bash` на Linux, PowerShell на Windows), лог у
  `~/LogikaLab/logs/updates.log`, застосовані id — `~/LogikaLab/updates/applied.json`. Також доступні
  Tauri-команди `check_updates` і `run_script(kind, script)` через міст `window.__LOGIKA_NATIVE__`.
- **Папка даних**: `~/LogikaLab` (Linux) / `C:\Users\<користувач>\LogikaLab` (Windows):
  `runtime/`, `workspace/`, `assets/`, `updates/`, `logs/`. Видалення застосунку + цієї папки повністю
  прибирає все.

## Розробка (Fedora / Linux)

```bash
npm install
npm run dev -- --host 127.0.0.1 --port 5180 --strictPort   # сайт
# інший термінал:
LOGIKA_PYTHON=/home/anton/work/logika/logika-offline/resources/python/linux-x64/bin/python3 \
  LOGIKA_LAB_URL=http://127.0.0.1:5180 npm run tauri -- dev --no-watch
```

Корисні команди:

```bash
npm run check
npm run build
npm run audit:backend     # 401-захист, логін, 40 уроків/561 завдання, медіа, roundtrip, ассети
npm run backup            # ../backups/logika-lab-<timestamp>/
node scripts/build-runtime.mjs --target=linux-x64   # зібрати runtime zip для вшивання
bash scripts/release.sh   # таймстемп-версія, check, build, release-бінарник у dist/releases/
```

Деплой сайту: GitHub-репозиторій `logika-lab` → імпорт у Vercel. Env Vercel: `TURSO_DATABASE_URL`,
`TURSO_AUTH_TOKEN`, `LOGIKA_SERVICE_*`. Локально без Turso використовується `data/logika-lab.sqlite`.

## Збірка Windows (завтра, на Windows-машині)

```powershell
npm install
node scripts/fetch-python.mjs --target=win32-x64
node scripts/build-runtime.mjs --target=win32-x64
$env:LOGIKA_LAB_URL="https://<vercel-домен>"
cargo build --release --manifest-path src-tauri/Cargo.toml
```

На Windows: `powershell -ExecutionPolicy Bypass -File scripts/release-win.ps1` — збирає `dist\releases\LogikaLab-<timestamp>-win-x64.exe` (один portable .exe з вшитим Python).
Для збірки потрібні Rust MSVC та WebView2 (є на Windows 10/11).

## Обмеження MVP

- Windows 7 і macOS поки не підтримуються; орієнтир — Windows 10/11 x64 та Linux x64.
- Синхронізація картинок із платформи (завантаження нових матеріалів/файлів із Logika) — наступний крок;
  зараз працює синхронізація `static/python-assets` із сайту.
- Запис у платформу Logika (M5) вимкнений; прогрес і відповіді зберігаються в Turso/локальній БД.
- Ігровий шар (кімната, комп'ютери, рослинка, ачівки) ще не реалізовано.

## Документація

- `CONCEPT.md`, `PLAN.md`, `TODO.md`, `API.md`
- `.agents/skills/unslop/SKILL.md` — дизайн-система/правила (unslop, пресет Linear Precision)
