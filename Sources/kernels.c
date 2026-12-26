// Port of the rig's distance field, contour, rim and shadow code (engine.js: Aq, kA, zA, _q, Lq, bA, Pq, zq, hq)
// plus two small rasterizers with exact area coverage. Names follow the meaning, comments give the original.
#include "rig.h"
#include <stdlib.h>
#include <string.h>

enum { DIRS = 48 };
#define PAD 7.0

static double dc[DIRS], ds[DIRS];
static void tables(void) {
    if (dc[0] == 1) return;
    for (int i = 0; i < DIRS; i++) { dc[i] = cos(i * 2 * M_PI / DIRS); ds[i] = sin(i * 2 * M_PI / DIRS); }
    dc[0] = 1;
}
typedef float f4 __attribute__((ext_vector_type(4)));
typedef int i4 __attribute__((ext_vector_type(4)));
static inline f4 sel(i4 m, f4 a, f4 b) { return (f4)(((i4)a & m) | ((i4)b & ~m)); }
static inline f4 load(const float *p) { f4 v; memcpy(&v, p, 16); return v; }
static inline void store(float *p, f4 v) { memcpy(p, &v, 16); }
#define ANY(m) (__builtin_reduce_min(m) != 0) // of a comparison, whose lanes are 0 or -1
#define MAX4(a, b) __builtin_elementwise_max(a, b)
#define MIN4(a, b) __builtin_elementwise_min(a, b)

// ---------- Shadow ----------
enum { SD = 12, SUB = 4 };
static struct { int n, layers; Chain q[16]; float x[MAXE][SD], z[MAXE][SD], c[MAXE][SD], lim[MAXE][SD]; double min[MAXE], grow[MAXE], alpha; } sh;
static float sdc[SD], sds[SD];

void cat_shadow_prepare(void) {
    tables();
    int Z = rig.n;
    sh.layers = 0;
    if (rig.shadow <= 0.002) return;
    sh.n = rig.chains; memcpy(sh.q, rig.chain, sizeof rig.chain);
    sh.layers = rig.hi ? 11 : 8;
    for (int d = 0; d < SD; d++) { sdc[d] = (float)dc[d * 4]; sds[d] = (float)ds[d * 4]; }
    sh.alpha = 1 - pow(1 - rig.shadow, 1.0 / sh.layers);
    double k = rig.shadowScale, x0 = rig.rootX, z0 = rig.rootZ;
    for (int e = 0; e < Z; e++) {
        double G = x0 + (gx[e] - x0) * k, m = z0 + (gz[e] - z0) * k, W = gxx[e] * k * k, T = gxz[e] * k * k, V = gzz[e] * k * k;
        for (int d = 0; d < SD; d++) {
            double b = dc[d * 4], s = ds[d * 4], t = W * b + T * s, q = T * b + V * s, M = sqrt(t * b + q * s);
            sh.x[e][d] = (float)(G + t / M); sh.z[e][d] = (float)(m + q / M); sh.c[e][d] = (float)(G * b + m * s + M); sh.lim[e][d] = (float)(-M * 0.95);
        }
        sh.min[e] = gmin[e];
        sh.grow[e] = 0.55 + fmax(0, elev[e]) / 38;
    }
}

enum { MAXROWS = 2048, MAXSPAN = 48 };
// Each row's first span lies in firstL, firstR (empty: 1e9, -1e9), so that four rows can be merged at once; the rare others follow in spanL, spanR.
static float firstL[MAXROWS * SUB + 8], firstR[MAXROWS * SUB + 8], spanL[MAXROWS * SUB][MAXSPAN], spanR[MAXROWS * SUB][MAXSPAN];
static uint8_t spans[MAXROWS * SUB];

static float rowL[MAXROWS * SUB + 8], rowR[MAXROWS * SUB + 8];
static void side(const float *px, const float *py, const int *at, int i, int turn, float *out, int r1) {
    const f4 lane = { 0, 1, 2, 3 };
    for (int n = 0; n < SD / 2; n++) {
        int j = (i + turn) % SD, a = imax(0, at[i]), b = imin(r1, at[j]);
        if (a < b) {
            float k = (px[j] - px[i]) / (py[j] - py[i]);
            f4 v = px[i] + ((a + 0.5f) / SUB - py[i]) * k + lane * (k / SUB), step = 4 * (k / SUB);
            for (int q = a; q < b; q += 4, v += step) store(out + q, v); // what it writes too far, the next edge replaces
        }
        i = j;
    }
}
static void polygon(const float *px, const float *py, int rows, int *top, int *bottom) {
    int at[SD]; // first row whose centre is at or below each corner
    for (int i = 0; i < SD; i++) at[i] = (int)ceilf(py[i] * SUB - 0.5f);
    enum { UPMOST = SD * 3 / 4 };
    int r0, r1, steady = 1;
    float *L = rowL, *R = rowR;
    for (int i = 0, a = UPMOST, b = UPMOST; i < SD / 2; i++) { int c = (a + 1) % SD, d = b - 1; steady &= (at[c] >= at[a]) & (at[d] >= at[b]); a = c; b = d; }
    if (steady) { // corners run down both sides: one edge per side and row
        r0 = imax(0, at[UPMOST]); r1 = imin(rows, at[SD / 4]);
        if (r0 >= r1) return;
        side(px, py, at, UPMOST, SD - 1, L, r1); side(px, py, at, UPMOST, 1, R, r1);
    } else { // a strongly shrunk outline can fold over
        r0 = rows; r1 = 0;
        for (int i = 0; i < SD; i++) { r0 = imin(r0, at[i]); r1 = imax(r1, at[i]); }
        r0 = imax(0, r0); r1 = imin(rows, r1);
        if (r0 >= r1) return;
        for (int r = r0; r < r1; r++) { L[r] = 1e9f; R[r] = -1e9f; }
        for (int i = 0; i < SD; i++) {
            int j = i + 1 == SD ? 0 : i + 1, a = imax(r0, imin(at[i], at[j])), b = imin(r1, imax(at[i], at[j]));
            float k = a < b ? (px[j] - px[i]) / (py[j] - py[i]) : 0;
            for (int q = a; q < b; q++) { float v = px[i] + ((q + 0.5f) / SUB - py[i]) * k; L[q] = fminf(L[q], v); R[q] = fmaxf(R[q], v); }
        }
    }
    store(L + r1, 0); store(R + r1, 0); // rows past the end are empty and change nothing
    for (int r = r0; r < r1; r += 4) {
        f4 u = load(L + r), w = load(R + r), l = MIN4(u, w), q = MAX4(u, w), a = load(firstL + r), b = load(firstR + r);
        i4 apart = (l < q) & (a < b) & ((l > b) | (q < a));
        i4 use = (l < q) & ~apart;
        store(firstL + r, sel(use, MIN4(l, a), a)); store(firstR + r, sel(use, MAX4(q, b), b));
        if (!ANY(apart)) continue;
        for (int e = 0; e < 4; e++) {
            if (!apart[e]) continue;
            float u = l[e], v = q[e], *A = spanL[r + e], *B = spanR[r + e];
            int n = spans[r + e], i = 0;
            for (; i < n; i++) if (u <= B[i] && v >= A[i]) { if (u < A[i]) A[i] = u; if (v > B[i]) B[i] = v; break; }
            if (i == n && n < MAXSPAN - 1) { A[n] = u; B[n] = v; spans[r + e]++; }
        }
    }
    if (r0 < *top) *top = r0;
    if (r1 > *bottom) *bottom = r1;
}

