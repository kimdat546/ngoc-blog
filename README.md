# art-sources — tranh gốc của hero

Nhánh orphan chỉ để sao lưu tranh gốc (Gemini) mà các script `scripts/*.py` đọc từ `.local/assets-src/`. Không có code web ở đây.

- 76 file, tất cả là **WebP lossless** (`cwebp -lossless -z 9 -exact`), đã kiểm tra từng file giải mã lại trùng khớp từng pixel (kể cả alpha) với PNG gốc.
- Dung lượng: PNG gốc 426.7 MB → WebP 212.5 MB (giảm 50%).

## Khôi phục về PNG để script đọc được

Các script mở `SRC / f"{name}.png"`, nên cần đổi lại sang PNG:

```sh
# forest  -> .local/assets-src/
# ladakh  -> .local/assets-src/ladakh/
# christmas -> .local/assets-src/lapland/
# unsorted -> .local/assets-src/unsorted-downloads/
for f in forest/*.webp; do dwebp "$f" -o ".local/assets-src/$(basename "${f%.webp}").png"; done
for f in ladakh/*.webp; do dwebp "$f" -o ".local/assets-src/ladakh/$(basename "${f%.webp}").png"; done
for f in christmas/*.webp; do dwebp "$f" -o ".local/assets-src/lapland/$(basename "${f%.webp}").png"; done
```

Một file: `dwebp in.webp -o out.png` (cài: `brew install webp`).

## Bảng file → script

