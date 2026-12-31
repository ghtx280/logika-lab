# Освітлення Logika Lab — як усе влаштовано і як відновити

Дата фіксації: 2026-12-30. Це робоча «карта» освітлення, контуру й тест-режиму.
Якщо щось поламається — спершу звір із цим файлом і розділом «Як відновити».

## 1. Коротка схема

У продакшн-сцені немає фотореалізму, SSAO, PMREM чи `scene.environment`. Є три шари:

1. **Одне спільне сонце** — `THREE.DirectionalLight` для всіх кімнат (не по лампах-вікнах!).
   Світить крізь отвори вікон; стіни, віконні рами, двері й меблі самі відкидають тіні.
   Вночі вимкнене.
2. **М'яке заповнення** — `THREE.HemisphereLight` (уночі майже вимкнене, щоб світили лампи).
3. **Локальні лампи** — прив'язані до моделей/груп:
   - кухонна стельова — сильний широкий `SpotLight`;
   - настільна/підлогова (вбудовані та поставлені) — `PointLight` на всі боки;
   - монітор комп'ютера — маленький `PointLight` без тіней.
4. **Контур** — окремі hull-меші всередині `outline.ts`, колір = затемнений базовий колір об'єкта.
5. **Статичне AO кімнат + контактні плями** — `aoEffects.ts` (не залежать від ламп/сонця).

## 2. Файли, які за це відповідають

- `src/lib/game/lightingParams.ts` — типи `LightingParams`, `LIGHTING_PRESETS` (Ранок/День/Вечір/Ніч), лампи, дефолти.
- `src/lib/game/Room3D.svelte` — створення `DirectionalLight`, `HemisphereLight`, застосування пресетів, перехід, тіні, локальні лампи, placed-лампи, оновлення тіней.
- `src/lib/game/apartmentRooms.ts` — оболонка кімнат (стіни з отворами, підлога/стеля, рами вікон), вбудовані настільна/підлогова лампи, кухонний світильник, AO/контактні плями, надвір'я.
- `src/lib/game/outline.ts` — кольоровий контур (інвертований hull + семплінг кольору матеріалу/текстури).
- `src/lib/game/TestToolsPanel.svelte` — dev-панель: світло/сонце/заповнення/лампи/інспектор.
- `src/lib/game/firstPersonControls.ts` — рух, Ctrl-присідання, NoClip.
- `src/routes/app/+page.svelte` — перемикач тест-режиму, стан панелі тесту, HUD-кнопки.

## 3. Пресети (поточні значення)

`LightingParams`:
- `fill: { enabled, sky, ground, intensity }` → `HemisphereLight` (колір неба зверху, колір підлоги знизу).
- `sun: { enabled, intensity, color, azimuth, elevation, castShadow, shadowMapSize, shadowBias, shadowNormalBias, shadowRadius }`.
- `skyBrightness` (0..1) → `scene.backgroundIntensity = 0.02 + 0.98 * skyBrightness`.
- `exposure` → `renderer.toneMappingExposure`.
- `dust` — пил тільки для старого кабінетного пейзажу (у квартирі прихований).
- `lamps: { tableLamp, floorLamp, monitor, kitchenCeiling }` → `{ enabled, intensity, color, distance }`.

| Пресет | Заповнення (sky / ground / I) | Сонце: I, колір, az, el | Що сонячне | skyBrightness | exposure | Лампи (увімкнені) |
|---|---|---|---|---|---|---|
| Ранок | `#fff6e8` / `#e3d0ba` / 0.95 | 2.6, `#ffd8a8`, -90°, 26° | кабінет (ліве вікно) | 0.85 | 1.0 | вимкнені |
| День | `#f7faff` / `#e6d7c4` / 0.95 | 4.0, `#ffedcf`, 180°, 52° | кухня (заднє вікно) | 1.0 | 1.0 | вимкнені |
| Вечір | `#e3cdd5` / `#bfa18b` / 0.48 | 1.6, `#ffb266`, 0°, 16° | вітальня (переднє вікно) | 0.5 | 1.02 | всі: кухня 6.5, настільна 0.55, підлогова 0.85, монітор 0.25 |
| Ніч | `#5a6078` / `#5a473d` / 0.4 | OFF (0), az -90°/el 26° | немає | 0.025 | 1.05 | всі: кухня 9.0, настільна 0.55, підлогова 0.85, монітор 0.3 |

