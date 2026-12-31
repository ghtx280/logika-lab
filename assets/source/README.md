# Джерельні матеріали

## Low Poly Household Items Pack

- Автор: **Anker's Assets**
- Сторінка: https://ankersassets.itch.io/low-poly-household-item-pack
- Ліцензія: **CC0** (автор у відповідях на сторінці підтверджує безкоштовне використання в особистих і комерційних проєктах)
- Файл: `Low Poly Household Items.zip` (оригінальний архів з itch.io, 1.9 МБ)
- Формат оригіналу: FBX; у грі використовуються конвертовані GLB у `assets/room-models/`

Конвертація (Blender):

```bash
npm run assets:pack
```

Скрипт `scripts/convert-ankers-pack.py` бере лише вибрані моделі зі списку `MODELS`,
нормалізує масштаб/півот (центр підлоги в 0,0,0), перефарбовує матеріали в теплу
палітру гри й пише GLB у `assets/room-models/`. Існуючі файли не перезаписуються
без `--force`; старі версії зберігаються в `assets/backups/room-models/`.
`assets/models/` (предмети каталогу) цей скрипт не чіпає.

## VNB Low Poly Sets (VNBP - Leo)

- Low Poly Home Set [+330 Models]: https://vnbp.itch.io/low-poly-home-set
- Low Poly 3D Gaming Set: https://vnbp.itch.io/low-poly-3d-gaming-set-vnb
- Low Poly Christmas Mini-Set [+60 Models]: https://vnbp.itch.io/low-poly-xmas-mini-set-60-models-vnb-leo
- Low Poly 3D Office Set: https://vnbp.itch.io/low-poly-3d-office-set-vnb
- Автор: **VNBP – Leo**
- Ліцензія: безкоштовне використання в особистих і комерційних проєктах; заборонено перепродавати моделі окремо або як набір моделей.
- Оригінальні архіви (FBX/OBJ + текстури) лежать у цій папці.
- Конвертація в GLB: `npm run assets:vnbp` -> `static/pack-assets/*.glb` + каталог `src/lib/game/packCatalog.ts` (719 моделей).
- У грі моделі віддаються по API `/api/client/pack-assets/:id` по одній і кешуються на пристрої через Cache Storage (`src/lib/game/packAssets.ts`).
