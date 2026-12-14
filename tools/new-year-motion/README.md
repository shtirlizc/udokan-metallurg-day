# Прототип медленного проезда БелАЗов

Выход: `public/new-year/belaz-orbit-demo.gif`. Стартовый фон сайта не заменён.
Пять машин проходят круг за 30 секунд, 20 кадров/с, бесконечный цикл.
Ёлка перекрывает машины на дальней половине круга. Восемь ракурсов переключаются
за 0,1 секунды, колёса отдельно не вращаются: это проба композиции и темпа.
Тёплые лучи фар закреплены на фарах каждого ракурса, направлены вперёд и затухают
к концу. Свет дальних машин тоже перекрывается ёлкой.

Сборка: `python3 tools/new-year-motion/build_gif.py` (нужен Pillow).
`keyframes.jpg` — четыре контрольных кадра через 7,5 секунды.

`clean-plate.png` и `trucks-sprites.png` созданы встроенным инструментом **imagegen**
14 декабря 2026 года. Референс в обоих вызовах — `public/new-year/intro-desktop.webp`.
Прозрачный спрайт-лист затем разрезан на восемь ракурсов и скомпонован с фоном
скриптом Pillow. Для GIF используется общая палитра, чтобы фон не мерцал.

## Промпт фона

Edit target: the attached existing landscape illustration of a giant decorated Christmas tree in a purple snowy open pit copper mine at sunset. Produce a CLEAN PLATE for a motion-compositing prototype. Remove ONLY all five yellow mining haul trucks and their headlights, and reconstruct the snowy circular road / tire tracks underneath where each truck was. Preserve the Christmas tree, every ornament and glowing corporate hexagon topper, the tree size and position, the purple quarry terraces, pink sky, frost border, snow specks, original colors and precise composition. No trucks, cars, workers or new objects anywhere. Camera fixed, exactly the same wide landscape aspect ratio and original framing. It should look like the supplied illustration with only the trucks removed, not a redesign. Output a single clean background image.

## Промпт ракурсов машины

Reference image: use ONLY the yellow BelAZ giant open-pit mining haul trucks from the attached purple snowy quarry illustration as the visual and style reference. Generate a transparent production sprite sheet, 4 columns by 2 rows, exactly EIGHT equally sized square cells, one isolated yellow BelAZ per cell with generous transparent padding and no overlaps. It is the SAME matching mine truck, black huge tires, yellow cabin, large yellow open dump bed carrying dark ore dusted with white snow, in the same polished stylized 3D illustration style as the reference. Each truck sits on the same flat ground plane, viewed from elevated camera at 25 degrees downward, with consistent camera height and illumination. Eight successive compass headings rotating smoothly around the vertical axis: row 1 left-to-right heading north (rear view, truck drives away), northeast (rear-right 3/4), east (right side profile, cab at right), southeast (front-right 3/4); row 2 left-to-right heading south (front view, truck drives toward viewer), southwest (front-left 3/4), west (left side profile, cab at left), northwest (rear-left 3/4). Use physically consistent cabin vs bed and wheel geometry in each view. All eight sprites at identical object scale, fully visible wheels, no hard crop, without ornaments, hooks, labels, text, arrows, checkerboards, ground surface, cast shadows, roads or backgrounds. Real transparent background for every empty pixel. A clean 4x2 sheet, wide landscape ratio 2:1, ideally 2048x1024.