Спільні тіні сонця (`SUN_BASE`): `castShadow: true`, `shadowMapSize: 2048`, `shadowBias: -0.0005`, `shadowNormalBias: 0.03`, `shadowRadius: 2.5`.
Графічні налаштування (`graphicsSettings.ts`) перекривають `sun.castShadow` / `sun.shadowMapSize`; чекбокс тіней у тест-панелі керує і сонцем, і лампами.

Азимут сонця: `0°` — спереду (+Z), `90°` — справа (+X), `-90°` — зліва (-X), `180°` — ззаду (-Z).
Напрямок у коді: `sunDirectionFromAngles(az, el) = (cosEl*sin(az), sin(el), cosEl*cos(az))` — це вектор ВІД цілі ДО сонця.
Спеціально підібрані азимути (умовно, заради краси; у реальності сонце так не стрибає): **Ранок −90° → кабінет**, **День 180° → кухня**, **Вечір 0° → вітальня**. Ванна прямого сонця не отримує — лише заповнення. Одне сонце може напряму освітлювати дві сусідні сторони, але при чистих −90°/180°/0° промінь іде лише в одне потрібне вікно.

## 4. Як реалізоване спільне сонце (Room3D)

- `const sunLight = new THREE.DirectionalLight('#fff2d9', 3.5);` + `sunLight.target` додаються в сцену.
- Центр тіней: у квартирі `(5.5, 1.0, -2.2)`, ортографічні межі `±12.5`; у вході/кабінеті (не apartment) `(0,1,0)`, межі `±7`.
- Відстань до сонця `dist = 34`; `position = center + dir * 34`; `target.position = center`; обов'язково `target.updateMatrixWorld()`.
- `shadow.camera.near = 0.5`, `far = 34 + bounds*2 + 20`; після зміни меж — `updateProjectionMatrix()`.
- `resizeShadowMap(sunLight, state.shadowMapSize)` перестворює shadow map при зміні розміру.
- Увімкнення/вимкнення: `sunLight.visible = active`, `intensity = active ? state.intensity : 0`, `castShadow = active && state.castShadow`.
- Вночі `sun.enabled = false` → сонце невидиме; тіні ламп працюють, бо `renderer.shadowMap.enabled = currentLighting.sun.castShadow` (у пресеті ночі `castShadow` лишається `true` як майстер-перемикач тіней).
- Вікна: отвори вирізані в екструдованих стінах (`apartmentRooms.ts`, `addWallExtrusion`), рама `castShadow = true`, скло `castShadow = false`. Дерева/кущі/будиночки надвору мають `castShadow = false`, щоб випадково не перекривати вікна; пагорби теж.
- Старі окремі `SpotLight` біля кожного вікна (`windowLights` / `officeWindowLight`) ПРИБРАНІ. Не повертати їх — саме вони давали ефект «кілька сонць».

`applyLighting(next, markShadow)`:
1. `fill` → HemisphereLight; якщо `intensity <= 0.001` — `fill.visible = false`.
2. `scene.environment = null; scene.environmentIntensity = 0`; фон: `scene.backgroundIntensity = 0.02 + 0.98*sky`.
3. `applySunLight(currentLighting.sun)`.
4. `applyLamp(...)` для кухні, настільної, підлогової, монітора, placed-лампи.
5. `renderer.shadowMap.enabled = sun.castShadow`. При зміні `castShadow`/`shadowMapSize` — `material.needsUpdate = true` усім мешам.
6. Якщо `markShadow` — `renderer.shadowMap.needsUpdate = true`.

Тіні статичні: `renderer.shadowMap.autoUpdate = false`; оновлення лише при зміні освітлення, розстановці/повороті предметів, відкритті дверей тощо.

