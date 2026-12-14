"""Build the separate BelAZ motion study. Requires Python 3 and Pillow."""

from pathlib import Path
import math
from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = Path(__file__).resolve().parent
OUTPUT = HERE.parents[1] / "public/new-year/belaz-orbit-demo.gif"
SIZE = (1440, 810)
UNIT = SIZE[0] / 768
ORBIT_FRAMES = 600
# Five identical trucks repeat the same composition every fifth of an orbit.
FRAMES = ORBIT_FRAMES // 5
FRAME_MS = 50
plate = Image.open(HERE / "clean-plate-no-snow.png").convert("RGBA").resize(SIZE, Image.Resampling.LANCZOS)
sprites = [None] * 24
for offset, filename in enumerate(["trucks-sprites.png", "trucks-intermediate-15.png", "trucks-intermediate-30.png"]):
    sheet = Image.open(HERE / filename).convert("RGBA")
    for i in range(8):
        col, row = i % 4, i // 4
        cell = sheet.crop((round(col * sheet.width / 4), round(row * sheet.height / 2),
                           round((col + 1) * sheet.width / 4), round((row + 1) * sheet.height / 2)))
        # Ignore tiny isolated generated alpha flecks outside the actual vehicle.
        bounds = cell.getchannel("A").point(lambda a: 255 if a > 80 else 0).getbbox()
        cell = cell.crop(bounds)
        cell = cell.resize((round(cell.width * 144 / cell.height), 144), Image.Resampling.LANCZOS)
        canvas = Image.new("RGBA", (256, 160))
        canvas.alpha_composite(cell, ((256 - cell.width) // 2, 160 - cell.height))
        sprites[i * 3 + offset] = canvas

# Headlamp positions measured on the normalized 128 x 80 vehicle sprites.
headlamps = [[], [], [], [(104, 33)], [(111, 40)], [(115, 48)],
             [(115, 55)], [(112, 55)], [(90, 60), (112, 54)],
             [(76, 58), (103, 54)], [(61, 58), (95, 55)], [(52, 57), (87, 56)],
             [(45, 57), (81, 57)], [(37, 57), (72, 59)], [(30, 55), (64, 61)],
             [(24, 58), (51, 64)], [(18, 54), (36, 61)], [(15, 54)],
             [(14, 57)], [(16, 49)], [(18, 41)], [(22, 30)], [], []]
lights = []
for heading, lamps in enumerate(headlamps):
    light = Image.new("RGBA", (320, 240))
    draw = ImageDraw.Draw(light)
    direction = heading * 2 * math.pi / len(sprites)
    dx, dy = 114 * math.sin(direction), -62 * math.cos(direction) + 18
    length = math.hypot(dx, dy)
    nx, ny = -dy / length, dx / length
    for lamp_x, lamp_y in lamps:
        sx, sy = lamp_x + 96, lamp_y + 80
        for step in range(50):
            t0, t1 = step / 50, (step + 1) / 50
            width0, width1 = 1.5 + 15 * t0, 1.5 + 15 * t1
            draw.polygon([
                (sx + dx * t0 + nx * width0, sy + dy * t0 + ny * width0),
                (sx + dx * t1 + nx * width1, sy + dy * t1 + ny * width1),
                (sx + dx * t1 - nx * width1, sy + dy * t1 - ny * width1),
                (sx + dx * t0 - nx * width0, sy + dy * t0 - ny * width0),
            ], fill=(255, 235, 174, round(170 * (1 - t0) ** 1.3)))
        draw.ellipse((sx - 4, sy - 4, sx + 4, sy + 4), fill=(255, 250, 219, 230))
    lights.append(light.filter(ImageFilter.GaussianBlur(2.2)))

# Extract the tree silhouette from the clean plate, filling ornament holes.
mask = Image.new("L", SIZE)
pixels, source = mask.load(), plate.load()
for y in range(SIZE[1]):
    for x in range(SIZE[0] // 2, SIZE[0]):
        r, g, b, _ = source[x, y]
        if g > r * 1.08 and g > b * 1.06:
            pixels[x, y] = 255
mask = mask.filter(ImageFilter.MaxFilter(17)).filter(ImageFilter.MinFilter(17))
outside = mask.copy()
ImageDraw.floodfill(outside, (0, 0), 128, thresh=0)
holes = outside.point(lambda p: 255 if p == 0 else 0)
mask = ImageChops.lighter(mask, holes).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.5))

# Bright bulbs already exist in the plate; add only aligned, soft halos.
bulbs = [Image.new("L", SIZE) for _ in range(3)]
bulb_pixels = [image.load() for image in bulbs]
for y in range(round(25 * UNIT), round(350 * UNIT)):
    for x in range(round(410 * UNIT), round(680 * UNIT)):
        r, g, b, _ = source[x, y]
        if mask.getpixel((x, y)) > 128 and r > 225 and g > 185 and b < 195:
            bulb_pixels[int(y / UNIT) // 40 % 3][x, y] = 255
bulbs = [image.filter(ImageFilter.GaussianBlur(3 * UNIT)).point(lambda p: min(255, p * 3)) for image in bulbs]
topper = Image.new("L", SIZE)
ImageDraw.Draw(topper).ellipse(tuple(round(p * UNIT) for p in (534, 22, 564, 52)), fill=120)
topper = topper.filter(ImageFilter.GaussianBlur(9 * UNIT))

# A single palette keeps the static background from flickering between frames.
palette_source = Image.new("RGB", (SIZE[0], SIZE[1] + 360), (106, 83, 168))
palette_source.paste(plate.convert("RGB"), (0, 0))
for i, sprite in enumerate(sprites):
    sample = lights[i].copy()
    sample.alpha_composite(sprite.resize((128, 80), Image.Resampling.LANCZOS), (96, 80))
    sample = sample.resize((160, 120), Image.Resampling.LANCZOS)
    palette_source.paste(sample, ((i % 8) * (SIZE[0] // 8), SIZE[1] + (i // 8) * 120), sample)
palette = palette_source.quantize(colors=256, method=Image.Quantize.MEDIANCUT)

frames = []
webp_frames = []
keyframes = []
for frame_index in range(FRAMES):
    scene = plate.copy()
    for group, bulb_mask in enumerate(bulbs):
        intensity = 0.4 + 0.3 * math.sin(2 * math.pi * frame_index / FRAMES + group * 2 * math.pi / 3)
        glow = Image.new("RGBA", SIZE, (255, 229, 148, 0))
        glow.putalpha(bulb_mask.point(lambda p: round(p * intensity)))
        scene.alpha_composite(glow)
    topper_glow = Image.new("RGBA", SIZE, (255, 218, 112, 0))
    topper_intensity = 0.8 + 0.2 * math.sin(2 * math.pi * frame_index / FRAMES)
    topper_glow.putalpha(topper.point(lambda p: round(p * topper_intensity)))
    scene.alpha_composite(topper_glow)
    frame = scene.copy()
    trucks = []
    for truck in range(5):
        angle = 2 * math.pi * (frame_index / ORBIT_FRAMES + truck / 5)
        depth = math.sin(angle)
        x = SIZE[0] * (0.705 + 0.235 * math.cos(angle))
        y = SIZE[1] * (0.795 + 0.105 * depth)
        heading = ((angle + math.pi) * len(sprites) / (2 * math.pi)) % len(sprites)
        nearest = math.floor(heading + 0.5)
        difference = heading - nearest
        # Two 50 ms frames per turn, instead of a 1.35-second dissolve.
        turn_half_width = len(sprites) / ORBIT_FRAMES
        blend = max(0, (abs(difference) - (0.5 - turn_half_width)) / turn_half_width) / 2
        neighbor = nearest + (1 if difference >= 0 else -1)
        sprite = Image.blend(sprites[nearest % len(sprites)], sprites[neighbor % len(sprites)], blend)
        light = Image.blend(lights[nearest % len(sprites)], lights[neighbor % len(sprites)], blend)
        scale = (0.68 + 0.22 * (depth + 1) / 2) * UNIT
        sprite = sprite.resize((round(128 * scale), round(80 * scale)), Image.Resampling.LANCZOS)
        light = light.resize((round(320 * scale), round(240 * scale)), Image.Resampling.LANCZOS)
        trucks.append((depth, sprite, light, round(x - sprite.width / 2), round(y - sprite.height), scale))
    trucks.sort(key=lambda t: t[0])
    for depth, sprite, light, x, y, scale in trucks:
        if depth < 0:
            frame.alpha_composite(light, (x - round(96 * scale), y - round(80 * scale)))
            frame.alpha_composite(sprite, (x, y))
    frame = Image.composite(scene, frame, mask)
    for depth, sprite, light, x, y, scale in trucks:
        if depth >= 0:
            frame.alpha_composite(light, (x - round(96 * scale), y - round(80 * scale)))
            frame.alpha_composite(sprite, (x, y))
    rgb = frame.convert("RGB")
    if frame_index in (0, 30, 60, 90):
        keyframes.append(rgb.copy())
    webp_frames.append(rgb)
    frames.append(rgb.resize((768, 432), Image.Resampling.LANCZOS).quantize(palette=palette, dither=Image.Dither.NONE))

frames[0].save(OUTPUT, save_all=True, append_images=frames[1:], duration=FRAME_MS, loop=0, optimize=True, disposal=1)
del frames
webp_frames[0].save(OUTPUT.with_suffix(".webp"), save_all=True, append_images=webp_frames[1:], duration=FRAME_MS, loop=0, quality=90, method=4)
contact = Image.new("RGB", (SIZE[0] * 2, SIZE[1] * 2))
for i, frame in enumerate(keyframes):
    contact.paste(frame, ((i % 2) * SIZE[0], (i // 2) * SIZE[1]))
contact.save(HERE / "keyframes.jpg", quality=90)
print(f"{OUTPUT}: {FRAMES} frames, 6-second seamless loop / 30-second orbit, {OUTPUT.stat().st_size / 1024 / 1024:.1f} MB")