static float *acc; static int accCap;
static float *row_buffer(int n) { if (n > accCap) { free(acc); acc = calloc(n, sizeof(float)); accCap = n; } return acc; }

static inline void edge(float *a, float x, float v, float w) { // coverage v starts at x
    if (x <= 0) { a[0] += v; return; }
    if (x >= w) return;
    int i = (int)x; float f = x - i;
    a[i] += v * (1 - f); a[i + 1] += v * f;
}

static inline uint8_t over(uint32_t d, uint32_t m) { uint32_t v = d * (255 - m) + 127; return (uint8_t)(m + ((v + (v >> 8) + 1) >> 8)); }
void cat_touch(const CatTarget *t, int x0, int y0, int x1, int y1) {
    if (x1 <= x0 || y1 <= y0) return;
    int *b = t->dirty;
    b[0] = imin(b[0], x0); b[1] = imin(b[1], y0); b[2] = imax(b[2], x1); b[3] = imax(b[3], y1);
}

void cat_shadow_draw(const CatTarget *t) {
    int H = imin(t->h, MAXROWS), rows = H * SUB;
    float *a = row_buffer(t->w + 2);
    double sx = t->scale, sy = t->scale * SE;
    if (firstR[0] == 0) for (int r = 0; r < MAXROWS * SUB + 8; r++) { firstL[r] = 1e9f; firstR[r] = -1e9f; }
    static uint8_t *plane; static int planeCap;
    if (t->w * H > planeCap) { free(plane); planeCap = t->w * H; plane = calloc((size_t)planeCap, 1); }
    const float alpha = (float)(sh.alpha * 255);
    const uint32_t full = (uint32_t)(alpha + 0.5f);
    int first = H, last = -1, left = t->w, right = 0;
    for (int l = 0; l < sh.layers; l++) {
        double S = -4.5 + 9.0 * l / (sh.layers - 1);
        int top = rows, bottom = 0;
        for (int c = 0; c < sh.n; c++) {
            Chain G = sh.q[c];
            int step = G.part >= EARL && G.b > G.a ? G.b - G.a : G.part == TAIL ? 2 : 1, W = imax(G.b, G.a + 1);
            if (G.a == G.b) step = 1;
            for (int T = G.a; T < W; T += step) {
                int U = imin(T + step, G.b);
                double o = S * sh.grow[T], p = S * sh.grow[U];
                if (o < -sh.min[T] && p < -sh.min[U]) continue;
                float X[SD], Y[SD];
                for (int d = 0; d < SD; d += 4) {
                    f4 D = load(sh.lim[T] + d), E = load(sh.lim[U] + d);
                    D = sel(D < (float)o, (f4)(float)o, D); E = sel(E < (float)p, (f4)(float)p, E);
                    i4 m = load(sh.c[T] + d) + D >= load(sh.c[U] + d) + E;
                    f4 v = sel(m, D, E);
                    store(X + d, (sel(m, load(sh.x[T] + d), load(sh.x[U] + d)) + load(sdc + d) * v) * (float)sx + (float)t->tx);
                    store(Y + d, (sel(m, load(sh.z[T] + d), load(sh.z[U] + d)) + load(sds + d) * v) * (float)sy + (float)t->ty);
                }
                polygon(X, Y, rows, &top, &bottom);
            }
        }
        if (top >= bottom) continue;
        // The shadow is the first thing on an empty canvas and black, so one byte of opacity per pixel is enough.
        if (top / SUB < first) first = top / SUB;
        if ((bottom - 1) / SUB > last) last = (bottom - 1) / SUB;
        for (int y = top / SUB; y <= (bottom - 1) / SUB; y++) {
            float lo = 1e9f, hi = -1e9f, in = -1e9f, out = 1e9f; // solid between in and out
            int whole = 1;
            for (int r = y * SUB; r < (y + 1) * SUB; r++) {
                int n = spans[r];
                float *L = spanL[r], *R = spanR[r];
                if (firstL[r] >= firstR[r]) { whole = 0; continue; }
                L[n] = firstL[r]; R[n++] = firstR[r];
                firstL[r] = 1e9f; firstR[r] = -1e9f;
                for (int i = 1; i < n; i++) { float u = L[i], v = R[i]; int j = i; for (; j && L[j - 1] > u; j--) { L[j] = L[j - 1]; R[j] = R[j - 1]; } L[j] = u; R[j] = v; }
                float u = L[0], v = R[0];
                int runs = 0;
                if (u < lo) lo = u;
                for (int i = 1; i <= n; i++) {
                    if (i < n && L[i] <= v) { if (R[i] > v) v = R[i]; continue; }
                    edge(a, u, 1.0f / SUB, t->w); edge(a, v, -1.0f / SUB, t->w);
                    if (v > hi) hi = v;
                    if (u > in) in = u;
                    if (v < out) out = v;
                    runs++;
                    if (i < n) { u = L[i]; v = R[i]; }
                }
                if (runs > 1) whole = 0;
                spans[r] = 0;
            }
            if (hi < lo) continue;
            int x0 = imax(0, (int)lo), x1 = imin(t->w, (int)hi + 2), a0 = x1, a1 = x1;
            if (whole && out - in > 4) { a0 = imax(x0, imin(x1, (int)in + 2)); a1 = imax(a0, imin(x1, (int)out)); }
            uint8_t *restrict d = plane + y * t->w;
            if (x0 < left) left = x0;
            if (x1 > right) right = x1;
            float s = 0;
            for (int x = x0; x < a0; x++) { s += a[x]; a[x] = 0; d[x] = over(d[x], s > 0.999f ? full : (uint32_t)(s * alpha + 0.5f)); }
            if (a1 > a0) {
                const uint16_t q = (uint16_t)(255 - full), f = (uint16_t)full;
                for (int x = a0; x < a1; x++) { uint16_t v = (uint16_t)(d[x] * q + 127); d[x] = (uint8_t)(f + ((v + (v >> 8) + 1) >> 8)); }
                s = 1;
                for (int x = a1; x < x1; x++) { s += a[x]; a[x] = 0; d[x] = over(d[x], s > 0.999f ? full : (uint32_t)(s * alpha + 0.5f)); }
            }
            a[x1] = 0; if (x1 + 1 < t->w + 2) a[x1 + 1] = 0;
        }
    }
    for (int y = first; y <= last; y++) {
        uint32_t *d = (uint32_t *)(t->px + y * t->stride);
        uint8_t *q = plane + y * t->w;
        for (int x = left; x < right; x++) d[x] = (uint32_t)q[x] << 24;
        memset(q + left, 0, (size_t)(right - left));
    }
    cat_touch(t, left, first, right, last + 1);
}

