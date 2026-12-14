# Промпты промежуточных ракурсов

Созданы встроенным imagegen. Референс — trucks-sprites.png.

## Ракурсы со смещением 15°

Use case: precise-object-edit. Asset type: transparent in-between animation sprite sheet.
Input image: exact truck identity/style reference and 8 existing animation views. Create ONLY intermediate rotation views of this SAME yellow BelAZ. Preserve the same cabin, yellow dump bed shape, yellow wheel hubs, huge black tires, railings, headlamps, dark purple ore with patches of snow, vehicle proportions, polished stylized 3D illustration shading and fixed elevated camera. No redesign, no extra axles or changed geometry. This is a fixed-camera turntable of a rigid truck on a flat ground plane, camera elevation identical to the reference, not a steering/wobbling vehicle.
Output one transparent 4-column by 2-row sprite sheet, eight equal square cells, one complete truck per cell, all vehicles at the same scale, no clipping and generous padding. GENUINE transparent background. No text, numbers, dividers, arrows, checkerboards, ground, shadows, light rays or extra objects.
Orientation convention: heading 0 = straight REAR view (driving away); heading 90 = RIGHT-facing side profile (cab at right); heading 180 = straight FRONT view; heading 270 = LEFT-facing side profile. These NEW views must be physically intermediate between existing views spaced 45 degrees apart, not repetitions of the supplied views.
Create these exact headings in reading order:
row 1 col 1: 15 degrees, nearly rear with a little of truck's right-facing side visible.
row 1 col 2: 60 degrees, between rear-right 3/4 and right-facing side profile.
row 1 col 3: 105 degrees, just beyond right-facing side profile toward front-right.
row 1 col 4: 150 degrees, nearly front with some right-facing side visible.
row 2 col 1: 195 degrees, nearly front with a little left-facing side visible.
row 2 col 2: 240 degrees, between front-left 3/4 and left-facing side profile.
row 2 col 3: 285 degrees, just beyond left-facing side profile toward rear-left.
row 2 col 4: 330 degrees, nearly rear with some left-facing side visible.
Final check: each cell represents its exact requested heading, same vehicle and scale. The reference is an identity reference, not a layout to copy the same angles from.

## Ракурсы со смещением 30°

Use case: precise-object-edit. Asset type: transparent in-between animation sprite sheet.
Input image: exact truck identity/style reference and 8 existing animation views. Create ONLY intermediate rotation views of this SAME yellow BelAZ. Preserve the same cabin, yellow dump bed shape, yellow wheel hubs, huge black tires, railings, headlamps, dark purple ore with patches of snow, vehicle proportions, polished stylized 3D illustration shading and fixed elevated camera. No redesign, no extra axles or changed geometry. This is a fixed-camera turntable of a rigid truck on a flat ground plane, camera elevation identical to the reference, not a steering/wobbling vehicle.
Output one transparent 4-column by 2-row sprite sheet, eight equal square cells, one complete truck per cell, all vehicles at the same scale, no clipping and generous padding. GENUINE transparent background. No text, numbers, dividers, arrows, checkerboards, ground, shadows, light rays or extra objects.
Orientation convention: heading 0 = straight REAR view (driving away); heading 90 = RIGHT-facing side profile (cab at right); heading 180 = straight FRONT view; heading 270 = LEFT-facing side profile. These NEW views must be physically intermediate between existing views spaced 45 degrees apart, not repetitions of the supplied views.
Create these exact headings in reading order:
row 1 col 1: 30 degrees, rear-right oblique view, between near-rear and rear-right 3/4.
row 1 col 2: 75 degrees, nearly right-facing side profile, still a small view of the rear.
row 1 col 3: 120 degrees, between right-facing side profile and front-right 3/4.
row 1 col 4: 165 degrees, almost straight front, a small right-facing side visible.
row 2 col 1: 210 degrees, front-left oblique, between near-front and front-left 3/4.
row 2 col 2: 255 degrees, nearly left-facing side profile, still a small view of the front.
row 2 col 3: 300 degrees, between left-facing side profile and rear-left 3/4.
row 2 col 4: 345 degrees, almost straight rear, a small left-facing side visible.
Final check: each cell represents its exact requested heading, same vehicle and scale. The reference is an identity reference, not a layout to copy the same angles from.