### Перехід між пресетами (плавна анімація)
- `transitionLighting(to, 1.1)`; `lerpLightingParams(from, to, ease)` плавно змінює fill, intensity/color сонця, **azimuth/elevation сонця**, skyBrightness, exposure, лампи (enabled/інтенсивність/колір/дистанцію).
- Азимут інтерполюється найкоротшою дугою:
  `azDelta = ((((to.azimuth - from.azimuth + 180) % 360) + 360) % 360) - 180; out.azimuth = from.azimuth + azDelta * t`.
  Тому сонце плавно переїжджає між кімнатами (напр. −90° → 180° іде через −135° → −180°, а не робить зайве коло).
- Позиція/ціль `sunLight` оновлюються щокадру в `applySunLight`; тіні сонця перераховуються під час переходу кожні ~70 мс (`shadowDue`), щоб плями рухалися плавно без важкого щокадрового рендера тіней.
- На час переходу тіні ламп тимчасово вимкнені (`applyLighting(..., markShadow, allowLampShadows=false)`): у shadow pass лишається тільки сонце (1 прохід). На останньому кадрі `applyLighting(tr.to, true, true)` повертає тіні ламп і оновлює shadow map один раз.
- `applyLamp`/`applySunLight` самі ставлять `renderer.shadowMap.needsUpdate = true`, якщо `castShadow` увімкнувся (напр. лампа стала активною).
- `monitorLight` завжди `allowShadow=false` — монітор не кидає тіней.

## 5. Локальні лампи — деталі

### Кухонний стельовий світильник (`apartmentRooms.ts`, roomId === 'kitchen')
- Група `kitchen-ceiling-lamp` на стелі: дріт, ковпачок, конус-абажур (`#d59a62`, DoubleSide), маленька кулька-лампочка.
- `SpotLight('#ffd29a', 0, 9, 1.45, 0.95, 1.0)`:
  - `angle = 1.45` (~83°), `penumbra = 0.95`, `decay = 1.0`, `distance` з пресета (9);
  - локальні координати в групі: `position (0, -0.66, 0)`, `target (0, -2.3, 0)` → світло рухається разом зі світильником;
  - `castShadow = true`, map 1024, near 0.12, far 6, bias -0.0008, normalBias 0.035;
  - світиться абажур/лампочка: `lampGlowScale` 0.32 / 0.95, emissive = колір лампи, `emissiveIntensity = min(1, 0.32 + intensity*0.09) * scale`.
- Інтенсивності: Вечір 6.5, Ніч 9.0 (вдень вимкнено).

### Вбудовані настільна (`home__table_lamp_1`) і підлогова (`home__lamp_1`)
- `PointLight` (світить на всі боки навколо себе), `decay = 2`, `castShadow = true`, `shadow.mapSize = 256`, near 0.08, far = distance + 1, bias -0.001, normalBias 0.04, radius 1.5.
- Позиція: локально в моделі на висоті `max.y - 0.16` (усередині/біля абажура); світло — дочірнє до моделі.
- Власні меші лампи `castShadow = false` (щоб абажур сам себе не затіняв); контурні hull-меші теж не кидають тіней.
- Інтенсивність низька: настільна 0.55, підлогова 0.85, дистанція 3.4 / 4.2 — щоб не заливали всю кімнату.
- `lampGlow`: усі `MeshStandardMaterial` моделі отримують emissive кольору лампи; `emissiveIntensity = min(1, 0.32 + intensity*0.09)`.

### Поставлена з інвентаря підлогова лампа (`floor-lamp` у Room3D)
- `PointLight('#ffd8a0', 0, 4.2, 2)` локально `(0, 1.24, 0)` (центр абажура), castShadow 256, ті самі параметри тіней, власні меші `castShadow = false`.
- Від пресета підлогової лампи: `intensity * 0.9`, `distance * 0.9`.

### Монітор комп'ютера
- `PointLight('#9fd0ff', 0, 3.2, 2)` на компьютері, без тіней, intensity 0.25–0.3 (увімкнений лише ввечері/вночі).