// ---------- Distance field ----------
static int GW, GH, cap;
static double ox, oy, cell;
static float *field[PARTS], *skin, *plain, *scratch;
static int *linkTo;
static float sup[MAXE][DIRS]; // C[] support values, one per direction in use

static void grid(double scale) { // kA
    double r = 1e9, y = 1e9, F = -1e9, K = -1e9;
    int Z = rig.n;
    for (int i = 0; i < Z; i++) {
        double h = sqrt(sxx[i]), g = sqrt(syy[i]);
        r = fmin(r, ex[i] - h); F = fmax(F, ex[i] + h); y = fmin(y, ey[i] - g); K = fmax(K, ey[i] + g);
    }
    cell = scale > 3 ? 0.55 : clampd(3.2 / scale, 1, 1.25);
    ox = floor((r - PAD) / cell) * cell; oy = floor((y - PAD) / cell) * cell;
    GW = (int)ceil((F + PAD - ox) / cell) + 1; GH = (int)ceil((K + PAD - oy) / cell) + 1;
    int A = GW * GH + 8;
    if (A > cap) {
        cap = A * 13 / 10;
        for (int i = 0; i < PARTS; i++) { free(field[i]); field[i] = malloc(cap * 4); }
        free(skin); free(plain); free(scratch); free(linkTo);
        skin = malloc(cap * 4); plain = malloc(cap * 4); scratch = malloc(cap * 4); linkTo = malloc(cap * 8); memset(linkTo, 0xff, cap * 8);
    }
}

static inline __attribute__((always_inline)) void capsuleOf(float *e, int r, int y, const int F, const float K, double shrink) { // zA
    const int n = DIRS / F, q = n / 8;
    enum { M = 8 }; // margin, so that directions can wrap around
    float g[DIRS + 2 * M], cx[DIRS + 2 * M], cy[DIRS + 2 * M];
    for (int d = 0; d < n; d++) { g[d + M] = fmaxf(sup[r][d], sup[y][d]) - (float)shrink; cx[d + M] = (float)dc[d * F]; cy[d + M] = (float)ds[d * F]; }
    for (int d = 0; d < M; d++) { g[d] = g[d + n]; cx[d] = cx[d + n]; cy[d] = cy[d + n]; g[n + M + d] = g[M + d]; cx[n + M + d] = cx[M + d]; cy[n + M + d] = cy[M + d]; }
    const float *G = g + M, *X = cx + M;
    int x0 = imax(0, (int)floor((-G[n / 2] - PAD - ox) / cell)), x1 = imin(GW - 1, (int)ceil((G[0] + PAD - ox) / cell));
    int y0 = imax(0, (int)floor((-G[n * 3 / 4] - PAD - oy) / cell)), y1 = imin(GH - 1, (int)ceil((G[n / 4] + PAD - oy) / cell));
    double mx = (ex[r] + ex[y]) / 2, my = (ey[r] + ey[y]) / 2;
    float rad = (float)(fmax(sqrt(fmax(sxx[r], syy[r]) + fabs(sxy[r])), sqrt(fmax(sxx[y], syy[y]) + fabs(sxy[y]))) + hypot(ex[r] - ex[y], ey[r] - ey[y]) / 2 - shrink);
    float at_[DIRS + 2 * M], *B = at_ + M; // Y[d] * u - G[d] for the current row
    const f4 seven = 7.0f, lane = { 0, 1, 2, 3 };
    for (int D = y0; D <= y1; D++) {
        double U = oy + D * cell;
        float k = (float)((U - my) * (U - my));
        // Cells farther than 7 in one of the eight coarse directions are never touched, which bounds the row.
        const float u = (float)U, h = 0.70710678f, w2 = 1.41421356f, room = (float)PAD;
        if (u - G[q * 2] > room || -u - G[q * 6] > room) continue;
        float to = fminf(room + G[0], fminf((room + G[q]) * w2 - u, (room + G[q * 7]) * w2 + u));
        float from = -fminf(room + G[q * 4], fminf((room + G[q * 3]) * w2 - u, (room + G[q * 5]) * w2 + u));
        if (from > to) continue;
        int first = imax(x0, (int)floor((from - ox) / cell)), last = imin(x1, (int)ceil((to - ox) / cell));
        const float K1 = u * h - G[q], K2 = u - G[q * 2], K3 = u * h - G[q * 3], K5 = -u * h - G[q * 5], K6 = -u - G[q * 6], K7 = -u * h - G[q * 7];
        for (int d = 0; d < n + 2 * M; d++) at_[d] = cy[d] * u - g[d];
        for (int N = first; N <= last; N += 4) {
            float *o = e + D * GW + N;
            f4 v = (float)(ox + N * cell) + lane * (float)cell, old = load(o), idx = (float)N + lane;
            i4 on = (idx <= (float)last) & (old >= -7.0f);
            f4 lim = sel(old + K < seven, old + K, seven), tA = rad + lim, dx = v - (float)mx;
            on &= (tA >= 0.0f) & (dx * dx + k <= tA * tA);
            if (!ANY(on)) continue;
            const f4 slant = v * h;
            const f4 c0 = v - G[0], c1 = slant + K1, c2 = K2, c3 = K3 - slant, c4 = -v - G[q * 4], c5 = K5 - slant, c6 = K6, c7 = slant + K7;
            const f4 s = MAX4(MAX4(MAX4(c0, c1), MAX4(c2, c3)), MAX4(MAX4(c4, c5), MAX4(c6, c7)));
            on &= s <= lim;
            if (!ANY(on)) continue;
            i4 at = 7;
            at = (i4)sel(c6 == s, (f4)(i4)6, (f4)at); at = (i4)sel(c5 == s, (f4)(i4)5, (f4)at); at = (i4)sel(c4 == s, (f4)(i4)4, (f4)at);
            at = (i4)sel(c3 == s, (f4)(i4)3, (f4)at); at = (i4)sel(c2 == s, (f4)(i4)2, (f4)at); at = (i4)sel(c1 == s, (f4)(i4)1, (f4)at); at = (i4)sel(c0 == s, (f4)(i4)0, (f4)at);
            // The support is single-peaked, so the maximum lies next to the best of the eight coarse directions.
            // Keep both neighbours for the parabola through it.
            f4 best = -1e9f, lo = 0, hi = 0;
            int sectors = 1 << at.x | 1 << at.y | 1 << at.z | 1 << at.w;
            for (; sectors; sectors &= sectors - 1) {
                int c = __builtin_ctz(sectors) * q, d = c - q + 1;
                f4 before = v * X[d - 1] + B[d - 1], here = v * X[d] + B[d];
                for (; d < c + q; d++) {
                    f4 next = v * X[d + 1] + B[d + 1];
                    i4 m = here > best;
                    best = MAX4(here, best); lo = sel(m, before, lo); hi = sel(m, next, hi);
                    before = here; here = next;
                }
            }
            f4 x = 2.0f * best - lo - hi, w = hi - lo;
            best = sel(x > 1e-6f, best + w * w / (8.0f * sel(x > 1e-6f, x, (f4)1.0f)), best);
            f4 out = sel(best < old, best, old);
            if (K) { f4 h = K - __builtin_elementwise_abs(best - old); h = sel(h > 0.0f, h, (f4)0.0f) / K; out -= h * h * K / 4.0f; }
            store(o, sel(on, out, old));
        }
    }
}

