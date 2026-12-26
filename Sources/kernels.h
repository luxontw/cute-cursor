#pragma once
#include <CoreGraphics/CoreGraphics.h>
#include <stdint.h>
/// The black cat's rig in C: pose in, picture out. The JavaScript original stays in engine.js as the reference.
/// JavaScript fills in the pose as plain doubles, in this order (engine.js: send).
typedef struct {
    double root[3], yaw, pitch, roll, pivotY, squash;
    double pelvis[4], chest[4];  // x y z roll
    double head[6];              // x y z yaw pitch roll
    double ear[2][2];            // left, right: pitch splay
    double leg[4][4];            // front left, front right, back left, back right: x y z curl
    double lift, side, curlUp, curlSide, wave, phase, ground;
    double open, lookX, lookY, happy, dizzy, eyePhase, mouth, spin, spinPhase, shadow, shadowScale;
    double scale;                // pixels per unit, decides the level of detail
} CatPose;
CatPose *cat_pose(void);
/// Prepares everything that the draw functions below paint.
void cat_rig(void);
/// BGRA, premultiplied. ox, oy: where the picture starts, for cat_face_draw. dirty: x0 y0 x1 y1 of what was painted.
typedef struct { uint8_t *px; int w, h; size_t stride; double scale, tx, ty, ox, oy; int *dirty; } CatTarget;
void cat_shadow_draw(const CatTarget *t);
void cat_body_draw(const CatTarget *t);
void cat_face_draw(CGContextRef g, const CatTarget *t, double dpr);
void cat_rim_draw(CGContextRef g, const CatTarget *t);
