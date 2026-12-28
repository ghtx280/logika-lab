# TODO — Game Client

## Зроблено
- [x] Каркас SvelteKit + Vercel, дизайн-токени, базові стилі.
- [x] Концепт, план, API-нотатки.
- [x] Розвідка API: студентський вхід (RSA v2), `/students/me`, `/groups/students/me`.
- [x] Контент через сервісний токен: `/courses/{id}`, `/lessons/{id}`, `/tasks/{id}`, `/media/{id}`.
- [x] Читання прогресу через `/course-results/` (read-only), кеш на сервері.
- [x] Екран входу з анімаціями + реальна авторизація Logika.
- [x] Головна: курси/групи, модулі, уроки, вітання на ім'я.
- [x] Урок: сайдбар завдань, статуси, плеєр завдань.
- [x] Типи завдань: CHOICE, GAP_TEXT, PYTHON, DND, MATCH, SEQUENCE, ESSAY, ACHIEVEMENT.
- [x] Редактор коду + запуск Python (локальний `python3`, таймаут 5 с).
- [x] Локальні позначки виконаних завдань + merge з прогресом платформи.
- [x] **Бекенд-аудит**: httpOnly-сесії в SQLite, захист усіх маршрутів, захист раннера через bwrap.
- [x] **Збереження стану**: відповіді/чернетки/статуси в `task_state`, game-state у `student_state`.
- [x] **Відновлення на клієнті**: Choice/Gap/Python/Match/Sequence/Essay відновлюють стан; чернетки зберігаються.
- [x] **Прогрес**: новий `/api/student/progress` (сесія + локальна БД + платформа).
- [x] **Inline-медіа**: base64-картинки винесені з JSON уроку (було 19 МБ/урок → ~55 КБ макс).
- [x] **Автоаудит курсу**: 40 уроків / 561 завдання / 0 issues; звіт і бекап контенту API.
- [x] Бекапи: `npm run backup` (код + SQLite через `VACUUM INTO`).

## Наступні кроки
- [x] pygame-ce у пісочниці раннера (headless SDL, `npm run setup:python`).
- [ ] Перевірити реальний студентський акаунт (не тільки dual-role викладача) на всіх типах завдань.
- [ ] Підключити зовнішню БД (Turso/Supabase) для синхронізації між пристроями на Vercel.
- [ ] Замінити локальний `python3`-раннер на рішення для Vercel (ізольований контейнер/Pyodide).
- [ ] Ігровий шар: кімната, комп'ютери за модулями, унікальні секрети, рослинка, ачівки.
- [ ] turtle-завдання: потрібні `tkinter` + віртуальний дисплей (Xvfb) або інший раннер.
- [ ] Завантаження картинок для pygame-проєктів (Arkanoid тощо) у пісочницю.
- [ ] Інші курси та їхні теми; 2.5D-кімната.
- [ ] Етап M5: запис у платформу Logika — лише після повного тестування й підтвердження.

## Правила
- [ ] Жодних записів у платформу Logika до M5.
- [ ] Паролі не логувати й не зберігати.
- [ ] Перед великими змінами робити бекап (`npm run backup`).

## Деплой і реліз (2026-12-28)
- [x] Turso БД `logika-lab` створена, env у Vercel (Turso + Logika service).
- [x] Vercel-проєкт `logika-lab-d3249d`, підключений до GitHub, автодеплой з main.
- [x] Продакшн-аудит: 40/40 уроків, 561/561 завдань, 0 issues, login/logout, inline media, Turso roundtrip.
- [x] Linux-реліз `LogikaLab-2612281845-linux-x64` (80.5 МБ) + sha256; GitHub Release `v0.0.2612281845`.
- [x] Кнопка завантаження Linux-застосунку на сторінці входу.
- [ ] Windows-збірка (`scripts/release-win.ps1`) — завтра на Windows-машині.
- [ ] Повна синхронізація картинок/матеріалів із платформи (завантаження нових файлів уроків).

## Оновлення 2026-12-28 (кроскомпіляція Windows з Linux)
- [x] Windows `.exe` кроскомпільовано на Fedora: `cargo-xwin` + LLVM (`clang-cl`/`lld-link`/`llvm-rc`) + `x86_64-pc-windows-msvc`, вшитий `runtime-win32-x64.zip`. Додано `scripts/setup-cross-win-linux.sh`, `scripts/release.sh [all|linux-x64|win-x64]`, іконку `src-tauri/icons/icon.ico`.
- [x] Windows Python-рантайм перевірено під Wine: `import tkinter, pygame` — OK.
- [x] Кнопка завантаження для Windows на сторінці входу.
- [ ] Перевірка Windows `.exe` на справжній Windows 10/11 (вхід, pygame/turtle, WebView2).

## Виправлення запуску Python (2026-12-28)
- [x] Дозволи Tauri v2 ACL для команд моста (`app_info`, `python_start/poll/stdin/stop`, `check_updates`, `run_script`) через `build.rs` `AppManifest` + `capabilities/default.json`; виправлено помилку «Command python_start not allowed by ACL».
- [x] `PythonTask.svelte` показує реальний текст помилки моста замість загального «Помилка запуску».
- [x] Перевірено на Linux-релізі: Python-рантайм розпаковується, pygame-вікно відкривається, Stop зупиняє процес.

## M2 завершено (2026-12-28)
- [x] Швидкий запуск Python: hardlink-ассети у workspace, без синхронного мережевого синку статичних ассетів, кеш хешу рантайму; `python_start` ~55 мс.
- [x] Зовнішні посилання з описів/підзадач відкриваються в системному браузері (Tauri `open_external`, `xdg-open`/`rundll32`, ACL-дозвіл).
- [x] CHOICE: множинний вибір за `choiceType` (MANUAL/SINGLE) і кількістю правильних, відповіді-картинки; медіа в підзадачах.
- [x] Редактор Python: підсвітка, номери рядків, автовідступ, Tab/Shift+Tab, Ctrl+/.
- [x] Перевірено локально: GAP (5 пропусків), CHOICE multi (4 відповіді), Python автоперевірка («Hello, world!»), відновлення коду, зовнішнє посилання через fake xdg-open.