static void capsule(float *e, int r, int y, int F, float K, double shrink) { // one copy per case, so that the loops unroll
    if (F == 2 && K == 0) capsuleOf(e, r, y, 2, 0, shrink);
    else if (F == 2) capsuleOf(e, r, y, 2, K, shrink);
    else capsuleOf(e, r, y, F, K, shrink);
}

typedef struct { int x0, y0, x1, y1; } Box;
static Box around(int part) { // Lq
    double r = 1e9, y = 1e9, F = -1e9, K = -1e9;
    int Z = rig.n;
    for (int i = 0; i < Z; i++)
        if (cat_part[i] == part || (part >= EARL && cat_part[i] == SKULL)) {
            double m = mean[i] * 1.5 + 4;
            r = fmin(r, ex[i] - m); F = fmax(F, ex[i] + m); y = fmin(y, ey[i] - m); K = fmax(K, ey[i] + m);
        }
    return (Box){ imax(0, (int)floor((r - ox) / cell)), imax(0, (int)floor((y - oy) / cell)), imin(GW - 1, (int)ceil((F - ox) / cell)), imin(GH - 1, (int)ceil((K - oy) / cell)) };
}
static void blur(float *restrict e, int times, Box b) { // _q
    float *restrict s = scratch;
    for (; times > 0; times--) {
        for (int h = b.y0; h <= b.y1; h++) {
            int g = h * GW + b.x0, E = h * GW + b.x1;
            s[g] = e[g]; s[E] = e[E];
            for (int i = g + 1; i < E; i++) s[i] = (e[i - 1] + 2 * e[i] + e[i + 1]) * 0.25f;
        }
        for (int h = b.y0 + 1; h < b.y1; h++)
            for (int g = h * GW + b.x0, E = h * GW + b.x1; g <= E; g++) e[g] = (s[g - GW] + 2 * s[g] + s[g + GW]) * 0.25f;
    }
}
static inline float melt(float t, float q, float M) { // G: smooth minimum
    float p = M - fabsf(t - q);
    p = p > 0 ? p : 0;
    return (t < q ? t : q) - p * p / M / 4;
}

// ---------- Contours ----------
typedef struct { double *p; int n; } Loop; // n = points
static double *pts; static int ptCap;
static Loop loops[64]; static int loopCount;

enum { MAXWORDS = 64 };
static void below(const float *e, int n, float r, uint64_t *out) { // bit i: e[i] < r
    const i4 lo = { 1, 2, 4, 8 }, hi = { 16, 32, 64, 128 };
    memset(out, 0, (size_t)(imin(n / 64 + 1, MAXWORDS)) * 8);
    for (int i = 0; i < n && i < MAXWORDS * 64; i += 8) {
        uint64_t m = (uint64_t)__builtin_reduce_add(((load(e + i) < r) & lo) | ((load(e + i + 4) < r) & hi));
        out[i >> 6] |= m << (i & 63);
    }
    if (n & 63 && n < MAXWORDS * 64) out[n >> 6] &= (1ull << (n & 63)) - 1;
}