| File | Nguồn gốc (`.local/assets-src/…`) | Script đọc (nhánh/worktree) | PNG → WebP |
|---|---|---|---|
| `forest/L1-sky-mountains.webp` | `L1-sky-mountains.png` | wt-artbook: hero-assets.py<br>wt-ladakh: hero-assets.py<br>wt-redesign: hero-assets.py<br>wt-themes: hero-assets.py<br>feat/hero-webgl: hero-assets.py | 7.5 MB → 3.9 MB |
| `forest/L2-hills-scene-magenta-band.webp` | `L2-hills-scene-magenta-band.png` | wt-artbook: hero-assets.py<br>wt-ladakh: hero-assets.py<br>wt-redesign: hero-assets.py<br>wt-themes: hero-assets.py<br>feat/hero-webgl: hero-assets.py | 8.4 MB → 4.3 MB |
| `forest/L3-wisteria-tree-magenta.webp` | `L3-wisteria-tree-magenta.png` | wt-artbook: hero-assets.py<br>wt-ladakh: hero-assets.py<br>wt-redesign: hero-assets.py<br>wt-themes: hero-assets.py<br>feat/hero-webgl: hero-assets.py | 6.1 MB → 3.3 MB |
| `forest/L4-grass-magenta.webp` | `L4-grass-magenta.png` | wt-artbook: hero-assets.py<br>wt-ladakh: hero-assets.py<br>wt-redesign: hero-assets.py<br>wt-themes: hero-assets.py<br>feat/hero-webgl: hero-assets.py | 7.0 MB → 3.7 MB |
| `forest/cat-eyes-closed.webp` | `cat-eyes-closed.png` | wt-artbook: hero-assets.py<br>wt-ladakh: hero-assets.py<br>wt-redesign: hero-assets.py<br>wt-themes: hero-assets.py<br>feat/hero-webgl: hero-assets.py | 4.6 MB → 2.0 MB |
| `forest/cat-eyes-open.webp` | `cat-eyes-open.png` | wt-artbook: hero-assets.py<br>wt-ladakh: hero-assets.py<br>wt-redesign: hero-assets.py<br>wt-themes: hero-assets.py<br>feat/hero-webgl: hero-assets.py | 4.5 MB → 1.9 MB |
| `forest/cloud-pup.webp` | `cloud-pup.png` | wt-artbook: hero-assets.py<br>wt-ladakh: hero-assets.py<br>wt-redesign: hero-assets.py<br>wt-themes: hero-assets.py<br>feat/hero-webgl: hero-assets.py | 4.3 MB → 1.9 MB |
| `forest/dragon-straight.webp` | `dragon-straight.png` | wt-artbook: hero-assets.py<br>wt-ladakh: hero-assets.py<br>wt-redesign: hero-assets.py<br>wt-themes: hero-assets.py<br>feat/hero-webgl: hero-assets.py | 5.4 MB → 2.4 MB |
| `forest/girl-drawing.webp` | `girl-drawing.png` | wt-artbook: hero-assets.py<br>wt-ladakh: hero-assets.py<br>wt-redesign: hero-assets.py<br>wt-themes: hero-assets.py<br>feat/hero-webgl: hero-assets.py | 5.9 MB → 2.7 MB |
| `forest/sky-night.webp` | `sky-night.png` | wt-artbook: hero-assets.py<br>wt-ladakh: hero-assets.py<br>wt-redesign: hero-assets.py<br>wt-themes: hero-assets.py<br>feat/hero-webgl: hero-assets.py | 7.6 MB → 3.8 MB |
| `forest/spirit-wood-mask.webp` | `spirit-wood-mask.png` | wt-artbook: hero-assets.py<br>wt-ladakh: hero-assets.py<br>wt-redesign: hero-assets.py<br>wt-themes: hero-assets.py<br>feat/hero-webgl: hero-assets.py | 4.7 MB → 1.9 MB |
| `ladakh/bg-pangong-day.webp` | `ladakh/bg-pangong-day.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-assets.py | 6.8 MB → 3.6 MB |
| `ladakh/bg-pangong-night.webp` | `ladakh/bg-pangong-night.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-assets.py | 6.8 MB → 3.6 MB |
| `ladakh/bg-pangong-snow-day.webp` | `ladakh/bg-pangong-snow-day.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-ladakh: hero-ladakh-range.py<br>wt-themes: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-range.py | 6.9 MB → 3.7 MB |
| `ladakh/bg-pangong-snow-night.webp` | `ladakh/bg-pangong-snow-night.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-ladakh: hero-ladakh-range.py<br>wt-themes: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-range.py | 6.9 MB → 3.6 MB |
| `ladakh/bg-range-day.webp` | `ladakh/bg-range-day.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-ladakh: hero-ladakh-range.py<br>wt-themes: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-range.py | 4.3 MB → 3.2 MB |
| `ladakh/bg-range-night.webp` | `ladakh/bg-range-night.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-ladakh: hero-ladakh-range.py<br>wt-themes: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-range.py | 5.0 MB → 3.5 MB |
| `ladakh/bg-range-sky.webp` | `ladakh/bg-range-sky.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-ladakh: hero-ladakh-range.py<br>wt-themes: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-range.py | 0.0 MB → 0.0 MB |
| `ladakh/bike-himalayan-silver-cut.webp` | `ladakh/bike-himalayan-silver-cut.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-assets.py | 3.1 MB → 1.9 MB |
| `ladakh/bike-himalayan-silver.webp` | `ladakh/bike-himalayan-silver.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-assets.py | 6.2 MB → 3.1 MB |
| `ladakh/cairns-low.webp` | `ladakh/cairns-low.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-assets.py | 5.5 MB → 2.5 MB |
| `ladakh/cat-curled-closed.webp` | `ladakh/cat-curled-closed.png` | hero-ladakh-assets.py (qua f"{name}-closed") | 4.3 MB → 2.0 MB |
| `ladakh/cat-curled.webp` | `ladakh/cat-curled.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-assets.py | 4.5 MB → 2.0 MB |
| `ladakh/cat-loaf-closed.webp` | `ladakh/cat-loaf-closed.png` | hero-ladakh-assets.py (qua f"{name}-closed") | 4.3 MB → 1.6 MB |
| `ladakh/cat-loaf-open.webp` | `ladakh/cat-loaf-open.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-assets.py | 4.2 MB → 1.6 MB |
| `ladakh/dragon-ladakh.webp` | `ladakh/dragon-ladakh.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-assets.py | 5.5 MB → 2.3 MB |
| `ladakh/girl-ladakh-back.webp` | `ladakh/girl-ladakh-back.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-assets.py | 6.1 MB → 2.5 MB |
| `ladakh/helmet-white.webp` | `ladakh/helmet-white.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-assets.py | 5.4 MB → 2.7 MB |
| `ladakh/ledge-cairns-magenta.webp` | `ladakh/ledge-cairns-magenta.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-assets.py | 6.4 MB → 3.4 MB |
| `ladakh/pup-ladakh.webp` | `ladakh/pup-ladakh.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-assets.py | 5.5 MB → 2.2 MB |
| `ladakh/range-old.webp` | `ladakh/range-old.png` | wt-ladakh: hero-ladakh-range.py<br>wt-themes: hero-ladakh-range.py | 7.9 MB → 4.2 MB |
| `ladakh/souvenirs.webp` | `ladakh/souvenirs.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-assets.py | 6.8 MB → 3.2 MB |
| `ladakh/spirit-fallen-front.webp` | `ladakh/spirit-fallen-front.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-assets.py | 5.7 MB → 2.4 MB |
| `ladakh/spirit-fallen.webp` | `ladakh/spirit-fallen.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-assets.py | 5.7 MB → 2.5 MB |
| `ladakh/spirit-ride-wave.webp` | `ladakh/spirit-ride-wave.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-assets.py | 5.1 MB → 1.8 MB |
| `ladakh/spirit-ride.webp` | `ladakh/spirit-ride.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-assets.py | 5.5 MB → 2.2 MB |
| `ladakh/spirit-sit-scarf.webp` | `ladakh/spirit-sit-scarf.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-assets.py | 5.1 MB → 2.0 MB |
| `ladakh/spirit-ski.webp` | `ladakh/spirit-ski.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-assets.py | 5.3 MB → 2.1 MB |
| `ladakh/spirit-stumble.webp` | `ladakh/spirit-stumble.png` | wt-ladakh: hero-ladakh-assets.py<br>wt-themes: hero-ladakh-assets.py | 5.8 MB → 2.5 MB |
| `christmas/bench.webp` | `lapland/bench.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 5.1 MB → 2.7 MB |
| `christmas/cabin-dark.webp` | `lapland/cabin-dark.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 6.1 MB → 3.1 MB |
| `christmas/cabin.webp` | `lapland/cabin.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 5.9 MB → 3.1 MB |
| `christmas/cat-window.webp` | `lapland/cat-window.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 5.1 MB → 2.4 MB |
| `christmas/dragon-hat-scarf.webp` | `lapland/dragon-hat-scarf.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 5.9 MB → 3.3 MB |
| `christmas/fells.webp` | `lapland/fells.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 4.5 MB → 2.5 MB |
| `christmas/forest-far.webp` | `lapland/forest-far.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 5.7 MB → 3.1 MB |
| `christmas/girl-lapland-gaze.webp` | `lapland/girl-lapland-gaze.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 5.2 MB → 2.1 MB |
| `christmas/girl-lapland.webp` | `lapland/girl-lapland.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 5.8 MB → 2.5 MB |
| `christmas/gramophone-sheet.webp` | `lapland/gramophone-sheet.png` | wt-christmas: xmas-gramophone-assets.py<br>wt-themes: xmas-gramophone-assets.py | 6.1 MB → 3.2 MB |
| `christmas/ground-portrait.webp` | `lapland/ground-portrait.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 5.5 MB → 3.3 MB |
| `christmas/igloo-sheet.webp` | `lapland/igloo-sheet.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 6.5 MB → 3.4 MB |
| `christmas/lake.webp` | `lapland/lake.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 4.6 MB → 2.6 MB |
| `christmas/poodle-lapland.webp` | `lapland/poodle-lapland.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 5.1 MB → 2.1 MB |
| `christmas/reindeer-sheet.webp` | `lapland/reindeer-sheet.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 6.0 MB → 3.1 MB |
| `christmas/signpost-sheet.webp` | `lapland/signpost-sheet.png` | wt-christmas: xmas-props-assets.py<br>wt-themes: xmas-props-assets.py | 6.7 MB → 3.5 MB |
| `christmas/sky-day-portrait.webp` | `lapland/sky-day-portrait.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 6.3 MB → 3.6 MB |
| `christmas/sky-day.webp` | `lapland/sky-day.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 6.7 MB → 3.7 MB |
| `christmas/sky-night-portrait.webp` | `lapland/sky-night-portrait.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 6.0 MB → 3.1 MB |
| `christmas/sky-night.webp` | `lapland/sky-night.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 6.4 MB → 3.2 MB |
| `christmas/sled.webp` | `lapland/sled.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 5.0 MB → 2.7 MB |
| `christmas/sleigh-santa-drop.webp` | `lapland/sleigh-santa-drop.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 6.0 MB → 3.2 MB |
| `christmas/sleigh-santa-sleep.webp` | `lapland/sleigh-santa-sleep.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 6.1 MB → 3.2 MB |
| `christmas/snowbank.webp` | `lapland/snowbank.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 4.6 MB → 2.5 MB |
| `christmas/spirit-dust.webp` | `lapland/spirit-dust.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 4.7 MB → 2.3 MB |
| `christmas/spirit-pull.webp` | `lapland/spirit-pull.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 5.4 MB → 2.7 MB |
| `christmas/spirit-sled-flip.webp` | `lapland/spirit-sled-flip.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 4.9 MB → 2.2 MB |
| `christmas/spirit-sled-wave.webp` | `lapland/spirit-sled-wave.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 5.6 MB → 2.4 MB |
| `christmas/spirit-sled-zoom.webp` | `lapland/spirit-sled-zoom.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 5.1 MB → 2.2 MB |
| `christmas/spirit-sled.webp` | `lapland/spirit-sled.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 5.3 MB → 2.4 MB |
| `christmas/spruce-near.webp` | `lapland/spruce-near.png` | wt-christmas: hero-lapland-assets.py<br>wt-themes: hero-lapland-assets.py | 6.5 MB → 3.6 MB |
| `christmas/xmas-gifts-sheet.webp` | `lapland/xmas-gifts-sheet.png` | wt-christmas: xmas-props-assets.py<br>wt-themes: xmas-props-assets.py | 5.7 MB → 3.4 MB |
| `christmas/xmas-tree.webp` | `lapland/xmas-tree.png` | wt-christmas: xmas-props-assets.py<br>wt-themes: xmas-props-assets.py | 4.9 MB → 2.6 MB |
| `unsorted/Gemini_Generated_Image_2n5wj12n5wj12n5w.webp` | `unsorted-downloads/Gemini_Generated_Image_2n5wj12n5wj12n5w.png` | chưa dùng — ảnh tải về chưa phân loại | 7.7 MB → 4.1 MB |
| `unsorted/Gemini_Generated_Image_5eqff35eqff35eqf.webp` | `unsorted-downloads/Gemini_Generated_Image_5eqff35eqff35eqf.png` | chưa dùng — ảnh tải về chưa phân loại | 6.5 MB → 3.8 MB |
| `unsorted/Gemini_Generated_Image_cy5xcvcy5xcvcy5x.webp` | `unsorted-downloads/Gemini_Generated_Image_cy5xcvcy5xcvcy5x.png` | chưa dùng — ảnh tải về chưa phân loại | 5.7 MB → 3.5 MB |
| `unsorted/Gemini_Generated_Image_m1dmdmm1dmdmm1dm.webp` | `unsorted-downloads/Gemini_Generated_Image_m1dmdmm1dmdmm1dm.png` | chưa dùng — ảnh tải về chưa phân loại | 5.2 MB → 2.7 MB |

Ghi chú: `ladakh/bg-range-day/night/sky` do `hero-ladakh-range.py` tạo từ `range-old` + `bg-pangong-snow-*`, nhưng `hero-ladakh-assets.py` đọc trực tiếp nên vẫn được lưu.
Worktree: `wt-artbook` = feat/redesign-artbook, `wt-christmas` = feat/theme-christmas, `wt-ladakh` = feat/redesign-ladakh, `wt-redesign` = feat/redesign, `wt-themes` = feat/themes-all.

## Bản nháp không dùng (KHÔNG tải lên)

Không script nào đọc các file sau, nên chỉ còn ở máy cục bộ:

- `dragon-in-scene.png`
- `ladakh/bike-himalayan.png`
- `ladakh/foreground-magenta.png`
- `ladakh/girl-ladakh-gaze.png`
- `ladakh/girl-ladakh.png`
- `ladakh/hills-magenta.png`
- `ladakh/lake-magenta.png`
- `ladakh/sky-day-peaks.png`
- `ladakh/sky-night-peaks.png`

## Không tải lên (riêng tư)

- Ảnh tham chiếu người thật / chủ blog (`.local/christmas/attach` và các ảnh tham chiếu khác).
- Bất cứ thứ gì trong `~/Downloads`.
