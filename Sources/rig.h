#pragma once
// Shared by rig.c, which places the ellipsoids, and kernels.c, which turns them into pictures.
#include "kernels.h"
#include <math.h>
#define SE 0.374606593415912  // sin 22°, the camera's elevation
#define CE 0.927183854566787  // cos 22°
enum { MAXE = 150, PARTS = 9, BODY = 0, TAIL = 5, SKULL = 6, EARL = 7, EARR = 8 };
/// The cat's ellipsoids seen from the camera: one array per quantity (names in engine.js: Zq).
extern double cat_e[24][MAXE];
#define ex cat_e[0]     // mA centre x
#define ey cat_e[1]     // lq centre y
#define ed cat_e[2]     // xq depth
#define elev cat_e[3]   // Mq height
#define reach2 cat_e[4] // vq
#define mean cat_e[5]   // pq
#define sxx cat_e[6]    // oq
#define sxy cat_e[7]    // Hq
#define syy cat_e[8]    // jq
#define ixx cat_e[11]   // aV
#define ixy cat_e[12]   // mV
#define iyy cat_e[13]   // $A
#define slx cat_e[14]   // MV
#define sly cat_e[15]   // w
#define thick cat_e[16] // H
#define gx cat_e[17]    // rA: ground ellipse, for the shadow
#define gz cat_e[18]    // f
#define gxx cat_e[19]   // wA
#define gxz cat_e[20]   // l
#define gzz cat_e[21]   // Y
#define gmin cat_e[22]  // s
extern int cat_part[MAXE];
typedef struct { int part, a, b, rim; } Chain;
typedef struct {
    int n, step, chestAt, hi, chains; // step: 1 of so many of the 48 directions
    Chain chain[16];
    double scale, rootX, rootY, rootZ, roll, pelvisY, up, tip[2][2], shadow, shadowScale;
} CatRig;
extern CatRig cat_rig_state;
#define rig cat_rig_state

static inline double clampd(double v, double a, double b) { return v < a ? a : v > b ? b : v; }
static inline double smooth(double v, double a, double b) { v = clampd((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
static inline int imax(int a, int b) { return a > b ? a : b; }
static inline int imin(int a, int b) { return a < b ? a : b; }
void cat_touch(const CatTarget *t, int x0, int y0, int x1, int y1);
void cat_shadow_prepare(void);
void cat_body_prepare(void);
double cat_depth(double x, double y, int mask);
