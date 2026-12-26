#pragma once
#include <CoreGraphics/CoreGraphics.h>
#include <stdint.h>
/// Native versions of the rig's hot loops. The JavaScript originals stay in engine.js as the reference.
/// Memory shared with JavaScript: 24 arrays of 150 doubles, then the parameters.
enum { CAT_POOL = 24 * 150 + 400 };
double *cat_pool(void);
void cat_shadow_prepare(void);
void cat_body_prepare(void);
typedef struct { uint8_t *px; int w, h; size_t stride; double scale, tx, ty; int *dirty; } CatTarget; // BGRA, premultiplied; dirty: x0 y0 x1 y1
void cat_shadow_draw(const CatTarget *t);
void cat_body_draw(const CatTarget *t);
void cat_rim_draw(CGContextRef g, const CatTarget *t);