static void contours(const float *e, double level, int smoothings, Box b) { // Pq
    loopCount = 0;
    if (b.x0 >= b.x1 || b.y0 >= b.y1) return;
    int K = GW * GH, used = 0, *s = linkTo;
    static int *starts; static int startCap; // links are all -1 between calls: every one is cleared when its loop is walked
    if (startCap < K * 2) { free(starts); startCap = K * 2; starts = malloc((size_t)startCap * 4); }
    int count = 0;
    float r = (float)level;
    static uint64_t bits[2][MAXWORDS + 1];
    int wide = b.x1 - b.x0, words = imin(wide / 64 + 1, MAXWORDS); // wide squares, wide + 1 points
    uint64_t *up = bits[0], *down = bits[1];
    below(e + b.y0 * GW + b.x0, wide + 1, r, up);
    for (int S = b.y0; S < b.y1; S++) {
        below(e + (S + 1) * GW + b.x0, wide + 1, r, down);
        for (int w = 0; w < words; w++) {
            uint64_t p = up[w], u = down[w], o = p >> 1, v = u >> 1;
            if (w + 1 < words) { o |= up[w + 1] << 63; v |= down[w + 1] << 63; }
            uint64_t crossed = (p ^ o) | (p ^ u) | (p ^ v);
            if (w == wide / 64) crossed &= (1ull << (wide & 63)) - 1;
            for (; crossed; crossed &= crossed - 1) {
            int c = __builtin_ctzll(crossed), G = S * GW + b.x0 + w * 64 + c;
            int W = (int)(p >> c & 1) | (int)(o >> c & 1) << 1 | (int)(v >> c & 1) << 2 | (int)(u >> c & 1) << 3;
            int T = G * 2, M = (G + 1) * 2 + 1, X = (G + GW) * 2, l = G * 2 + 1;
            switch (W) {
                case 1: s[l] = T; break;  case 2: s[T] = M; break;  case 3: s[l] = M; break;
                case 4: s[M] = X; break;  case 6: s[T] = X; break;  case 7: s[l] = X; break;
                case 8: s[X] = l; break;  case 9: s[X] = T; break;  case 11: s[X] = M; break;
                case 12: s[M] = l; break; case 13: s[M] = T; break; case 14: s[T] = l; break;
                case 5: s[l] = T; s[M] = X; break;
                case 10: s[T] = M; s[X] = l; break;
            }
            starts[count++] = W == 1 || W == 3 || W == 7 || W == 5 ? l : W == 2 || W == 6 || W == 14 || W == 10 ? T : W == 4 || W == 12 || W == 13 ? M : X;
            if (W == 5) starts[count++] = M;
            if (W == 10) starts[count++] = X;
            }
        }
        uint64_t *t = up; up = down; down = t;
    }
    if (ptCap < K * 8) { free(pts); ptCap = K * 8; pts = malloc((size_t)ptCap * sizeof(double)); }
    static double *tmp; static int tmpCap;
    if (tmpCap < K * 4 + 4) { free(tmp); tmpCap = K * 4 + 4; tmp = malloc((size_t)tmpCap * sizeof(double)); }
    for (int i = 0; i < count; i++) {
        int S = starts[i];
        if (s[S] < 0) continue;
        double *m = pts + used;
        int n = 0;
        for (int W = S; W >= 0 && s[W] >= 0;) {
            int T = W >> 1, M = W & 1;
            double X = e[T], B = e[M ? T + GW : T + 1], f = clampd((level - X) / (B - X), 0, 1);
            int t = T % GW, Q = T / GW;
            m[n * 2] = ox + (t + (M ? 0 : f)) * cell; m[n * 2 + 1] = oy + (Q + (M ? f : 0)) * cell; n++;
            int next = s[W]; s[W] = -1; W = next;
        }
        if (n < 6 || loopCount == 64) continue;
        for (int w = 0; w < smoothings; w++) {
            double *restrict q = tmp + 2; // with one point more on either side
            memcpy(q, m, (size_t)n * 16); memcpy(tmp, m + n * 2 - 2, 16); memcpy(q + n * 2, m, 16);
            for (int i = 0; i < n * 2; i++) m[i] = (q[i - 2] + 2 * q[i] + q[i + 2]) / 4;
        }
        loops[loopCount++] = (Loop){ m, n };
        used += n * 2;
    }
}

// Outlines are kept until they are drawn.
typedef struct { double *p; int cap, used, n; int len[64]; } Shape;
static Shape outer, inner;
static void keep(Shape *s) {
    int total = 0;
    for (int i = 0; i < loopCount; i++) total += loops[i].n * 2;
    if (total > s->cap) { s->cap = total * 2; s->p = realloc(s->p, (size_t)s->cap * sizeof(double)); }
    s->n = loopCount; s->used = 0;
    for (int i = 0; i < loopCount; i++) { memcpy(s->p + s->used, loops[i].p, (size_t)loops[i].n * 16); s->len[i] = loops[i].n; s->used += loops[i].n * 2; }
}

