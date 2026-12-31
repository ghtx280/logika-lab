# API Logika — нотатки для клієнта

Джерело базових знань: існуючі дослідження в `../offline-platform/` і `~/.config/opencode/logika-mcp.py`.
Усе нижче треба перевірити ще раз у M0 перед використанням.

Базовий URL: `https://api.logikaschool.com.ua`

## Авторизація

- Студентський вхід: `POST /auth/v2/login/employee?systemType=STUDENT_CABINET`.
  Тіло — hex(RSAES-PKCS1v15(JSON {`login`, `password`})), Content-Type `text/plain`.
  RSA-публічний ключ береться з клієнтського бандла student-кабінету (не секрет, але
  підлягає оновленню при змінах платформи).
- Оновлення токена: `POST /auth/login/student/refresh-token` (за `refreshToken`).
- Відповідь містить `accessToken`, `refreshToken`, дані користувача/ролі/studentId.
- Пароль ніде не зберігати й не логувати. Токени — тільки в сесії/захищеному сховищі.

## Доступність (за попередніми пробами зі студентським токеном)

| Метод | Шлях | Статус | Примітка |
|---|---|---|---|
| GET | `/students/me` | 200 | профіль учня |
| GET | `/groups/students/me` | 200 | група/курс |
| GET | `/tasks/{id}` | 200 | контент завдання |
| GET | `/groups/{gid}/student/{sid}/course/{cid}/result/student-cabinet` | 200 | статуси по задачах |
| POST | `/groups/student/result/content` | 200 | читання своєї роботи (POST-читання; використовувати обережно) |
| GET | `/lessons/{id}` | 403 | студентський токен не бачить урок |
| GET | `/course-results/` | 403 | студентський токен не бачить |

Висновок: контент уроку (список юнітів/задач) студентським токеном напряму не доступний.
Потрібно в M0 знайти легальний шлях: можливо, дані з student-cabinet або окремий сервісний
доступ через serverless-проксі. Ніяких обхідних/приватних методів без потреби.

## Типи завдань/відповідей (за дослідженнями offline-platform)

Зустрічалися: `CHOICE`, `PYTHON`, `GAP`, `MATCH`, `SEQUENCE`, `ESSAY`, `ACHIEVEMENT`.
Треба скласти повну мапу на реальному курсі й перевірити поля кожного типу. Для PYTHON —
`codeTemplate`, підзадачі, перевірка (`resultCheck=auto` + очікуваний результат), поля
відповіді/коду; для інших — свої структури відповідей.

## Прогрес

- Офіційний прогрес: `/course-results/...` (для вчителя) та `student-cabinet`
  (для студента: moduleResults → lessonResults → unitResults → taskResults).
- Статуси: `PASSED`, `FAILED`, `ON_REVIEW`, `IN_PROGRESS`, `BLOCKED` тощо.
- **Запис у платформу:** ендпоінти ще треба знайти й задокументувати. Поки що НЕ викликати.
  Реалізація — етап M5 після повного тестування.

## Правила

1. Поки що — тільки читання (GET) + auth-запити (логін/refresh).
2. Ніколи не логувати паролі, токени, персональні дані.
3. Не змінювати нічого на `logikaschool.com.ua` до етапу M5 та явного дозволу.
4. Оновлювати цей файл після кожної перевірки API (факти, а не здогадки).

## Перевірено 2026-12-28 (MVP)

- `POST /auth/v2/login/employee?systemType=STUDENT_CABINET` з RSA-шифрованим JSON працює;
  відповідь містить `accessToken`, `refreshToken`, `id`, `login`, `roles`.
- `GET /students/me` (студентський токен) -> 200: `id`, `login`, `fullName`, `firstName`, `lastName`.
- `GET /groups/students/me` -> 200: список груп із `groupId`, `groupName`, `groupCourse {key,value}`.
- Сервісний (учительський) токен: `GET /courses/{id}`, `/lessons/{id}`, `/tasks/{id}`, `/media/{id}` -> 200.
- `GET /course-results/?page=0&size=1000&studentId=...&courseId=...` -> 200; `size=1000` віддає
  весь курс за один запит (~6 с, ~745 КБ для 562 записів). Статуси: `PASSED`, `ON_REVIEW`,
  `FAILED`, `IN_PROGRESS`, `BLOCKED`.
- Студентський токен на `/lessons/{id}` і `/course-results/` -> 403; контент читаємо сервісним
  токеном на сервері.
- `GET /media/{id}` повертає `url` або `croppedMedia` (base64) — проксі `/api/logika/media/[id]` працює.
- **Записи в платформу не виконувалися.**
- **Логіки учня (перевірено 2026-12-29):** `GET /groups/{gid}/journal?includeInactive=true`
  (сервісний токен) → у `activeStudents` / `inactiveStudents` рядок за `studentId` має
  `totalBalance` (логіки). Для кількох груп збирати значення з кожної групи учня
  (сесія містить `groupId`).

  Джерело знайдено в `logika-mcp.py` (`t_get_group`); перевірено на групі 51322:
  `logiksError: null`, значення `totalBalance` приходять.