`applyLamp`:
- `active = enabled && intensity > 0.005`;
- для Spot: `castShadow = active && sun.castShadow`, map = `min(1024, sun.shadowMapSize)`;
- для Point: `castShadow = active && sun.castShadow`, map 256;
- `light.distance = state.distance`; `emissive` матеріалів лампи оновлюється тут же.

## 6. Контур (outline.ts)

- Для кожного підхожого меша створюється дочірній hull-меш із тією самою геометрією та спільним `ShaderMaterial` із кешу за кольором.
- Вершинний шейдер: у view-space береться нормаль, `clip.xy += normalize(normal.xy) * (uPx*2) * clip.w / uResolution`; рендер `side = BackSide`, `depthTest/depthWrite = true`, `toneMapped = false`, у фрагменті `uColor` + `<colorspace_fragment>`.
- Товщина: `uPx = max(1.5, 3.0 * dpr)`, оновлюється в `setOutlineViewport(drawingBufferW, drawingBufferH, dpr)` при resize/зміні DPR у `Room3D.size()`.
- **Колір контуру**: `OUTLINE_DARKEN = 0.14` (множиться в лінійному просторі) на базовий колір матеріалу (`material.color`), помножений на колір текстури/палітри, усереднений за UV геометрії (семплінг 32 вершин; кеш пікселів текстури за об'єктом-зображенням; маленькі палітри 12×12 читаються без згладжування, великі — до 256px). Біле → темно-сірий, дерево → темно-коричневий, зелень → темно-зелений. Якщо контур здається світлим — зменшити `OUTLINE_DARKEN` (напр. 0.10–0.14), якщо занадто чорним — 0.16–0.18.
- Пропускаються: прозорі (`transparent`, `opacity < 0.99`), `alphaTest > 0.01`, плоскі/дуже тонкі (`minDim < 0.015 && maxDim > 0.45` або `minDim < 1e-4`), InstancedMesh, вже з `userData.isOutline`/`hasOutline`/`noOutline`, тестовий район (ми його не передаємо в `addOutlines`).
- Hull має `raycast = () => {}`; пропускається в `disposeItemModel` і статистиці інспектора; рухається/обертається/ховається разом із батьківським мешем.
- Де викликається: усі меблі/декор кімнат (`apartmentRooms`), двері, віконні рами (включно з кабінетом `windowFrame` + `windowSill`), комп'ютер/стіл/стілець/рослинка в кабінеті, поставлені предмети, а також надвір'я: дерева, кущі, пагорби, будиночки (і в квартирі, і в офісному пейзажі).
- Не додається до стін/підлоги/стелі, AO-плівок, контактних плям, тестового району.

## 7. Тест-режим і dev-обмеження

- `DEV_TOOLS = import.meta.env.DEV` у `Room3D.svelte` та `app/+page.svelte`.
- У продакшені: тестовий район (784 асети) не створюється, NoClip/HUD/інспектор/тест-панель/кнопки вимкнені.
- У дев-режимі:
  - кнопка «Тест» у хедері — `role="switch"`, перемикає `testToolsOpen` (тест-режим) і `testPanelOpen` (панель);
  - панель праворуч згортається кнопкою «–» (`onCloseTestTools` → `testPanelOpen = false`), тест-режим при цьому лишається; згорнута панель відкривається кнопкою «Панель тесту» (`onOpenTestPanel`);
  - вимкнення тест-режиму прибирає HUD, рамки, NoClip, тестовий район;
  - `roomHandle?.setTestMode(...)` синхронізується через `$effect`, який читає `testToolsOpen` до перевірки `roomHandle` (інакше ефект не мав залежності й NoClip не вмикався). Додатково `handle.setTestMode(...)` одразу після створення кімнати.
- **Гарячі клавіші (dev-режим):**
  - `T` — увімкнути/вимкнути тест-режим (також `F3`);
  - `P` — згорнути/розгорнути тест-панель (без виходу з тест-режиму);
  - `1` / `2` / `3` / `4` — Ранок / День / Вечір / Ніч; `0` — День (працюють у тест-режимі);
  - `M` — увімкнути/вимкнути **режим переміщення обʼєктів** (меблі, декор, лампи, кухонний світильник, стіл/стілець/компʼютер/рослинка кабінету, поставлені предмети). Наведи приціл (або курсор, якщо він вільний) і `ЛКМ` — взяти; рухай прицілом по підлозі/верхівках меблів, ще `ЛКМ` — поставити; `R`/колесо — обернути; `Esc`/ПКМ — скасувати (повертає на місце); `Enter` — поставити. Під час перенесення рамка зелена (є поверхня) або жовта (немає цілі); тіні оновлюються ~кожні 80 мс; рух працює лише в тест-режимі й не зберігається між перезапусками;
  - `H` (або кнопка «? Шорткати» в хедері) — окреме вікно довідки шорткатів; `Esc` закриває його;
  - `N` — NoClip; `Q` / `E` — вниз/вгору в NoClip; `Shift` — швидше; `Ctrl` — присісти;
  - `B` — рамки bounds; `C` — колайдери; `O` — рамка під прицілом; `G` — тіні; `L` — всі лампи; `Shift+S` — статистика; `Shift+T` — тестові стенди; `Shift+P` — пил; `Shift+1..4` — окремі лампи [T,F,M,K];
  - `Ctrl+Shift+1..4` — ті самі пресети часу; `Ctrl+←/→` — інтенсивність сонця; `Ctrl+↑/↓` — exposure; `F2` — Debug; `Esc` — курсор.
- Shift-комбінації та Ctrl+Shift+1..4 працюють лише в тест-режимі.
- Тестовий район: `testDistrict` створюється лише в деві; він не отримує контурів; при вимкненому тест-режимі `group.visible = false`.
- Присідання: Ctrl (ControlLeft/Right) — у `firstPersonControls.onKeyDown` перевірка `ctrlKey` пропускає саме Control-клавіші; висота ока 1.46 → 0.9, швидкість ×0.58.

## 8. Як відновити, якщо щось поламалось

1. Перевірити, що немає старих слідів: `grep -rn "windowLights\|applyWindowLight\|officeWindowLight\|lighting.window" src` — має бути порожньо (окрім `window` як назви вікна/поверхні).
2. `src/lib/game/lightingParams.ts` має містити `LightingParams.sun: SunLightState`, `LIGHTING_PRESETS` з таблиці вище, `SUN_BASE` з `castShadow: true, shadowMapSize: 2048`, і не мати поля `window`.
3. `Room3D.svelte`:
   - у блоці «Освітлення (чиста схема)» має бути один `DirectionalLight` (`sunLight`), `HemisphereLight` (`fill`), `sunCenter` / `sunShadowBounds`;
   - `applySunLight` виставляє position/target/shadowCamera; `applyLighting` викликає `applySunLight`, `applyLamp`, `scene.environment = null`;
   - немає `scene.environment`/PMREM, немає `windowLights`, немає глобального ambient.
   - `renderer.shadowMap.autoUpdate = false`.
4. `apartmentRooms.ts`: у `buildRoom` немає створення `daylight SpotLight`; є рама вікна (castShadow true), скло `glass.castShadow = false`; кухонний `kitchen-ceiling-lamp` з `SpotLight` angle 1.45/penumbra 0.95/decay 1.0; настільна/підлогова — `PointLight` 256; надвір'я з `castShadow = false` у дерев/кущів/будинків.
5. `outline.ts`: `OUTLINE_DARKEN = 0.14`, `uPx = max(1.5, 3.0*dpr)`, кольори через `outlineColorForMesh`; виклики `addOutlines` для меблів/вікон/надвір'я на місці.
6. Перевірка збірки: `cd logika-lab && npm run check` (0 errors / 0 warnings) і `npm run build`.
7. Швидка ручна перевірка в грі (без важких headless-браузерів!):
   - Ранок: сонце світить у вікно кабінету; День: сонце світить у вікно кухні; Вечір: низьке сонце у вікні вітальні + лампи; Ніч: сонця немає, кухня яскраво освітлена стельовою лампою, настільна/підлогова дають локальне коло навколо себе.
   - Перемикання пресетів: сонце плавно переїжджає за ~1.1 с, тіні/плями рухаються разом із ним; після переходу тіні ламп на місці.
   - Тест-перемикач: ON → панель/HUD; «–» ховає панель, HUD лишається; «Панель тесту» повертає; No Clip ON/OFF працює; OFF → чиста гра.
   - Ctrl присідає (камера нижче), контур темний кольоровий (білі предмети — темно-сірі, дерево — темно-коричневе, зелень — темно-зелена), вікно кабінету й дерева за вікном з контуром.

## 9. Чого не робити (щоб не зламати знову)

- Не додавати `scene.environment`/PMREM і не повертати `AmbientLight` для «підсвітки».
- Не робити окреме сонце/SpotLight на кожне вікно — це дає кілька напрямків тіней («2 сонця»).
- Не ставити `PointLight` без тіней для ламп (просвічує крізь стіни) і не ставити лампам `castShadow` без вимкнення тіней у власних мешів (абажур заблокує світло).
- Не повертати фіксовані напрямки світла для декоративних ламп і не ховати кімнати цілком.
- Не запускати паралельно багато headless-Chromium/SwiftShader для перевірок — це дає 99% CPU; для ручної перевірки використовувати Tauri-вікно.

## 10. Debug HUD і графічні налаштування (2026-12-30)

### Кольори debug HUD (`Room3D.svelte` → `hudTone`, `app.css` → `.hud-ok/.hud-warn/.hud-bad`)
- Кожна метрика фарбується окремо: FPS, `frameMs avg`, `max frameMs`, DRAW, TRIS, GEO, TEX, HEAP.
- `FPS`: ≥55 зелений, 30–54 жовтий, <30 червоний.
- `frameMs`: ≤20 зелений, ≤33.4 жовтий, >33.4 червоний; `max frameMs`: ≤34 / ≤60 / >60.
- `DRAW`: ≤260 / ≤450 / >450; `TRIS`: ≤300k / ≤500k / >500k; `GEO`: ≤400 / ≤700 / >700; `TEX`: ≤90 / ≤140 / >140; `HEAP`: ≤400MB / ≤700MB / >700MB.
- Кількість freeze-логів: 0 — зелений, 1–2 — жовтий, 3+ — червоний.

### Графіка (`graphicsSettings.ts`, `GraphicsPanel.svelte`, `Room3D.svelte`)
- `GraphicsSettings`: `renderScale`, `pixelCap`, `shadows`, `shadowMapSize`, `dust`, `antialias`, `vsync`, `fpsLimit`.
- Пресети: low (`antialias:false`), medium/high (`antialias:true`); у всіх `vsync:false`, `fpsLimit:0` (без обмеження 60 FPS).
- `antialias` (MSAA) передається в `new THREE.WebGLRenderer({ antialias: gfx.antialias })` при створенні; зміна діє після перезапуску гри (у панелі є кнопка «Перезапустити»).
- Планувальник кадрів у `Room3D.svelte`: `scheduleFrame()` / `clearFrameHandle()` / `startLoop()` / `stopLoop()`.
  - `gfx.vsync = true` → `requestAnimationFrame` (синхронізація з екраном; якщо `fpsLimit > 0`, зайві rAF-кадри пропускаються).
  - `gfx.vsync = false` → `setTimeout`-цикл: `fpsLimit > 0` тримає інтервал `1000/fpsLimit`, `fpsLimit = 0` — без обмеження (тимчасово ~до 250 FPS через кламп таймера; системний композитор екрана/WebKitGTK усе одно може обмежувати частотою монітора).
  - `GraphicsPanel`: VSync checkbox, «Ліміт FPS» (Без обмежень/30/60/90/120/144/240), «Макс. DPR» (1/1.25/1.5/2), «Згладжування (MSAA)».
- `applyGraphics()` при зміні `vsync`/`fpsLimit` перезапускає планувальник (`clearFrameHandle()` + `scheduleFrame()`), не перестворюючи сцену.
