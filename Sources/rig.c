// Port of the rig itself (engine.js: fA, YV, LA, Zq, fq, CV, BV, DV) for the black cat:
// pose -> skeleton -> ellipsoids and face. The names of the originals are given in the comments.
#include "rig.h"
#include <stdlib.h>
#include <string.h>

double cat_e[24][MAXE];
int cat_part[MAXE];
CatRig cat_rig_state;
static CatPose pose;
CatPose *cat_pose(void) { return &pose; }

// ---------- Vectors ----------
typedef struct { double x, y, z; } V;
static inline V v3(double x, double y, double z) { return (V){ x, y, z }; }
static inline V add(V a, V b, double k) { return v3(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k); }
static inline V sub(V a, V b) { return v3(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline V mul(V a, double k) { return v3(a.x * k, a.y * k, a.z * k); }
static inline double dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline double len(V a) { return sqrt(dot(a, a)); }
static inline V unit(V a, V other) { double l = len(a); return l > 1e-6 ? v3(a.x / l, a.y / l, a.z / l) : other; }
static inline double mix(double a, double b, double t) { return a + (b - a) * t; }
static inline V mix3(V a, V b, double t) { return v3(mix(a.x, b.x, t), mix(a.y, b.y, t), mix(a.z, b.z, t)); }
static inline V cross(V a, V b) { return v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static inline V bezier(V a, V b, V c, double t) { double k = 1 - t; return add(add(mul(a, k * k), b, 2 * k * t), c, t * t); }
static V turn(V a, V axis, double t) { // lV
    double c = cos(t), s = sin(t), d = dot(a, axis) * (1 - c);
    return add(add(mul(a, c), cross(axis, a), s), axis, d);
}
static const V UP = { 0, 1, 0 }, DOWN = { 0, -1, 0 }, AHEAD = { 0, 0, 1 }, SIDE = { 1, 0, 0 };

// ---------- Dimensions of the cat (engine.js: Iq, mq) ----------
static const double skull[3] = { 26, 20, 21.5 }, thigh = 11.5, shin = 11, upper = 10.5, fore = 10.5, tailLen = 52, tailR0 = 4.5, tailR1 = 1.7;
static const double headSize = 0.8, headPull = 0.85, foot2[3] = { 4.5 * 4.5, 7 * 7, 5.2 * 5.2 }, pawR = 5.1, earH = 25;
enum { TAILN = 12 };
static const double eyeAz = 0.485, eyeEl = 0.12, eyeR = 5.6, eyeW = 1.5, spinEl = 0.99, spinR = 7.4, spokeL = 5.4, spokeW = 3.5;

// ---------- Skeleton ----------
typedef struct { V hip, knee, paw, foot, dir; int front; } Leg;
static struct {
    V at; double lift, kx, sq, pivot, cy, sy, cp, sp, cr, sr; // whole-body frame (aq)
    V pelvis, chest, mid, neckCtl, head, X, Y, Z, tail[TAILN + 1];
    Leg leg[4];
    double up, sl;
} k;
static V dirOf(V m) {
    double a = m.x * k.cr - m.y * k.sr, b = m.x * k.sr + m.y * k.cr, c = b * k.sp + m.z * k.cp;
    return v3(a * k.cy + c * k.sy, b * k.cp - m.z * k.sp, -a * k.sy + c * k.cy);
}
static V vecOf(V m) { return dirOf(v3(m.x * k.kx, m.y * k.sq, m.z * k.kx)); }
static V place(V m) {
    V w = dirOf(v3(m.x * k.kx, m.y * k.sq - k.pivot, m.z * k.kx));
    return v3(w.x + k.at.x, w.y + k.pivot + k.at.y + k.lift, w.z + k.at.z);
}
static V onHead(V a) { return add(add(add(k.head, k.X, a.x), k.Y, a.y), k.Z, a.z); } // hp

static V limb(V e, V *paw, double y, double F, V bend) { // YV: returns the knee
    V A = sub(*paw, e);
    double i = len(A), h = (y + F) * 0.985;
    if (i > h) {
        double T = fmin(i / h, 1.7);
        y *= T; F *= T;
        if (i > h * 1.7) { *paw = add(e, A, h * 1.7 / i); A = sub(*paw, e); i = h * 1.7; }
    }
    V E = unit(A, DOWN), G = add(bend, E, -dot(bend, E));
    double S = fmax(i, fabs(y - F) + 0.5);
    if (len(G) < 0.05) G = add(UP, E, -E.y);
    G = unit(G, UP);
    double m = clampd((y * y - F * F + S * S) / (2 * S), -y, y);
    return add(add(e, E, m), G, sqrt(fmax(0, y * y - m * m)));
}

typedef struct { double x, y, z, hw, th, a, b, h; } Ear;
static struct { double hw, th, dx, k, h; } earAt[2][13]; // everything that depends on the distance from the tip only
static void earShape(int row, int i, double y) { // CA
    double t = 1 - fmin(y / 34, 1);
    double o = 1 + 10.4 * pow(1 - pow(t, 1.9), 0.86), n = 1 + 12.5 * pow(1 - pow(t, 1.6), 0.86);
    earAt[row][i].hw = (o + n) / 2; earAt[row][i].dx = (o - n) / 2; earAt[row][i].th = 1 + 9.5 * pow(1 - pow(t, 1.5), 0.86);
    earAt[row][i].k = smooth(-y, -34, -10); earAt[row][i].h = y;
}
static Ear ear(int e, const double *r, int row, int i) { // LA
    double y = earAt[row][i].h, G = -r[0] * earAt[row][i].k, m = -r[1] * earAt[row][i].k;
    double W = 15.5 + earAt[row][i].dx - 15, T = 41 - y - 13, M = -2.5 + 0.06 * y + 2, X;
    double cg = cos(G), sg = sin(G), cm = cos(m), sm = sin(m);
    X = T * cg - M * sg; M = T * sg + M * cg; T = X;
    X = W * cm - T * sm; T = W * sm + T * cm; W = X;
    return (Ear){ e * (15 + W), 13 + T, -2 + M, earAt[row][i].hw, earAt[row][i].th, G, e * m, y };
}

static double tailR(double at) { return mix(tailR0, tailR1, pow(at / TAILN, 0.9)); }

static void skeleton(void) { // fA
    const CatPose *r = &pose;
    k.at = v3(r->root[0], r->root[1], r->root[2]);
    k.sq = clampd(r->squash, 0.4, 2); k.kx = 1 / sqrt(k.sq); k.pivot = r->pivotY; k.lift = 0;
    k.cy = cos(r->yaw); k.sy = sin(r->yaw); k.cp = cos(r->pitch); k.sp = sin(r->pitch); k.cr = cos(r->roll); k.sr = sin(r->roll);
    V F = v3(r->pelvis[0], r->pelvis[1], r->pelvis[2]), K = v3(r->chest[0], r->chest[1], r->chest[2]), A = sub(K, F), i = unit(A, AHEAD);
    double h = len(A), g = smooth(i.y, 0.05, 0.85), rootY = r->root[1];
    V E = unit(v3(A.x, 0, fmax(A.z, -6) + 9 + 6 * g), AHEAD), S = v3(E.z, 0, -E.x);
    V m = v3(-E.x * g, 1 - g, -E.z * g);
    m = unit(add(m, i, -dot(m, i)), UP);
    V T = add(mix3(F, K, 0.5), m, clampd(1.5 + (28 - h) * 0.35, -2, 7));
    k.lift = fmax(0, 8 - fmin(place(F).y - rootY, place(K).y - rootY));

    const double *X = r->head;
    double b = cos(X[3]), _ = sin(X[3]), t = cos(X[4]), Q = sin(X[4]), M = cos(X[5]), p = sin(X[5]);
#define AXIS(nq, xA, uq) ({ double PA = (nq) * M - (xA) * p, Cq = (nq) * p + (xA) * M, Dq = Cq * t - (uq) * Q, Nq = Cq * Q + (uq) * t; vecOf(v3(PA * b + Nq * _, Dq, -PA * _ + Nq * b)); })
    k.X = AXIS(headSize, 0, 0); k.Y = AXIS(0, headSize, 0); k.Z = AXIS(0, 0, headSize);
    k.head = place(mix3(K, v3(X[0], X[1], X[2]), headPull));
    double O = sqrt(k.X.y * k.X.y * skull[0] * skull[0] + k.Y.y * k.Y.y * skull[1] * skull[1] + k.Z.y * k.Z.y * skull[2] * skull[2]);
    k.head.y += fmax(0, O - (k.head.y - rootY));

    for (int l = 0; l < 4; l++) {
        const double *PA = r->leg[l];
        double side = l & 1 ? -1 : 1;
        int front = l < 2;
        double out = side * (front ? 8.6 : 9.2 + 2 * g), down = -(front ? 5 + g : 5 - 4 * g), along = front ? 1 + 9.5 * g : 2.5 * g, roll = front ? r->chest[3] : r->pelvis[3];
        double cr = cos(roll), sr = sin(roll);
        V from = front ? K : F, hip = add(add(v3(from.x, from.y + out * sr + down * cr, from.z), S, out * cr - down * sr), E, along);
        V flat = unit(add(v3(0.1 * side, 0, 1), E, 0.6), AHEAD), paw = v3(PA[0], PA[1] + 4.6, PA[2]), UV = unit(sub(paw, hip), DOWN);
        double GV = front ? -1 : 1, lean = dot(UV, S);
        V bend = add(add(mul(cross(UV, S), GV), front ? UP : E, 0.7 * GV * lean * lean), S, 0.28 * side);
        V knee = front ? limb(hip, &paw, upper, fore, bend) : limb(hip, &paw, thigh, shin, bend);
        V LV = unit(add(unit(sub(paw, knee), DOWN), E, front ? 0.9 : 0), AHEAD);
        V dir = unit(mix3(flat, LV, smooth(PA[1], 4, 16) * 0.85), flat);
        dir = unit(mix3(dir, v3(0, -1, -0.25), clampd(PA[3], 0, 1) * 0.8), flat);
        V foot = add(paw, dir, 1.8);
        foot.y -= 0.2;
        k.leg[l] = (Leg){ place(hip), place(knee), place(paw), place(foot), dir, front };
    }

    const double RA = tailLen / TAILN, cl = cos(r->lift), sl = sin(r->lift), iA = clampd(r->ground, 0, 1);
    V cA = dirOf(turn(v3(-E.x * cl, sl, -E.z * cl), UP, -r->side)), d = dirOf(turn(v3(E.x * sl, cl, E.z * sl), UP, -r->side));
    k.tail[0] = place(add(add(add(F, i, -9 - g), E, -3 - 7 * g), m, 3 * (1 - g)));
    if (iA != 0) k.tail[0].y = fmax(k.tail[0].y, mix(k.tail[0].y, rootY + tailR(0), iA));
    V nq = dirOf(turn(v3(-E.x, 0, -E.z), UP, -r->side));
    double xA = hypot(nq.x, nq.z), qx = 0, qz = 1, SA = 0;
    if (xA > 0.05) { qx = nq.x / xA; qz = nq.z / xA; }
    for (int n = 1; n <= TAILN; n++) {
        V side = cross(d, cA);
        double uq = (double)n / TAILN, PA = r->wave * sin(r->phase - 3.6 * uq) * (0.15 + 0.85 * uq), Cq = r->curlSide / TAILN + (PA - SA), Dq = r->curlUp / TAILN;
        SA = PA;
        double cd = cos(Dq), sd = sin(Dq);
        V N = unit(add(cA, side, -tan(clampd(Cq, -1.2, 1.2))), AHEAD), RV = add(mul(N, cd), d, sd);
        d = unit(add(d, N, -sd / fmax(0.2, cd)), AHEAD); cA = unit(RV, AHEAD); d = unit(add(d, cA, -dot(d, cA)), AHEAD);
        V from = k.tail[n - 1], to = add(from, cA, RA);
        double floor = rootY + tailR(n);
        if (iA != 0 && to.y < floor) {
            V GV = to, dV = d;
            double KV = fmin(1, (floor - to.y) / RA), LV = mix(to.y, floor, iA), fV = clampd(LV - from.y, -RA, RA), TV = sqrt(fmax(0.05, RA * RA - fV * fV));
            double ZV = fmax(0, 0.45 - (cA.x * qx + cA.z * qz)), zV = cA.x + qx * ZV, WV = cA.z + qz * ZV, jV = hypot(zV, WV);
            zV /= jV; WV /= jV;
            to = v3(from.x + zV * TV, LV, from.z + WV * TV);
            cA = unit(sub(to, from), AHEAD);
            d = add(d, UP, 3 * KV * iA);
            d = unit(add(d, cA, -dot(d, cA)), UP);
            if (iA < 1) { to = mix3(GV, to, iA); cA = unit(sub(to, from), AHEAD); d = mix3(dV, d, iA); d = unit(add(d, cA, -dot(d, cA)), dV); }
        }
        double GV = hypot(cA.x, cA.z), dV = qx * (1 - GV) + cA.x, KV = qz * (1 - GV) + cA.z, LV = hypot(dV, KV);
        if (LV == 0) LV = 1;
        qx = dV / LV; qz = KV / LV;
        k.tail[n] = to;
    }
    k.pelvis = place(F); k.chest = place(K); k.mid = place(T); k.neckCtl = place(add(K, i, 6)); k.up = g; k.sl = h;
}

// ---------- Ellipsoids ----------
typedef struct { double xx, xy, xz, yy, yz, zz; } Sym;
static void ellipsoid(int part, V r, Sym s, int grounded) { // Zq
    int E = rig.n++;
    double y = s.xx, F = s.xy, K = s.xz, A = s.yy, i = s.yz, h = s.zz;
    if (grounded) { // flatten what touches the floor
        double M = sqrt(A), p = r.y - rig.rootY;
        if (p < M) {
            double J = fmax(0.3, p / M), u = pow(J, -0.22);
            F *= J * u; i *= J * u; A *= J * J; y *= u * u; K *= u * u; h *= u * u;
        }
    }
    cat_part[E] = part; elev[E] = r.y; ex[E] = r.x; ey[E] = r.z * SE - r.y * CE; ed[E] = r.z * CE + r.y * SE;
    double S = y, G = K * SE - F * CE, m = h * SE * SE - 2 * i * SE * CE + A * CE * CE, W = K * CE + F * SE;
    double T = h * SE * CE + i * (SE * SE - CE * CE) - A * SE * CE, D = h * CE * CE + 2 * i * SE * CE + A * SE * SE, X = fmax(S * m - G * G, 1e-6);
    sxx[E] = S; sxy[E] = G; syy[E] = m;
    ixx[E] = m / X; ixy[E] = -G / X; iyy[E] = S / X;
    slx[E] = ixx[E] * W + ixy[E] * T; sly[E] = ixy[E] * W + iyy[E] * T;
    thick[E] = fmax(0, D - (slx[E] * W + sly[E] * T));
    reach2[E] = S + m; mean[E] = sqrt((S + m) / 2);
    double b = exp(-fmax(0, r.y) / 34), l = 0.34 * b, t = 0.13 * b, Q = 34 * (1 - b);
    gx[E] = r.x + 0.34 * Q; gz[E] = r.z + 0.13 * Q;
    gxx[E] = y + 2 * l * F + l * l * A; gxz[E] = K + l * i + t * F + l * t * A; gzz[E] = h + 2 * t * i + t * t * A;
    double M = (gxx[E] + gzz[E]) / 2, p = hypot((gxx[E] - gzz[E]) / 2, gxz[E]);
    gmin[E] = sqrt(fmax(0, part >= EARL ? M + p : M - p));
}
static Sym squares(V a, V b, V c, double x, double y, double z) { // sum of the three outer products, scaled
    return (Sym){ a.x * a.x * x + b.x * b.x * y + c.x * c.x * z, a.x * a.y * x + b.x * b.y * y + c.x * c.y * z, a.x * a.z * x + b.x * b.z * y + c.x * c.z * z,
                  a.y * a.y * x + b.y * b.y * y + c.y * c.y * z, a.y * a.z * x + b.y * b.z * y + c.y * c.z * z, a.z * a.z * x + b.z * b.z * y + c.z * c.z * z };
}
static void chain(int part, int a, int rim) { rig.chain[rig.chains++] = (Chain){ part, a, rig.n - 1, rim }; }

static void ellipsoids(int hi) { // fq
    const Sym m = squares(vecOf(SIDE), vecOf(UP), vecOf(AHEAD), 1, 1, 1);
#define BALL(part, p, r, grounded) ({ double _c = (r) * (r); ellipsoid(part, p, (Sym){ m.xx * _c, m.xy * _c, m.xz * _c, m.yy * _c, m.yz * _c, m.zz * _c }, grounded); })
    rig.n = rig.chains = 0;
    double A = k.up, _ = clampd(pow(28 / fmax(k.sl, 8), 0.25), 0.93, 1.13);
    double Q = mix(14.8, 19, A) * _, M = mix(14.4, 19, A) * _, p = mix(14.6, 16.4, A) * _, J = mix(10.6, 12.6, A);
    int u = hi ? 10 : 5, D = hi ? 8 : 3, b;
    for (int q = 0; q <= u; q++) { double t = (double)q / u; BALL(BODY, bezier(k.pelvis, k.mid, k.chest, t), (1 - t) * (1 - t) * Q + 2 * t * (1 - t) * M + t * t * p, 1); }
    for (int q = 1; q <= D; q++) { double t = (double)q / D; BALL(BODY, bezier(k.chest, k.neckCtl, k.head, t), mix(p, J, sqrt(t)), 1); }
    chain(BODY, 0, 0);
    rig.chestAt = u;
    for (int l = 0; l < 4; l++) {
        const Leg *s = &k.leg[l];
        V from = mix3(s->hip, s->front ? k.chest : k.pelvis, 0.22), bend = add(add(mul(s->knee, 1.7), s->hip, -0.35), s->paw, -0.35);
        double d = s->front ? 7.4 : mix(8.6, 12, A), B = s->front ? 6.4 : mix(7.2, 9.5, A);
        int x = hi ? 8 : 4;
        b = rig.n;
        for (int o = 0; o <= x; o++) { double g = (double)o / x; BALL(1 + l, bezier(from, bend, s->paw, g), (1 - g) * (1 - g) * d + 2 * g * (1 - g) * B + g * g * pawR, 1); }
        V i = vecOf(s->dir), w = vecOf(unit(cross(UP, s->dir), SIDE));
        double n = foot2[0], a = foot2[1] - n, c = foot2[2] - n;
        ellipsoid(1 + l, s->foot, (Sym){ m.xx * n + i.x * i.x * a + w.x * w.x * c, m.xy * n + i.x * i.y * a + w.x * w.y * c, m.xz * n + i.x * i.z * a + w.x * w.z * c,
                                         m.yy * n + i.y * i.y * a + w.y * w.y * c, m.yz * n + i.y * i.z * a + w.y * w.z * c, m.zz * n + i.z * i.z * a + w.z * w.z * c }, 1);
        chain(1 + l, b, 1);
    }
    b = rig.n;
    for (int q = 0; q <= TAILN; q++) {
        BALL(TAIL, k.tail[q], tailR(q), 0);
        if (hi && q < TAILN) {
            V a = k.tail[imax(0, q - 1)], s = k.tail[q], r = k.tail[q + 1], c = k.tail[imin(TAILN, q + 2)];
            V half = v3((9 * (s.x + r.x) - a.x - c.x) / 16, (9 * (s.y + r.y) - a.y - c.y) / 16, (9 * (s.z + r.z) - a.z - c.z) / 16);
            BALL(TAIL, half, tailR(q + 0.5), 0);
        }
    }
    chain(TAIL, b, 1);
    b = rig.n;
    ellipsoid(SKULL, k.head, squares(k.X, k.Y, k.Z, skull[0] * skull[0], skull[1] * skull[1], skull[2] * skull[2]), 0);
    chain(SKULL, b, 2);
    int count = hi ? 12 : 6;
    if (!earAt[hi][0].hw) for (int d = 0; d < count; d++) { double t = (double)d / (count - 1); earShape(hi, d, earH * (0.4 * t + 0.6 * t * t)); }
    for (int e = 0; e < 2; e++) {
        b = rig.n;
        for (int d = 0; d < count; d++) {
            Ear x = ear(e ? -1 : 1, pose.ear[e], hi, d);
            double ca = cos(x.a), sa = sin(x.a), cb = cos(x.b), sb = sin(x.b), hh = 1 + 0.03 * x.h;
#define TURN(S_, o, g) ({ double _p = (o) * ca - (g) * sa, _e = (o) * sa + (g) * ca, _n = (S_) * cb - _p * sb, _x = (S_) * sb + _p * cb; add(add(mul(k.X, _n), k.Y, _x), k.Z, _e); })
            V at = onHead(v3(x.x, x.y, x.z));
            ellipsoid(EARL + e, at, squares(TURN(1, 0, 0), TURN(0, 1, 0), TURN(0, 0, 1), x.hw * x.hw, hh * hh, x.th * x.th), 0);
            if (!d) { rig.tip[e][0] = at.x; rig.tip[e][1] = at.z * SE - at.y * CE; } // the first one is the tip
        }
        chain(EARL + e, b, 3);
        b = rig.n - 1;
        const double f = 0.995 * 0.995;
        ellipsoid(SKULL, k.head, squares(k.X, k.Y, k.Z, skull[0] * skull[0] * f, skull[1] * skull[1] * f, skull[2] * skull[2] * f), 0);
        chain(EARL + e, b, 0);
    }
}

// ---------- Face ----------
typedef struct { int first, n, stroke, closed; float width, color[4]; } Mark;
enum { MARKS = 32, POINTS = 1024 };
static Mark mark[MARKS];
static int marks, points;
static float point[POINTS][2];
static uint8_t start[POINTS]; // 1: a line starts here
static const float amber[3] = { 234 / 255.0f, 183 / 255.0f, 60 / 255.0f };

typedef struct { V at, u, v; double room; } Decal;
typedef struct { double u, v, f; int ok; } Spot;
static Decal decal(double az, double el, double room) { // CV: a flat patch on the skull
    double h = sin(az) * cos(el), g = sin(el), E = cos(az) * cos(el);
    double S = 1 / sqrt(h * h / (skull[0] * skull[0]) + g * g / (skull[1] * skull[1]) + E * E / (skull[2] * skull[2]));
    V at = v3(h * S, g * S, E * S), T = unit(v3(at.x / (skull[0] * skull[0]), at.y / (skull[1] * skull[1]), at.z / (skull[2] * skull[2])), AHEAD);
    V u = unit(v3(T.z, 0, -T.x), SIDE);
    return (Decal){ at, u, cross(T, u), room };
}
static Spot spot(const Decal *d, double b, double _) {
    V t = add(add(d->at, d->u, b), d->v, _);
    const double A = 1 / (skull[0] * skull[0]), B = 1 / (skull[1] * skull[1]), C = 1 / (skull[2] * skull[2]);
    t = mul(t, 1 / sqrt(t.x * t.x * A + t.y * t.y * B + t.z * t.z * C));
    double J = t.x * A, u = t.y * B, D = t.z * C, U = sqrt(J * J + u * u + D * D);
    double y = k.X.y * J + k.Y.y * u + k.Z.y * D, z = k.X.z * J + k.Y.z * u + k.Z.z * D;
    V v = onHead(t);
    Spot s = { v.x, v.z * SE - v.y * CE, (y * SE + z * CE) / U / headSize, 0 };
    s.ok = s.f > 0.06 && cat_depth(s.u, s.v, 1 << SKULL) < v.z * CE + v.y * SE + d->room;
    return s;
}
static Mark *begin(const float *rgb, double alpha) {
    if (marks == MARKS) marks--;
    Mark *m = &mark[marks];
    *m = (Mark){ .first = points, .color = { rgb[0], rgb[1], rgb[2], (float)clampd(alpha, 0, 1) } };
    return m;
}
static void to(double x, double y, int first) {
    if (points == POINTS) return;
    point[points][0] = (float)x; point[points][1] = (float)y; start[points++] = (uint8_t)first;
}
static void finish(Mark *m) { m->n = points - m->first; if (m->n) marks++; }
static void strokeMark(const Spot *r, int n, int closed, double width, double least, double alpha) { // BV
    double sum = 0; int h = 0;
    for (int i = 0; i < n; i++) if (r[i].ok) { sum += r[i].f; h++; }
    if (h < 2) return;
    Mark *m = begin(amber, alpha);
    m->stroke = 1; m->width = (float)fmax(least, width * (0.45 + 0.55 * clampd(sum / h * 1.15, 0, 1)));
    if (closed && h == n) { for (int i = 0; i < n; i++) to(r[i].u, r[i].v, !i); m->closed = 1; }
    else {
        int g = 0, on = 0;
        if (closed) while (r[g].ok) g++;
        for (int i = 0; i < n; i++) { const Spot *s = &r[(g + i) % n]; if (s->ok) to(s->u, s->v, !on); on = s->ok; }
    }
    finish(m);
}
static void fillMark(const Spot *r, int n, const float *rgb, double alpha) {
    int h = 0;
    for (int i = 0; i < n; i++) h += r[i].ok;
    if (h < 3) return;
    Mark *m = begin(rgb, alpha);
    m->closed = 1;
    for (int i = 0, f = 1; i < n; i++) if (r[i].ok) { to(r[i].u, r[i].v, f); f = 0; }
    finish(m);
}

static void face(double scale, int hi) { // DV
    const double TAU = 2 * M_PI, least = 0.95 / scale;
    Spot s[48];
    marks = points = 0;
    double E = clampd(pose.open, 0, 1.25), S = clampd(pose.happy, 0, 1), G = clampd(pose.dizzy, 0, 1);
    for (int e = 1; e >= -1; e -= 2) {
        Decal X = decal(e * eyeAz + clampd(pose.lookX, -1, 1) * 0.09, eyeEl + clampd(pose.lookY, -1, 1) * 0.09, 0.3);
        double b = smooth(spot(&X, 0, 0).f, 0.08, 0.26);
        if (b <= 0) continue;
        if (G > 0.5) {
            int n = hi ? 44 : 30;
            for (int o = 0; o <= n; o++) {
                double t = (double)o / n, a = t * TAU * 2.15 + pose.eyePhase * e, q = (eyeR + 0.5) * (0.06 + 0.94 * t);
                s[o] = spot(&X, cos(a) * q * e, sin(a) * q);
            }
            strokeMark(s, n + 1, 0, eyeW * 0.92, least, b);
            continue;
        }
        int n = hi ? 40 : 26;
        double Q = eyeR * mix(1, 0.75, G * 2), p = fmin(E, 1), J = p > 0.12 ? mix(0.3, 1, (p - 0.12) / 0.88) : mix(-0.5, 0.3, p / 0.12), u = mix(-0.5, -1, fmin(1, p / 0.3));
        double D = 0.16 * smooth(p, 0, 0.3) * (1 - smooth(p, 0.45, 0.95)) * (1 - S) * e;
        if (E > 1) { J = E; u = -E; }
        J = mix(J, 0.62, S); u = mix(u, 0.62, S);
        double U = mix(mix(1.2, 0, p), -2, S);
        for (int i = 0; i < n; i++) {
            double N = (double)i / n * TAU, v = sin(N), c = cos(N);
            s[i] = spot(&X, c * Q * mix(1, 1.04, fmax(S, 1 - p)), U + Q * ((v > 0 ? J * v : -u * v) - (v > 0 ? D * c * v : 0)));
        }
        strokeMark(s, n, 1, eyeW * mix(1, 1.12, S), least, b);
    }
    double m = clampd(pose.mouth, 0, 1.15);
    if (m > 0.03) {
        static const float red[3] = { 163 / 255.0f, 42 / 255.0f, 56 / 255.0f }, pink[3] = { 242 / 255.0f, 135 / 255.0f, 140 / 255.0f }, white[3] = { 1, 1, 1 };
        Decal M = decal(0, -0.3, 0.6);
        double X = smooth(spot(&M, 0, 0).f, 0.06, 0.24), b = mix(2.8, 8, sqrt(fmin(1, m))), d = 12.5 * m, top = 3.2 - 1.6 * m;
        int n = hi ? 36 : 22;
        if (X > 0) {
            for (int i = 0; i < n; i++) { double a = (double)i / n * TAU, U = sin(a); s[i] = spot(&M, cos(a) * b * (U < 0 ? 1 - 0.1 * U * U : 1), top + U * (U > 0 ? 2.2 * m : d)); }
            fillMark(s, n, red, X);
            for (int i = 0; i < n; i++) { double a = (double)i / n * TAU, D = sin(a); s[i] = spot(&M, cos(a) * b * 0.62, top - d * 0.72 + D * d * (D > 0 ? 0.26 : 0.2)); }
            fillMark(s, n, pink, X);
            if (m > 0.35) for (int e = 1; e >= -1; e -= 2) {
                s[0] = spot(&M, e * b * 0.74, 3.2 - 0.5 * m); s[1] = spot(&M, e * b * 0.34, 3.2 + 0.3 * m); s[2] = spot(&M, e * b * 0.52, 3.2 - 4.2 * m);
                fillMark(s, 3, white, X);
            }
        }
    }
    double T = clampd(pose.spin, 0, 1) * smooth(k.Z.y * SE + k.Z.z * CE, -0.5, -0.15);
    if (T > 0.01) {
        Decal M = decal(0, spinEl, 5);
        double b = (spokeL - spokeW) / 2, w = spokeW / 2, t = pose.spinPhase - floor(pose.spinPhase);
        for (int q = 0; q < 8; q++) {
            double a = q / 8.0 * TAU, p = sin(a), J = cos(a);
#define SPOKE(O, o) spot(&M, -(p * (O)) - J * (o), J * (O) - p * (o))
            Spot D = SPOKE(spinR, 0);
            double U = D.ok ? smooth(D.f, 0.16, 0.42) : 0;
            if (U < 0.02) continue;
            double z = t - q / 8.0; z -= floor(z);
            float grey = (float)(floor(mix(255, 62, smooth(z, 0.12, 0.98)) + 0.5) / 255), rgb[3] = { grey, grey, grey };
            Mark *m = begin(rgb, T * U);
            m->closed = 1;
            for (int O = 0; O < 14; O++) {
                double o = O < 7 ? 1 : -1, c = (O % 7) / 6.0 * M_PI - M_PI / 2 + (o < 0 ? M_PI : 0);
                Spot v = SPOKE(spinR + o * b + cos(c) * w, sin(c) * w);
                to(v.u, v.v, !O);
            }
            finish(m);
        }
    }
}

void cat_rig(void) {
    rig.scale = pose.scale; rig.hi = pose.scale > 3; rig.step = rig.hi ? 1 : 2;
    rig.rootX = pose.root[0]; rig.rootY = pose.root[1]; rig.rootZ = pose.root[2]; rig.roll = pose.roll;
    rig.shadow = clampd(pose.shadow, 0, 1) * 0.16; rig.shadowScale = pose.shadowScale;
    skeleton();
    rig.pelvisY = k.pelvis.y; rig.up = k.up;
    ellipsoids(0);
    cat_shadow_prepare();
    if (rig.hi) ellipsoids(1);
    cat_body_prepare();
    face(pose.scale, rig.hi);
}

void cat_face_draw(CGContextRef g, const CatTarget *t, double dpr) {
    CGContextSetLineCap(g, kCGLineCapRound); CGContextSetLineJoin(g, kCGLineJoinRound);
    for (int i = 0; i < marks; i++) {
        const Mark *m = &mark[i];
        CGContextBeginPath(g);
        double x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, pad = m->width * t->scale + 1;
        for (int j = m->first; j < m->first + m->n; j++) {
            double x = point[j][0] * t->scale + t->tx, y = point[j][1] * t->scale + t->ty;
            if (start[j]) CGContextMoveToPoint(g, x, y); else CGContextAddLineToPoint(g, x, y);
            x0 = fmin(x0, x); x1 = fmax(x1, x); y0 = fmin(y0, y); y1 = fmax(y1, y);
        }
        if (m->closed) CGContextClosePath(g);
        CGColorRef c = CGColorCreateSRGB(m->color[0], m->color[1], m->color[2], m->color[3]);
        if (m->stroke) { CGContextSetStrokeColorWithColor(g, c); CGContextSetLineWidth(g, m->width * t->scale); CGContextStrokePath(g); }
        else { CGContextSetFillColorWithColor(g, c); CGContextFillPath(g); }
        CGColorRelease(c);
#define DEV(v, o, most) (int)clampd(((v) - (o)) * dpr, 0, most)
        cat_touch(t, DEV(x0, t->ox + pad, t->w), DEV(y0, t->oy + pad, t->h), DEV(x1, t->ox - pad - 1, t->w), DEV(y1, t->oy - pad - 1, t->h));
    }
}