## Аудит бекенду та зміни 2026-12-28

- Авторизація: `POST /api/auth/login` тепер ставить httpOnly cookie `gc_session`; клієнту не повертаються токени Logika.
- Сесії: таблиця `sessions` в SQLite (SHA-256 хеш токена, TTL 30 днів).
- Стан завдань: `GET/PUT /api/student/tasks/[taskId]` — відповіді/чернетки/статуси;
  `GET/PUT /api/student/state` — стан гри.
- Прогрес: `GET /api/student/progress?courseId=` — сесія + БД + платформа (read-only).
- Захист: усі контент/медіа/progress/runner-маршрути повертають 401 без сесії.
- Inline-картинки з HTML/subtask тепер витягуються в `data/inline-media` і віддаються через
  `GET /api/logika/inline/[name]` (payload уроків зменшився з ~70 МБ сумарно до ~1 МБ).
- Python-раннер: `bubblewrap` (`--unshare-all`), чистий env, ізольований `/work`, таймаут 5 с.
- Повний аудит: 40/40 уроків, 561/561 завдань, 0 issues; усі перевірки пройдено.
- Бекапи: `../backups/game-client-<timestamp>/` та `../backups/api-course-1508-<timestamp>.json.gz`.

## Python-раннер: pygame (2026-12-28)

- `npm run setup:python` ставить `pygame-ce` у `data/python-deps` (не комітиться, в `.gitignore`).
- Раннер монтує цю теку read-only як `/pydeps` і додає в `sys.path`;
  запуск через `python3 -I -c` з `runpy`, щоб зберегти ізоляцію `-I` (без user site/PYTHONPATH хоста).
- SDL env: `SDL_VIDEODRIVER=dummy`, `SDL_AUDIODRIVER=dummy`, `PYGAME_HIDE_SUPPORT_PROMPT=1`,
  `XDG_RUNTIME_DIR=/tmp`. Мережа/ФС хоста недоступні, таймаут 5 с.
- Аудит перевіряє `import pygame` + `display.set_mode` + `font.render` у пісочниці.
- Обмеження: `turtle` не працює (немає `tkinter`/дисплея); файли-картинки з Google Drive
  (напр. `Ball.png` в Arkanoid) у пісочницю не завантажуються — лише код із `main.py`.

## Браузерний Python-раннер (2026-12-28)

- Серверний `POST /api/run/python` видалено (404); код виконується лише у браузері учня.
- `src/lib/client/pythonRuntime.ts`: Pyodide 0.29.0 з jsDelivr CDN, ліниве завантаження, `pygame-ce` за потреби, статичні ассети з `/python-assets/` пишуться у `/home/pyodide` віртуальної ФС.
- `python-prelude.py`: AST-трансформер перетворює функції/цикли з довгим виконанням на async і додає `await __gc_runtime__.tick()` у цикли (Pyodide top-level await), зберігає оригінальні номери рядків; `input()` через `window.prompt`; `print` стрімиться у консоль; traceback показує лише кадри `main.py`; `pg.quit()` зберігає останній кадр canvas.
- Pygame-ввід: `pygame.mouse.get_pos/get_pressed` і `pygame.key.get_pressed` перекриті JS-мостом (SDL у Pyodide не оновлює polling-стан); події `MOUSEBUTTONDOWN`/`KEYDOWN` ідуть через SDL-чергу після фокуса canvas.
- `turtle-shim.py` + `turtleEngine.ts`: сумісний модуль `turtle` (малювання, заливка, кілька черепах, `circle`, `dot`, `stamp`, `write`, `onclick`, `onkey`, `ontimer`, `done/mainloop/exitonclick` як no-op), колбеки через `pyodide.ffi.create_proxy`, події з canvas/window, кнопка «Зупинити» активна поки є таймери/обробники.
- `static/python-assets/`: 16 PNG з матеріалів курсів (Arkanoid + Chrome Dinosaur) + `manifest.json`.
- Обмеження: мультифайлові модулі (`art`), звук `pygame.mixer`, локальні файли; CDN потрібен при першому завантаженні.

## Logika Lab (Tauri, 2026-12-28)

- Серверний Python-раннер відсутній; сайт не виконує Python.
- Tauri-застосунок інжектить `window.__LOGIKA_NATIVE__` (info/start/poll/stdin/stop/checkUpdates/runScript) і вантажить сайт із Vercel.
- Python-раннер: `src-tauri/src/runner.rs`, портативний CPython 3.12 + Tkinter + pygame, робоча папка `~/LogikaLab/workspace`, ассети `~/LogikaLab/assets`.
- Оновлення: `static/client-updates/linux.json` / `windows.json` (id, interpreter, url, sha256), автозапуск при старті, лог `~/LogikaLab/logs/updates.log`.
- БД: Turso/libSQL у проді (`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`), SQLite локально; таблиці `sessions`, `task_state`, `student_state`, `inline_media`, `applied_updates`.
- Inline-медіа: base64 з HTML/підзадач зберігається в `inline_media` (stateless для Vercel), пам'ять + disk fallback локально.
