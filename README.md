# Logika Lab

Навчальний ігровий клієнт платформи Logika: SvelteKit-сайт (Vercel + Turso) + Tauri v2-застосунок
для нативного запуску Python (портable CPython 3.12 з Tkinter і pygame всередині).

## Продакшн

- Сайт: https://logika-lab-d3249d.vercel.app
- Релізи (один файл): https://github.com/ghtx280/logika-lab/releases
- Linux-завантаження: https://github.com/ghtx280/logika-lab/releases/latest/download/LogikaLab-linux-x64
- Windows-завантаження: https://github.com/ghtx280/logika-lab/releases/latest/download/LogikaLab-win-x64.exe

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
- **Ассети/картинки**: `static/python-assets/` (Arkanoid, Chrome Dinosaur) + повна синхронізація з платформи:
  `GET /api/client/assets/manifest` (373 ассети: zip/матеріали/папки Google Drive + медіа завдань) і
  `/api/client/assets/media/[id]`. Rust-клієнт паралельно завантажує їх у `~/LogikaLab/assets` (8 потоків у фоні)
  і копіює в робочу папку завдання — Python бачить `Ball.png`, `Block*.png`, `bird.png` тощо, як на платформі.
- **WebView2**: якщо на Windows відсутній — `src-tauri/src/webview2.rs` перевіряє реєстр, завантажує офіційний
  Evergreen Bootstrapper (`fwlink 2124703`), запускає `/silent /install`; лог у `~/LogikaLab/logs/webview2.log`.
  У `.exe` не вшивається.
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
bash scripts/release.sh              # Linux + Windows .exe (кроскомпіляція), таймстемп-версія
bash scripts/release.sh linux-x64    # тільки Linux
bash scripts/release.sh win-x64      # тільки Windows .exe
```

Деплой сайту: GitHub-репозиторій `logika-lab` → імпорт у Vercel. Env Vercel: `TURSO_DATABASE_URL`,
`TURSO_AUTH_TOKEN`, `LOGIKA_SERVICE_*`. Локально без Turso використовується `data/logika-lab.sqlite`.

## Збірка Windows `.exe`

### На Linux (Fedora) кроскомпіляцією — без Windows-машини

Один раз встановити користувацький тулчейн (без sudo, у `~/.local/share/logika-lab-cross`):

```bash
bash scripts/setup-cross-win-linux.sh
```

Далі `bash scripts/release.sh` або `bash scripts/release.sh win-x64`. Скрипт використовує
Rust target `x86_64-pc-windows-msvc`, `cargo-xwin` (Windows SDK/MSVC CRT), `clang-cl`, `lld-link`,
`llvm-rc`, вшиває `runtime-win32-x64.zip` (CPython 3.12 + Tkinter + pygame) і кладе
`dist/releases/LogikaLab-<timestamp>-win-x64.exe` + `.sha256`. Після збірки потрібен тест на справжній
Windows 10/11 (запуск `.exe`, вхід, pygame/turtle, WebView2-бутстрап).

### Нативно на Windows (PowerShell)

```powershell
npm install
powershell -ExecutionPolicy Bypass -File scripts/release-win.ps1
```

Збирає `dist\releases\LogikaLab-<timestamp>-win-x64.exe` (один portable .exe з вшитим Python).
Потрібні Rust MSVC; WebView2 на Windows 10/11 зазвичай уже є, інакше застосунок сам його поставить.

## Обмеження MVP

- Windows 7 і macOS поки не підтримуються; орієнтир — Windows 10/11 x64 та Linux x64.
- Повна синхронізація картинок/матеріалів із платформи працює через `/api/client/assets/*` (див. архітектуру).
- Запис у платформу Logika (M5) вимкнений; прогрес і відповіді зберігаються в Turso/локальній БД.
- Ігровий шар: 3D-будинок/квартира (4 кімнати) з міні-ОС (навчання, профіль, задачі дня, інвентар),
  рослинка-стрік, розстановка меблів і нагород, 4 пресети освітлення, інтерактивні предмети
  (лампи, глобус, дартс та ін. — у планах). Контент-паків (~500 предметів), нові кімнати/поверхи,
  офлайн-синхронізація (M4) — у планах.
- **Dev-режим:** NoClip, тестовий район з 784 асетами, тест-панель/інспектор/HUD та F2/F3
  доступні лише в розробці й не створюються в продакшені.

## Документація

- `PLAN.md`, `TODO.md`, `API.md`, `AGENTS.md`
- `references/visual-style-light.md` — світлий «клей» UI-стиль; `references/lighting.md` — архітектура освітлення/контуру/тест-режиму та інструкція відновлення; `assets/README.md` — робота з 3D-моделями.