// ---------- Rim lines ----------
static double *rimPts; static int rimCap, rimUsed, rimN, rimLen[256];
static void rimPoint(double x, double y) {
    if (rimUsed + 2 > rimCap) { rimCap = rimCap * 2 + 1024; rimPts = realloc(rimPts, (size_t)rimCap * sizeof(double)); }
    rimPts[rimUsed++] = x; rimPts[rimUsed++] = y;
}
typedef double d2 __attribute__((ext_vector_type(2)));
typedef long l2 __attribute__((ext_vector_type(2)));
typedef struct { int n; d2 v[MAXE / 2 + 1][10]; } Near; // two ellipsoids at a time: x y reach2 ixx ixy iyy depth slx sly thick
static void gather(Near *q, int mask) { // the ellipsoids that count, within reach of the current loops
    double x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (int l = 0; l < loopCount; l++) for (int i = 0; i < loops[l].n; i++) {
        double x = loops[l].p[i * 2], y = loops[l].p[i * 2 + 1];
        x0 = fmin(x0, x); x1 = fmax(x1, x); y0 = fmin(y0, y); y1 = fmax(y1, y);
    }
    q->n = 0;
    for (int k = 0; k < rig.n; k++) {
        if ((mask >> cat_part[k]) & 1) continue;
        double dx = fmax(0, fmax(x0 - 1 - ex[k], ex[k] - x1 - 1)), dy = fmax(0, fmax(y0 - 1 - ey[k], ey[k] - y1 - 1));
        if (dx * dx + dy * dy > reach2[k]) continue;
        const double all[10] = { ex[k], ey[k], reach2[k], ixx[k], ixy[k], iyy[k], ed[k], slx[k], sly[k], thick[k] };
        for (int i = 0; i < 10; i++) { if (q->n & 1) q->v[q->n / 2][i].y = all[i]; else q->v[q->n / 2][i] = (d2){ all[i], i == 2 ? -1 : 0 }; }
        q->n++;
    }
}
static inline double nearer(double F, int k, double x, double y) { // hq
    double A = x - ex[k], i = y - ey[k];
    if (A * A + i * i > reach2[k]) return F;
    double h = 1 - (A * A * ixx[k] + 2 * A * i * ixy[k] + i * i * iyy[k]);
    return h <= 0 ? F : fmax(F, ed[k] + slx[k] * A + sly[k] * i + sqrt(h * thick[k]));
}
static double depth(const Near *q, double x, double y) {
    const d2 none = -1e9, zero = 0;
    d2 F = none;
    for (int k = 0; k < (q->n + 1) / 2; k++) {
        const d2 *e = q->v[k], A = x - e[0], i = y - e[1], h = 1 - (A * A * e[3] + 2 * A * i * e[4] + i * i * e[5]);
        const l2 in = (A * A + i * i <= e[2]) & (h > zero);
        const d2 g = e[6] + e[7] * A + e[8] * i + __builtin_elementwise_sqrt(__builtin_elementwise_max(h, zero) * e[9]);
        F = __builtin_elementwise_max(F, (d2)(((l2)g & in) | ((l2)none & ~in)));
    }
    return fmax(F.x, F.y);
}
double cat_depth(double x, double y, int mask) {
    double F = -1e9;
    for (int k = 0; k < rig.n; k++) if (!((mask >> cat_part[k]) & 1)) F = nearer(F, k, x, y);
    return F;
}
static void spread(float *restrict W, float *restrict tmp, int m, int b, int mode) { // 0 max, 1 min, 2 mean, over a closed line
    float *restrict t = tmp + b; // with b values more on either side
    memcpy(t, W, (size_t)m * 4);
    for (int i = 1; i <= b; i++) { t[-i] = t[m - i]; t[m - 1 + i] = t[i - 1]; }
    if (mode == 2) {
        const double n = 2 * b + 1;
        for (int p = 0; p < m; p++) { double J = 0; for (int u = -b; u <= b; u++) J += t[p + u]; W[p] = (float)(J / n); }
    } else if (mode) { for (int u = -b; u <= b; u++) for (int p = 0; p < m; p++) { float v = t[p + u]; W[p] = v < W[p] ? v : W[p]; } }
    else for (int u = -b; u <= b; u++) for (int p = 0; p < m; p++) { float v = t[p + u]; W[p] = v > W[p] ? v : W[p]; }
}
static void rims(const Chain *q, int nq, double scale) { // zq
    double F = fmax(0.85, 1 / scale);
    rimUsed = rimN = 0;
    static float *buf; static int bufCap;
    for (int c = 0; c < nq; c++) {
        Chain K = q[c];
        if (!K.rim) continue;
        int i = 1 << K.part, mask = K.rim == 1 ? i : K.rim == 2 ? i | 1 << EARL | 1 << EARR : i | 1 << SKULL;
        double g = K.rim == 3 ? 5 : K.rim == 2 ? 0.8 : 0.6, E = K.rim == 3 ? 14 : K.rim == 2 ? 5 : 3.6;
        double tx = rig.tip[K.part == EARR][0], ty = rig.tip[K.part == EARR][1];
        contours(field[K.part], 0, 3, around(K.part));
        Near near;
        gather(&near, mask);
        for (int l = 0; l < loopCount; l++) {
            const double *G = loops[l].p;
            int m = loops[l].n, any = 0;
            if (m * 4 + 64 > bufCap) { bufCap = m * 8 + 64; free(buf); buf = malloc((size_t)bufCap * 4); }
            float *W = buf, *T = buf + m, *M = buf + 2 * m, *tmp = buf + 3 * m;
            for (int Q = 0; Q < m; Q++) {
                int a = Q < 2 ? Q - 2 + m : Q - 2, p = Q + 2 < m ? Q + 2 : Q + 2 - m;
                double J = G[p * 2] - G[a * 2], u = G[p * 2 + 1] - G[a * 2 + 1], D = sqrt(J * J + u * u);
                if (D == 0) D = 1;
                T[Q] = (float)(u / D); M[Q] = (float)(-J / D); W[Q] = 0;
                double U = G[Q * 2], k = G[Q * 2 + 1], N = 0, v = 0;
                double oA = -skin[(int)clampd(floor((k - oy) / cell + 0.5), 0, GH - 1) * GW + (int)clampd(floor((U - ox) / cell + 0.5), 0, GW - 1)];
                if (oA <= 0.8) continue; // its factor below would be zero
                double O = depth(&near, U + T[Q] * 0.6, k + M[Q] * 0.6);
                if (O <= -1e8) continue; // nothing behind: no line
                for (int t = K.a; t <= K.b; t++) {
                    double qA = U - ex[t], AA = k - ey[t], s = sqrt(qA * qA + AA * AA) - mean[t];
                    if (s > 12) continue;
                    double R = s > 0 ? exp(-s / 1.5) : 1;
                    N += R * (ed[t] + slx[t] * qA + sly[t] * AA); v += R;
                }
                if (v < 1e-9) continue;
                N /= v;
                if (O < N + 0.4) {
                    W[Q] = (float)(smooth(N - O, g, E) * smooth(oA, 0.8, 2.6) * (K.rim == 3 ? 1 - smooth(hypot(U - tx, k - ty), 7, 15) : 1));
                    if (W[Q] > 0) any = 1;
                }
            }
            if (!any) continue;
            int b = imax(1, (int)floor(2.6 / cell + 0.5));
            spread(W, tmp, m, b, 0); spread(W, tmp, m, b, 1); spread(W, tmp, m, b, 1); spread(W, tmp, m, b, 0);
            spread(W, tmp, m, b, 2); spread(W, tmp, m, b, 2);
            int t = 0;
            while (t < m && W[t] > 0.04) t++;
            if (t == m) t = 0;
            for (int Q = 0; Q < m;) {
                if (W[(t + Q) % m] <= 0.04) { Q++; continue; }
                int e = Q; double p = 0, J = 0;
                for (; e < m && W[(t + e) % m] > 0.04; e++) {
                    int u = (t + e) % m, D = (u + 1) % m;
                    p += hypot(G[D * 2] - G[u * 2], G[D * 2 + 1] - G[u * 2 + 1]); J = fmax(J, W[u]);
                }
                if (p > 9 && J > 0.45 && rimN < 256) {
                    for (int u = Q; u < e; u++) { int D = (t + u) % m; rimPoint(G[D * 2], G[D * 2 + 1]); }
                    for (int u = e - 1; u >= Q; u--) { int D = (t + u) % m; double w = W[D] * F; rimPoint(G[D * 2] - T[D] * w, G[D * 2 + 1] - M[D] * w); }
                    rimLen[rimN++] = 2 * (e - Q);
                }
                Q = e;
            }
        }
    }
}

