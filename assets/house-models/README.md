# Моделі будинку (для Blender)

Тут лежать окремі GLB-частини поточної квартири, щоб їх було зручно відкрити в Blender,
відредагувати або зробити нову модель будинку й повернути назад.

## Структура

- `apartment_shell.glb` — уся квартира разом у світових координатах (довідково).
- `office/`, `living/`, `kitchen/`, `bath/` — окремі кімнати в локальних координатах
  (центр кімнати — `0,0`, підлога на `Y = 0`):
  - `floor.glb` — підлога;
  - `ceiling.glb` — стеля;
  - `wall_back.glb`, `wall_front.glb`, `wall_left.glb`, `wall_right.glb` — кожна стіна окремо (з прорізами під двері/вікна);
  - `window_frame.glb`, `window_glass.glb`, `windowsill.glb` — вікно;
  - `trim.glb` — плінтуси;
  - `door_jambs.glb` — лутки дверей;
  - `kitchen/lamp_fixture.glb` — кухонний стельовий світильник.
- `environment_ground.glb` — окремо газон/підлога оточення (дерева, кущі та сусідні будиночки
  лишаються процедурними в грі й не змішані з моделями будинку).

## Як редагувати

1. Blender → **File → Import → glTF 2.0** → обери потрібний `.glb`.
2. Одиниці — метри. У Blender після імпорту вертикаль — `Z` (glTF Y-up конвертується автоматично).
3. Експортуй назад: **File → Export → glTF 2.0**, формат **glTF Binary (.glb)**.
   Бажано зберігати ті самі назви об'єктів:
   `floor`, `ceiling`, `wall_back`, `wall_front`, `wall_left`, `wall_right`,
   `window_frame`, `window_glass`, `windowsill`, `trim`, `door_jambs`, `lamp_fixture`.
4. Якщо потрібно перегенерувати вихідні моделі з коду (обережно, перезапише — спершу бекап):
   `npm run assets:house -- --force`. Без `--force` існуючі файли пропускаються.