void cat_body_prepare(void) { // bq, bA, Pq, zq
    tables();
    int Z = rig.n, step = rig.step;
    double scale = rig.scale;
    float cc[DIRS], ss[DIRS], c2[DIRS], cs[DIRS], s2[DIRS];
    int dirs = DIRS / step;
    for (int d = 0; d < dirs; d++) { double c = dc[d * step], n = ds[d * step]; cc[d] = (float)c; ss[d] = (float)n; c2[d] = (float)(c * c); cs[d] = (float)(2 * c * n); s2[d] = (float)(n * n); }
    for (int r = 0; r < Z; r++) {
        float x = (float)ex[r], y = (float)ey[r], a = (float)sxx[r], b = (float)sxy[r], c = (float)syy[r];
        for (int d = 0; d < dirs; d++) sup[r][d] = x * cc[d] + y * ss[d] + sqrtf(a * c2[d] + b * cs[d] + c * s2[d]);
    }
    grid(scale);
    int K = GW * GH, seen[PARTS] = { 0 };
    const Chain *q = rig.chain; const int nq = rig.chains;
    for (int i = 0; i < PARTS; i++) { static const float thirty[4] = { 30, 30, 30, 30 }; memset_pattern16(field[i], thirty, (size_t)K * 4); }
    for (int c = 0; c < nq; c++) {
        Chain t = q[c];
        seen[t.part] = 1;
        int M = imax(t.b, t.a + 1), p = t.rim == 1 && t.part != TAIL;
        for (int J = t.a; J < M; J++) capsule(field[t.part], J, imin(J + 1, t.b), step, p && J == M - 1 ? 2.5f : 0, 0);
    }
    double i = rig.rootY, h = rig.up, g = (1 - smooth(rig.pelvisY - i, 17, 24)) * (1 - smooth(fabs(rig.roll), 0.2, 0.6));
    if (g > 0.02) {
        int leg[4], n = 0; double up[4];
        for (int c = 0; c < nq && n < 4; c++) if (q[c].rim == 1 && q[c].part != TAIL) { leg[n] = q[c].b; up[n++] = fmax(0, elev[q[c].b] - i - 5); }
        for (int Q = 0; Q < n; Q++) {
            for (int M = Q + 1; M < n; M++) capsule(field[BODY], leg[Q], leg[M], step, 0, 14 * (1 - g) + 1.2 * fmax(up[Q], up[M]));
            if (Q < 2 && h > 0.05) capsule(field[BODY], rig.chestAt, leg[Q], step, 0, 14 * (1 - g * h) + 1.2 * up[Q]);
        }
    }
    float E = (float)(0.5 + 4.5 * (1 - g)), soft = 2 /* earMelt */;
#define TIMES(t) ((int)floor(2 * (t) * (t) / (cell * cell) + 0.5))
    for (int t = 1; t <= 4; t++) if (seen[t]) blur(field[t], TIMES(1.1), around(t));
    const float *restrict S = field[BODY], *restrict W = field[SKULL], *restrict T = field[EARL], *restrict R = field[EARR], *restrict X = field[TAIL];
    const float *restrict a = field[1], *restrict b = field[2], *restrict c = field[3], *restrict d = field[4];
    float *restrict Y = skin;
#define LOW(u, v) ((u) < (v) ? (u) : (v))
    for (int t = 0; t < K; t++) {
        float Q = S[t], M = melt(Q, W[t], 4), j;
        j = melt(Q, a[t], E); M = LOW(j, M); j = melt(Q, b[t], E); M = LOW(j, M);
        j = melt(Q, c[t], E); M = LOW(j, M); j = melt(Q, d[t], E); M = LOW(j, M);
        j = melt(W[t], LOW(T[t], R[t]), soft);
        Y[t] = LOW(M, j);
    }
    memcpy(plain, skin, (size_t)K * 4);
    Box all = { 0, 0, GW - 1, GH - 1 };
    blur(skin, TIMES(1.7), all);
    for (int e = 0; e < 2; e++) { // keep the ear tips crisp
        double tx = rig.tip[e][0], ty = rig.tip[e][1], ux = rig.tip[1 - e][0], uy = rig.tip[1 - e][1];
        for (int y = imax(0, (int)floor((ty - 12 - oy) / cell)); y <= imin(GH - 1, (int)ceil((ty + 12 - oy) / cell)); y++)
            for (int x = imax(0, (int)floor((tx - 12 - ox) / cell)); x <= imin(GW - 1, (int)ceil((tx + 12 - ox) / cell)); x++) {
                double p = ox + x * cell, J = oy + y * cell, u = (p - tx) * (p - tx) + (J - ty) * (J - ty), D = (p - ux) * (p - ux) + (J - uy) * (J - uy);
                if (u >= 144 || D < u || (D == u && e)) continue;
                int o = y * GW + x;
                skin[o] = (float)(plain[o] + (skin[o] - plain[o]) * smooth(sqrt(u), 4, 12));
            }
    }
    for (int t = 0; t < K; t++) Y[t] = melt(Y[t], X[t], 5);
    blur(skin, 1, all);
    contours(skin, 3.1, 6, all); keep(&outer);
    contours(skin, 0, 1, all); keep(&inner);
    rims(q, nq, scale);
}

// ---------- Filling with exact area coverage ----------
static float *area; static int areaCap, AW, AH, AX, AY;
static int rowLo[8192], rowHi[8192];
static uint64_t *marked; static int markCap, MW; // one bit per pixel that an edge touched

static inline void line(float x0, float y0, float x1, float y1) {
    if (y0 == y1) return;
    float dir = 1;
    if (y0 > y1) { float t = x0; x0 = x1; x1 = t; t = y0; y0 = y1; y1 = t; dir = -1; }
    if (y1 <= 0 || y0 >= AH) return;
    float k = (x1 - x0) / (y1 - y0), x = x0;
    if (y0 < 0) { x -= y0 * k; y0 = 0; }
    int last = imin(AH, (int)ceilf(y1));
    for (int y = (int)y0; y < last; y++) {
        float *a = area + y * AW;
        float dy = fminf(y + 1, y1) - fmaxf(y, y0), next = x + k * dy, d = dy * dir;
        float l = fmaxf(0, fminf(AW - 3, fminf(x, next))), r = fmaxf(0, fminf(AW - 3, fmaxf(x, next)));
        int i = (int)l, j = (int)ceilf(r);
        if (i < rowLo[y]) rowLo[y] = i;
        if (j + 1 > rowHi[y]) rowHi[y] = j + 1;
        uint64_t *bit = marked + y * MW;
        for (int q = i; q <= imax(j, i + 1); q++) bit[q >> 6] |= 1ull << (q & 63);
        if (j <= i + 1) { float m = 0.5f * (l + r) - i; a[i] += d - d * m; a[i + 1] += d * m; }
        else {
            float s = 1 / (r - l), f = l - i, a0 = 0.5f * s * (1 - f) * (1 - f), g = r - j + 1, am = 0.5f * s * g * g;
            a[i] += d * a0;
            if (j == i + 2) a[i + 1] += d * (1 - a0 - am);
            else {
                float a1 = s * (1.5f - f);
                a[i + 1] += d * (a1 - a0);
                for (int q = i + 2; q < j - 1; q++) a[q] += d * s;
                a[j - 1] += d * (1 - (a1 + (j - i - 3) * s) - am);
            }
            a[j] += d * am;
        }
        x = next;
    }
}

static void fill(const CatTarget *t, const Shape *s, uint32_t color) {
    AW = t->w + 4; AH = imin(t->h, 8192); AX = AY = 0;
    if (AW * AH > areaCap) { free(area); areaCap = AW * AH; area = calloc((size_t)areaCap, 4); }
    MW = AW / 64 + 1;
    if (MW * AH > markCap) { free(marked); markCap = MW * AH; marked = calloc((size_t)markCap, 8); }
    for (int y = 0; y < AH; y++) { rowLo[y] = AW; rowHi[y] = 0; }
    float k = (float)t->scale, X = (float)t->tx, Y = (float)t->ty;
    const double *p = s->p;
    for (int c = 0; c < s->n; c++) {
        int n = s->len[c];
        float qx = (float)p[n * 2 - 2] * k + X, qy = (float)p[n * 2 - 1] * k + Y, cx = (float)p[0] * k + X, cy = (float)p[1] * k + Y;
        float ax = (qx + cx) / 2, ay = (qy + cy) / 2;
        for (int i = 0; i < n; i++) { // quadratic curves through the midpoints, as in Xq
            int j = i + 1 == n ? 0 : i + 1;
            float nx = (float)p[j * 2] * k + X, ny = (float)p[j * 2 + 1] * k + Y, bx = (cx + nx) / 2, by = (cy + ny) / 2;
            float bend = fabsf(ax - 2 * cx + bx) + fabsf(ay - 2 * cy + by);
            int parts = bend < 0.08f ? 1 : bend < 0.32f ? 2 : imin(16, 1 + (int)sqrtf(bend * 12));
            float lx = ax, ly = ay;
            for (int u = 1; u <= parts; u++) {
                float w = (float)u / parts, v = 1 - w, ex_ = v * v * ax + 2 * v * w * cx + w * w * bx, ey_ = v * v * ay + 2 * v * w * cy + w * w * by;
                line(lx, ly, ex_, ey_);
                lx = ex_; ly = ey_;
            }
            ax = bx; ay = by; cx = nx; cy = ny;
        }
        p += n * 2;
    }
    int any = 0, left = t->w, right = 0, first = 0x7fffffff, last = 0;
    uint32_t B = color & 255, G = color >> 8 & 255, R = color >> 16 & 255;
    for (int y = 0; y < AH; y++) {
        if (rowHi[y] <= rowLo[y]) continue;
        float *a = area + y * AW, sum = 0;
        uint32_t *d = (uint32_t *)(t->px + y * t->stride);
        int end = imin(rowHi[y] + 1, AW);
        any = 1;
        left = imin(left, rowLo[y]); right = imax(right, end); first = imin(first, y); last = y;
        uint64_t *bit = marked + y * MW;
        for (int x = rowLo[y]; x < end; x++) {
            if (!(bit[x >> 6] >> (x & 63) & 1)) { // the coverage stays the same up to the next touched pixel
                int w = x >> 6; uint64_t m = bit[w] >> (x & 63) << (x & 63);
                while (!m && ++w < MW) m = bit[w];
                int stop = imin(m ? w * 64 + __builtin_ctzll(m) : end, imin(end, t->w));
                float c = fabsf(sum);
                if (c > 0.998f || c < 0.0019f) {
                    if (c > 0.5f) for (int i = x; i < stop; i++) d[i] = 0xff000000 | color;
                    x = imax(x, stop - 1);
                    continue;
                }
            }
            float v = a[x];
            if (v != 0) { sum += v; a[x] = 0; }
            if (x >= t->w) continue;
            float cov = fabsf(sum);
            if (cov > 0.998f) { d[x] = 0xff000000 | color; continue; }
            uint32_t m = (uint32_t)(cov * 255 + 0.5f), o = d[x], q = 255 - m;
            if (!m) continue;
#define MIX(c, s) ({ uint32_t _v = (c) * m + (o >> (s) & 255) * q + 127; (_v + (_v >> 8) + 1) >> 8; })
            d[x] = MIX(B, 0) | MIX(G, 8) << 8 | MIX(R, 16) << 16 | MIX(255u, 24) << 24;
        }
    }
    if (any) memset(marked + first * MW, 0, (size_t)((last - first + 1) * MW) * 8);
    if (any) cat_touch(t, imax(0, left), first, imin(t->w, right), last + 1);
}

void cat_body_draw(const CatTarget *t) { fill(t, &outer, 0xF6F6F3); fill(t, &inner, 0x050505); }

void cat_rim_draw(CGContextRef g, const CatTarget *t) {
    const double *p = rimPts;
    if (!rimN) return;
    CGContextBeginPath(g);
    for (int i = 0; i < rimN; i++) {
        for (int k = 0; k < rimLen[i]; k++, p += 2) {
            double x = p[0] * t->scale + t->tx, y = p[1] * t->scale + t->ty;
            if (k) CGContextAddLineToPoint(g, x, y); else CGContextMoveToPoint(g, x, y);
        }
        CGContextClosePath(g);
    }
    CGContextFillPath(g);
}
