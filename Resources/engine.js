// Cat engine (pose, rig, clips, controller).
// Copyright (c) 2026 luxontw.
(function (JA) {
    const Rq = Math.PI / 180,
      nV = () => ({
        root: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, pivotY: 0, squash: 1 },
        pelvis: { x: 0, y: 25, z: -15, roll: 0 },
        chest: { x: 0, y: 27, z: 13, roll: 0 },
        head: { x: 0, y: 50, z: 22, yaw: 0, pitch: 0, roll: 0 },
        earL: { pitch: 0, splay: 0 },
        earR: { pitch: 0, splay: 0 },
        legFL: { x: 10, y: 0, z: 17, curl: 0 },
        legFR: { x: -10, y: 0, z: 17, curl: 0 },
        legBL: { x: 10, y: 0, z: -17, curl: 0 },
        legBR: { x: -10, y: 0, z: -17, curl: 0 },
        tail: { lift: 35 * Rq, side: 0, curlUp: 40 * Rq, curlSide: 0, wave: 0, phase: 0, ground: 1 },
        eyes: { open: 1, lookX: 0, lookY: 0, happy: 0, dizzy: 0, phase: 0 },
        mouth: { open: 0 },
        spinner: { alpha: 0, phase: 0 },
        shadow: { alpha: 1, scale: 1 },
        fx: { zzz: 0, hearts: 0, stars: 0, impactL: 0, impactR: 0, purr: 0, meow: 0, loud: 1, boil: 0, phase: 0 },
      }),
      B = new Set(["root.yaw", "root.roll", "root.pitch", "head.yaw", "tail.phase"]),
      $ = (Vq, gA) => {
        for (const eA in gA) Vq[eA] && Object.assign(Vq[eA], gA[eA]);
        return Vq;
      },
      z = (Vq) => $(nV(), Vq || {}),
      aA = (Vq) => Math.atan2(Math.sin(Vq), Math.cos(Vq)),
      rq = (Vq, gA, eA) => {
        const vA = {};
        for (const uA in Vq) {
          vA[uA] = {};
          for (const NA in Vq[uA]) {
            const HA = Vq[uA][NA],
              Uq = gA[uA][NA];
            vA[uA][NA] = B.has(uA + "." + NA) ? HA + aA(Uq - HA) * eA : HA + (Uq - HA) * eA;
          }
        }
        return vA;
      };
    ((JA.CatPose = { rest: nV, make: z, merge: $, lerp: rq, wrap: aA, DEG: Rq }), typeof module < "u" && (module.exports = JA.CatPose));
})(globalThis);
(function (JA) {
      "use strict";
      const Rq = { elev: 22, head: 0.8, headPull: 0.85 },
        nV = (Rq.elev * Math.PI) / 180,
        B = Math.sin(nV),
        $ = Math.cos(nV),
        { sin: z, cos: aA, sqrt: rq, abs: Vq, min: gA, max: eA, PI: vA, hypot: uA, atan2: NA } = Math,
        HA = vA * 2,
        Uq = { ink: "#050505", sticker: "#F6F6F3", rim: "#414141", amber: "#EAB73C", grey: "#8d8d8d", shadow: "0,0,0" },
        Iq = {
          skull: [26, 20, 21.5],
          thigh: 11.5,
          shin: 11,
          upper: 10.5,
          fore: 10.5,
          tailN: 12,
          tailLen: 52,
          tailR0: 4.5,
          tailR1: 1.7,
          outline: 3.1,
          eyeAz: 0.485,
          eyeEl: 0.12,
          eyeR: 5.6,
          eyeW: 1.5,
          spinEl: 0.99,
          spinR: 7.4,
          spokeL: 5.4,
          spokeW: 3.5,
        },
        QV = {
          black: {
            label: "Black cat",
            fur: Uq.ink,
            rim: Uq.rim,
            eye: Uq.amber,
            lid: Uq.amber,
            pupil: null,
            spin: [
              [255, 255, 255],
              [62, 62, 62],
            ],
            stripe: null,
            mouth: "#A32A38",
          },
          orange: {
            label: "Orange striped cat",
            fur: "#EE8E35",
            rim: "#B4520F",
            eye: "#FFF3D6",
            lid: "#4A1F06",
            pupil: "#1D0D04",
            spin: [
              [255, 255, 255],
              [190, 92, 20],
            ],
            stripe: "#C55F14",
            mouth: "#6B1420",
          },
        },
        mq = {
          dim: Iq,
          head: Rq.head,
          headPull: Rq.headPull,
          scale: 1,
          body: {
            pelvis: [14.8, 19],
            mid: [14.4, 19],
            chest: [14.6, 16.4],
            neck: [10.6, 12.6],
            front: [7.4, 6.4],
            back: [
              [8.6, 12],
              [7.2, 9.5],
            ],
            paw: 5.1,
            foot: [4.5, 7, 5.2],
          },
          earMelt: 2,
          word: "MEOW",
          eyes: !0,
          mouth: !0,
        },
        wV = { cat: mq };
      let Jq = "black",
        jA = QV.black,
        iq = mq,
        OA = Iq;
      function Eq(e) {
        ((jA = QV[e] || QV[Jq]), (iq = wV[jA.animal || "cat"]), (OA = iq.dim));
      }
      function XA(e, r) {
        const y = (wV[e] = Object.assign({}, mq, r, { dim: Object.assign({}, Iq, r.dim), body: Object.assign({}, mq.body, r.body) }));
        for (const F in r.coats) QV[F] = Object.assign({ animal: e, stripe: null }, r.coats[F]);
        return y;
      }
      const tq = (e, r, y) => (e < r ? r : e > y ? y : e),
        DA = (e, r, y) => {
          const F = tq((e - r) / (y - r), 0, 1);
          return F * F * (3 - 2 * F);
        },
        Bq = (e, r, y) => e + (r - e) * y,
        dA = (e, r, y) => ({ x: e, y: r, z: y }),
        yq = (e, r, y = 1) => dA(e.x + r.x * y, e.y + r.y * y, e.z + r.z * y),
        pA = (e, r) => dA(e.x - r.x, e.y - r.y, e.z - r.z),
        Wq = (e, r) => e.x * r.x + e.y * r.y + e.z * r.z,
        EV = (e) => uA(e.x, e.y, e.z),
        Fq = (e, r) => {
          const y = EV(e);
          return y > 1e-6 ? dA(e.x / y, e.y / y, e.z / y) : r || dA(0, 0, 1);
        },
        Oq = (e, r, y) => dA(Bq(e.x, r.x, y), Bq(e.y, r.y, y), Bq(e.z, r.z, y)),
        hV = (e, r) => dA(e.y * r.z - e.z * r.y, e.z * r.x - e.x * r.z, e.x * r.y - e.y * r.x),
        VV = (e, r, y, F) => {
          const K = 1 - F,
            A = K * K,
            i = 2 * K * F,
            h = F * F;
          return dA(e.x * A + r.x * i + y.x * h, e.y * A + r.y * i + y.y * h, e.z * A + r.z * i + y.z * h);
        },
        lV = (e, r, y) => {
          const F = aA(y),
            K = z(y),
            A = Wq(e, r) * (1 - F),
            i = hV(r, e);
          return dA(e.x * F + i.x * K + r.x * A, e.y * F + i.y * K + r.y * A, e.z * F + i.z * K + r.z * A);
        },
        dq = (e) => ({ x: e.x, y: e.z * B - e.y * $, depth: e.z * $ + e.y * B });
      function aq(e) {
        const r = tq(e.squash == null ? 1 : e.squash, 0.4, 2),
          y = 1 / rq(r),
          F = e.pivotY || 0,
          K = aA(e.yaw),
          A = z(e.yaw),
          i = aA(e.pitch),
          h = z(e.pitch),
          g = aA(e.roll),
          E = z(e.roll),
          S = (m, W, T) => {
            const MA = m * g - W * E,
              X = m * E + W * g,
              b = X * i - T * h,
              _ = X * h + T * i;
            return dA(MA * K + _ * A, b, -MA * A + _ * K);
          },
          G = {
            lift: 0,
            kx: y,
            sq: r,
            dir: (m) => S(m.x, m.y, m.z),
            vec: (m) => S(m.x * y, m.y * r, m.z * y),
            pt: (m) => {
              const W = S(m.x * y, m.y * r - F, m.z * y);
              return dA(W.x + e.x, W.y + F + e.y + G.lift, W.z + e.z);
            },
          };
        return G;
      }
      function YV(e, r, y, F, K) {
        let A = pA(r, e),
          i = EV(A);
        const h = (y + F) * 0.985;
        let g = r;
        if (i > h) {
          const T = gA(i / h, 1.7);
          ((y *= T), (F *= T), i > h * 1.7 && ((g = yq(e, A, (h * 1.7) / i)), (A = pA(g, e)), (i = h * 1.7)));
        }
        const E = Fq(A, dA(0, -1, 0)),
          S = eA(i, Vq(y - F) + 0.5);
        let G = yq(K, E, -Wq(K, E));
        (EV(G) < 0.05 && (G = yq(dA(0, 1, 0), E, -E.y)), (G = Fq(G, dA(0, 1, 0))));
        const m = tq((y * y - F * F + S * S) / (2 * S), -y, y),
          W = rq(eA(0, y * y - m * m));
        return { knee: yq(yq(e, E, m), G, W), paw: g };
      }
      function fA(e) {
        const r = e,
          y = aq(r.root),
          F = dA(r.pelvis.x, r.pelvis.y, r.pelvis.z),
          K = dA(r.chest.x, r.chest.y, r.chest.z),
          A = pA(K, F),
          i = Fq(A),
          h = EV(A),
          g = DA(i.y, 0.05, 0.85),
          E = Fq(dA(A.x, 0, eA(A.z, -6) + 9 + 6 * g)),
          S = dA(E.z, 0, -E.x),
          G = (nq, xA, uq, PA, Cq, Dq) => {
            const Nq = aA(Dq),
              RV = z(Dq),
              kV = xA * uq,
              UV = -PA,
              FV = kV * Nq - UV * RV,
              GV = kV * RV + UV * Nq;
            return yq(yq(dA(nq.x, nq.y + GV, nq.z), S, FV), E, Cq);
          };
        let m = dA(-E.x * g, 1 - g, -E.z * g);
        m = Fq(yq(m, i, -Wq(m, i)), dA(0, 1, 0));
        const W = tq(1.5 + (28 - h) * 0.35, -2, 7),
          T = yq(Oq(F, K, 0.5), m, W),
          MA = 8 - gA(y.pt(F).y - r.root.y, y.pt(K).y - r.root.y);
        y.lift = eA(0, MA);
        const X = r.head,
          b = aA(X.yaw),
          _ = z(X.yaw),
          t = aA(X.pitch),
          Q = z(X.pitch),
          M = aA(X.roll),
          p = z(X.roll),
          J = (nq, xA, uq) => {
            const PA = nq * M - xA * p,
              Cq = nq * p + xA * M,
              Dq = Cq * t - uq * Q,
              Nq = Cq * Q + uq * t;
            return dA(PA * b + Nq * _, Dq, -PA * _ + Nq * b);
          },
          u = iq.head,
          D = y.vec(J(u, 0, 0)),
          U = y.vec(J(0, u, 0)),
          k = y.vec(J(0, 0, u)),
          N = y.pt(Oq(K, dA(X.x, X.y, X.z), iq.headPull)),
          v = OA.skull,
          O = uA(D.y * v[0], U.y * v[1], k.y * v[2]);
        N.y += eA(0, O - (N.y - r.root.y));
        const oA = (nq, xA, uq) =>
            dA(N.x + D.x * nq + U.x * xA + k.x * uq, N.y + D.y * nq + U.y * xA + k.y * uq, N.z + D.z * nq + U.z * xA + k.z * uq),
          tA = {},
          qA = (nq, xA, uq, PA) => {
            const Cq = uq ? G(K, xA, 8.6, 5 + 1 * g, 1 + 9.5 * g, r.chest.roll || 0) : G(F, xA, 9.2 + 2 * g, 5 - 4 * g, 2.5 * g, r.pelvis.roll || 0),
              Dq = DA(PA.y, 4, 16),
              Nq = tq(PA.curl || 0, 0, 1),
              RV = Fq(yq(dA(0.1 * xA, 0, 1), E, 0.6)),
              kV = dA(PA.x, PA.y + 4.6, PA.z),
              UV = Fq(pA(kV, Cq), dA(0, -1, 0)),
              FV = hV(UV, S),
              GV = uq ? -1 : 1,
              dV = yq(yq(dA(FV.x * GV, FV.y * GV, FV.z * GV), uq ? dA(0, 1, 0) : E, 0.7 * GV * Wq(UV, S) ** 2), S, 0.28 * xA),
              KV = uq ? YV(Cq, kV, OA.upper, OA.fore, dV) : YV(Cq, kV, OA.thigh, OA.shin, dV),
              LV = Fq(yq(Fq(pA(KV.paw, KV.knee), dA(0, -1, 0)), E, uq ? 0.9 : 0));
            let fV = Fq(Oq(RV, LV, Dq * 0.85), RV);
            fV = Fq(Oq(fV, dA(0, -1, -0.25), Nq * 0.8), RV);
            const TV = yq(KV.paw, fV, 1.8);
            ((TV.y -= 0.2),
              (tA[nq] = {
                hip: y.pt(Cq),
                knee: y.pt(KV.knee),
                paw: y.pt(KV.paw),
                foot: y.pt(TV),
                toe: y.pt(yq(TV, fV, 6.5)),
                dir: fV,
                _side: xA,
                _front: uq,
                floor: y.pt(dA(PA.x, PA.y, PA.z)),
              }));
          };
        (qA("legFL", 1, !0, r.legFL), qA("legFR", -1, !0, r.legFR), qA("legBL", 1, !1, r.legBL), qA("legBR", -1, !1, r.legBR));
        const AA = r.tail,
          sA = OA.tailN,
          RA = OA.tailLen / sA;
        let cA = dA(-E.x * aA(AA.lift), z(AA.lift), -E.z * aA(AA.lift)),
          d = dA(E.x * z(AA.lift), aA(AA.lift), E.z * z(AA.lift));
        ((cA = lV(cA, dA(0, 1, 0), -AA.side)), (d = lV(d, dA(0, 1, 0), -AA.side)));
        let BA = yq(yq(yq(F, i, -9 - 1 * g), E, -3 - 7 * g), m, 3 * (1 - g));
        ((cA = y.dir(cA)), (d = y.dir(d)));
        const WA = [y.pt(BA)],
          x = r.root.y,
          iA = tq(AA.ground == null ? 1 : AA.ground, 0, 1),
          nA = (nq) => Bq(OA.tailR0, OA.tailR1, Math.pow(nq / sA, 0.9));
        iA && (WA[0].y = eA(WA[0].y, Bq(WA[0].y, x + nA(0), iA)));
        let SA = 0,
          cq = y.dir(dA(-E.x, 0, -E.z));
        {
          const nq = y.dir(lV(dA(-E.x, 0, -E.z), dA(0, 1, 0), -AA.side)),
            xA = uA(nq.x, nq.z);
          cq = xA > 0.05 ? { x: nq.x / xA, z: nq.z / xA } : { x: 0, z: 1 };
        }
        for (let nq = 1; nq <= sA; nq++) {
          const xA = hV(d, cA),
            uq = nq / sA,
            PA = (AA.wave || 0) * z((AA.phase || 0) - 3.6 * uq) * (0.15 + 0.85 * uq),
            Cq = (AA.curlSide || 0) / sA + (PA - SA),
            Dq = (AA.curlUp || 0) / sA;
          SA = PA;
          const Nq = Fq(yq(yq(cA, xA, -Math.tan(tq(Cq, -1.2, 1.2))), d, 0)),
            RV = yq(dA(Nq.x * aA(Dq), Nq.y * aA(Dq), Nq.z * aA(Dq)), d, z(Dq));
          ((d = Fq(yq(d, Nq, -z(Dq) / eA(0.2, aA(Dq))))), (cA = Fq(RV)), (d = Fq(yq(d, cA, -Wq(d, cA)))));
          const kV = WA[nq - 1];
          let UV = yq(kV, cA, RA);
          const FV = x + nA(nq);
          if (iA && UV.y < FV) {
            const GV = UV,
              dV = d,
              KV = gA(1, (FV - UV.y) / RA),
              LV = Bq(UV.y, FV, iA),
              fV = tq(LV - kV.y, -RA, RA),
              TV = rq(eA(0.05, RA * RA - fV * fV)),
              ZV = eA(0, 0.45 - (cA.x * cq.x + cA.z * cq.z));
            let zV = cA.x + cq.x * ZV,
              WV = cA.z + cq.z * ZV;
            const jV = uA(zV, WV);
            ((zV /= jV),
              (WV /= jV),
              (UV = dA(kV.x + zV * TV, LV, kV.z + WV * TV)),
              (cA = Fq(pA(UV, kV))),
              (d = yq(d, dA(0, 1, 0), 3 * KV * iA)),
              (d = Fq(yq(d, cA, -Wq(d, cA)), dA(0, 1, 0))),
              iA < 1 && ((UV = Oq(GV, UV, iA)), (cA = Fq(pA(UV, kV))), (d = Oq(dV, d, iA)), (d = Fq(yq(d, cA, -Wq(d, cA)), dV))));
          }
          {
            const GV = uA(cA.x, cA.z),
              dV = cq.x * (1 - GV) + cA.x,
              KV = cq.z * (1 - GV) + cA.z,
              LV = uA(dV, KV) || 1;
            cq = { x: dV / LV, z: KV / LV };
          }
          WA.push(UV);
        }
        const VA = { pelvis: y.pt(F), chest: y.pt(K), spine: y.pt(Oq(Oq(F, K, 0.5), T, 0.5)) },
          Sq = yq(K, i, 6),
          oV = dA(Sq.x, Sq.y, Sq.z),
          gV = Oq(y.pt(oV), N, 0.45),
          pV = (nq, xA) => {
            if (iq.ears) {
              const Cq = iq.ears(nq, xA, !1, gq),
                Dq = Cq[0],
                Nq = Cq[Cq.length - 1];
              return { tip: oA(Dq.x, Dq.y, Dq.z), base: oA(Nq.x, Nq.y, Nq.z) };
            }
            const uq = LA(nq, xA, 0),
              PA = LA(nq, xA, ZA.H);
            return { base: oA(PA.x, PA.y, PA.z), tip: oA(uq.x, uq.y, uq.z) };
          },
          eV = {
            root: dA(r.root.x, r.root.y, r.root.z),
            pelvis: VA.pelvis,
            spine: VA.spine,
            chest: VA.chest,
            neck: gV,
            head: N,
            earL: pV(1, r.earL),
            earR: pV(-1, r.earR),
            legFL: tA.legFL,
            legFR: tA.legFR,
            legBL: tA.legBL,
            legBR: tA.legBR,
            tail: WA,
            headAxes: { x: D, y: U, z: k },
          };
        return (
          eV.tail.forEach((nq, xA) => {
            eV["tail" + xA] = nq;
          }),
          Object.defineProperty(eV, "_", {
            value: { F: y, mid: y.pt(T), neckCtl: y.pt(oV), back: y.dir(m), up: g, sl: h, tr: nA, hp: oA },
            enumerable: !1,
          }),
          eV
        );
      }
      const ZA = { tipX: 15.5, tipY: 41, tipZ: -2.5, H: 25 },
        eq = (e, r, y) => r * Math.pow(1 - Math.pow(1 - gA(e / 34, 1), y), 0.86),
        CA = (e) => ({ o: 1 + eq(e, 10.4, 1.9), i: 1 + eq(e, 12.5, 1.6), th: 1 + eq(e, 9.5, 1.5) });
      function LA(e, r, y) {
        const F = CA(y),
          K = DA(-y, -34, -10);
        let A = ZA.tipX + (F.o - F.i) / 2,
          i = ZA.tipY - y,
          h = ZA.tipZ + 0.06 * y;
        const g = 15,
          E = 13,
          S = -2,
          G = -(r.pitch || 0) * K,
          m = -(r.splay || 0) * K;
        let W = A - g,
          T = i - E,
          MA = h - S,
          X;
        return (
          (X = T * aA(G) - MA * z(G)),
          (MA = T * z(G) + MA * aA(G)),
          (T = X),
          (X = W * aA(m) - T * z(m)),
          (T = W * z(m) + T * aA(m)),
          (W = X),
          { x: e * (g + W), y: E + T, z: S + MA, hw: (F.o + F.i) / 2, th: F.th, a: G, b: e * m }
        );
      }
      const IA = 150,
        native = JA.CatNative || null, // the same rig in C (Sources/rig.c, kernels.c), for the black cat
        UA = Float64Array,
        mA = new UA(IA),
        lq = new UA(IA),
        xq = new UA(IA),
        Mq = new UA(IA),
        vq = new UA(IA),
        pq = new UA(IA),
        oq = new UA(IA),
        Hq = new UA(IA),
        jq = new UA(IA),
        GA = new UA(IA),
        rV = new UA(IA),
        aV = new UA(IA),
        mV = new UA(IA),
        $A = new UA(IA),
        MV = new UA(IA),
        w = new UA(IA),
        H = new UA(IA),
        rA = new UA(IA),
        f = new UA(IA),
        wA = new UA(IA),
        l = new UA(IA),
        Y = new UA(IA),
        s = new UA(IA),
        o = new UA(IA),
        n = 48,
        q = new UA(n),
        V = new UA(n);
      for (let e = 0; e < n; e++) ((q[e] = aA((e / n) * HA)), (V[e] = z((e / n) * HA)));
      const c = new UA(IA * n),
        a = new UA(IA * n),
        C = new UA(IA * n),
        I = new UA(IA * n),
        L = 0.34,
        j = 0.13,
        EA = 34;
      let Z = 0,
        QA = [];
      const FA = 0,
        Qq = 5,
        lA = 6,
        _A = 7,
        P = 8;
      function Zq(e, r, y, F, K, A, i, h, g) {
        const E = Z++;
        if (g != null) {
          const M = rq(A),
            p = r.y - g;
          if (p < M) {
            const J = eA(0.3, p / M),
              u = Math.pow(J, -0.22);
            ((F *= J * u), (i *= J * u), (A *= J * J), (y *= u * u), (K *= u * u), (h *= u * u));
          }
        }
        ((o[E] = e), (Mq[E] = r.y), (mA[E] = r.x), (lq[E] = r.z * B - r.y * $), (xq[E] = r.z * $ + r.y * B));
        const S = y,
          G = K * B - F * $,
          m = h * B * B - 2 * i * B * $ + A * $ * $,
          W = K * $ + F * B,
          T = h * B * $ + i * (B * B - $ * $) - A * B * $,
          MA = h * $ * $ + 2 * i * B * $ + A * B * B;
        ((oq[E] = S), (Hq[E] = G), (jq[E] = m), (GA[E] = W), (rV[E] = T));
        const X = eA(S * m - G * G, 1e-6);
        ((aV[E] = m / X),
          (mV[E] = -G / X),
          ($A[E] = S / X),
          (MV[E] = aV[E] * W + mV[E] * T),
          (w[E] = mV[E] * W + $A[E] * T),
          (H[E] = eA(0, MA - (MV[E] * W + w[E] * T))),
          (vq[E] = eA(S, m) * 1.001 + 0.001),
          (vq[E] = S + m),
          (pq[E] = rq((S + m) / 2)));
        const b = Math.exp(-eA(0, r.y) / EA),
          _ = L * b,
          t = j * b,
          Q = EA * (1 - b);
        ((rA[E] = r.x + L * Q),
          (f[E] = r.z + j * Q),
          (wA[E] = y + 2 * _ * F + _ * _ * A),
          (l[E] = K + _ * i + t * F + _ * t * A),
          (Y[E] = h + 2 * t * i + t * t * A));
        {
          const M = (wA[E] + Y[E]) / 2,
            p = uA((wA[E] - Y[E]) / 2, l[E]);
          s[E] = rq(eA(0, e >= _A ? M + p : M - p));
        }
        return E;
      }
      function fq(e, r, y) {
        ((Z = 0), (QA = []));
        const F = e._,
          K = F.F,
          A = F.up,
          i = r.root.y,
          h = K.vec(dA(1, 0, 0)),
          g = K.vec(dA(0, 1, 0)),
          E = K.vec(dA(0, 0, 1)),
          S = [h, g, E],
          G = (qA, AA) => S[0][qA] * S[0][AA] + S[1][qA] * S[1][AA] + S[2][qA] * S[2][AA],
          m = [G("x", "x"), G("x", "y"), G("x", "z"), G("y", "y"), G("y", "z"), G("z", "z")],
          W = (qA, AA, sA, RA) => {
            const cA = sA * sA;
            return Zq(qA, AA, m[0] * cA, m[1] * cA, m[2] * cA, m[3] * cA, m[4] * cA, m[5] * cA, RA);
          },
          T = (qA, AA, sA) => QA.push({ part: qA, a: AA, b: Z - 1, rim: sA });
        let MA = 0;
        const X = (qA) => {
          T(lA, qA, MA++ ? 0 : 2);
        };
        let b = Z;
        const _ = tq(Math.pow(28 / eA(F.sl, 8), 0.25), 0.93, 1.13),
          t = iq.body,
          Q = Bq(...t.pelvis, A) * _,
          M = Bq(...t.mid, A) * _,
          p = Bq(...t.chest, A) * _,
          J = Bq(...t.neck, A),
          u = y ? 10 : 5,
          D = y ? 8 : 3;
        for (let qA = 0; qA <= u; qA++) {
          const AA = qA / u,
            sA = (1 - AA) * (1 - AA) * Q + 2 * AA * (1 - AA) * M + AA * AA * p;
          W(FA, VV(e.pelvis, F.mid, e.chest, AA), sA, i);
        }
        for (let qA = 1; qA <= D; qA++) {
          const AA = qA / D;
          W(FA, VV(e.chest, F.neckCtl, e.head, AA), Bq(p, J, rq(AA)), i);
        }
        (T(FA, b, 0),
          (F.chestAt = b + u),
          ["legFL", "legFR", "legBL", "legBR"].forEach((qA, AA) => {
            const sA = e[qA],
              RA = Oq(sA.hip, sA._front ? e.chest : e.pelvis, 0.22);
            b = Z;
            const cA = dA(
                sA.knee.x * 1.7 - (sA.hip.x + sA.paw.x) * 0.35,
                sA.knee.y * 1.7 - (sA.hip.y + sA.paw.y) * 0.35,
                sA.knee.z * 1.7 - (sA.hip.z + sA.paw.z) * 0.35,
              ),
              d = sA._front ? t.front[0] : Bq(...t.back[0], A),
              BA = sA._front ? t.front[1] : Bq(...t.back[1], A),
              WA = t.paw,
              x = y ? 8 : 4;
            for (let oV = 0; oV <= x; oV++) {
              const gV = oV / x;
              W(1 + AA, VV(RA, cA, sA.paw, gV), (1 - gV) * (1 - gV) * d + 2 * gV * (1 - gV) * BA + gV * gV * WA, i);
            }
            const iA = K.vec(sA.dir),
              nA = t.foot[0] ** 2,
              SA = t.foot[1] ** 2 - nA,
              cq = Fq(hV(dA(0, 1, 0), sA.dir), dA(1, 0, 0)),
              VA = K.vec(cq),
              Sq = t.foot[2] ** 2 - nA;
            (Zq(
              1 + AA,
              sA.foot,
              m[0] * nA + iA.x * iA.x * SA + VA.x * VA.x * Sq,
              m[1] * nA + iA.x * iA.y * SA + VA.x * VA.y * Sq,
              m[2] * nA + iA.x * iA.z * SA + VA.x * VA.z * Sq,
              m[3] * nA + iA.y * iA.y * SA + VA.y * VA.y * Sq,
              m[4] * nA + iA.y * iA.z * SA + VA.y * VA.z * Sq,
              m[5] * nA + iA.z * iA.z * SA + VA.z * VA.z * Sq,
              i,
            ),
              T(1 + AA, b, 1));
          }),
          (b = Z));
        const U = OA.tailN;
        for (let qA = 0; qA <= U; qA++)
          if ((W(Qq, e.tail[qA], F.tr(qA)), y && qA < U)) {
            const AA = e.tail[eA(0, qA - 1)],
              sA = e.tail[qA],
              RA = e.tail[qA + 1],
              cA = e.tail[gA(U, qA + 2)];
            W(
              Qq,
              dA((9 * (sA.x + RA.x) - AA.x - cA.x) / 16, (9 * (sA.y + RA.y) - AA.y - cA.y) / 16, (9 * (sA.z + RA.z) - AA.z - cA.z) / 16),
              F.tr(qA + 0.5),
            );
          }
        T(Qq, b, 1);
        const k = e.headAxes,
          N = OA.skull,
          v = k.x,
          O = k.y,
          oA = k.z,
          tA = (qA, AA, sA, RA, cA, d, BA, WA) => {
            const x = d * d,
              iA = BA * BA,
              nA = WA * WA;
            return Zq(
              qA,
              AA,
              sA.x * sA.x * x + RA.x * RA.x * iA + cA.x * cA.x * nA,
              sA.x * sA.y * x + RA.x * RA.y * iA + cA.x * cA.y * nA,
              sA.x * sA.z * x + RA.x * RA.z * iA + cA.x * cA.z * nA,
              sA.y * sA.y * x + RA.y * RA.y * iA + cA.y * cA.y * nA,
              sA.y * sA.z * x + RA.y * RA.z * iA + cA.y * cA.z * nA,
              sA.z * sA.z * x + RA.z * RA.z * iA + cA.z * cA.z * nA,
            );
          };
        if (((b = Z), tA(lA, e.head, v, O, oA, N[0], N[1], N[2]), iq.skull))
          for (const qA of iq.skull(r, gq)) {
            (X(b), (b = Z));
            for (const AA of qA) tA(lA, F.hp(AA.x, AA.y, AA.z), v, O, oA, ...AA.r);
          }
        if ((X(b), iq.lumps))
          for (const qA of iq.lumps(e, r, gq)) {
            b = Z;
            for (const AA of qA) W(FA, AA.p, AA.r, AA.free ? null : i);
            T(FA, b, 0);
          }
        [
          [_A, 1, r.earL],
          [P, -1, r.earR],
        ].forEach(([qA, AA, sA]) => {
          b = Z;
          const RA = iq.ears && iq.ears(AA, sA, y, gq),
            cA = RA ? RA.length : y ? 12 : 6;
          for (let d = 0; d < cA; d++) {
            const BA = d / (cA - 1),
              WA = ZA.H * (0.4 * BA + 0.6 * BA * BA),
              x = RA ? RA[d] : LA(AA, sA, WA),
              iA = aA(x.a),
              nA = z(x.a),
              SA = aA(x.b),
              cq = z(x.b),
              VA = (Sq, oV, gV) => {
                const pV = oV * iA - gV * nA,
                  eV = oV * nA + gV * iA,
                  nq = Sq * SA - pV * cq,
                  xA = Sq * cq + pV * SA;
                return dA(v.x * nq + O.x * xA + oA.x * eV, v.y * nq + O.y * xA + oA.y * eV, v.z * nq + O.z * xA + oA.z * eV);
              };
            tA(qA, F.hp(x.x, x.y, x.z), VA(1, 0, 0), VA(0, 1, 0), VA(0, 0, 1), x.hw, RA ? x.hh : 1 + 0.03 * WA, x.th);
          }
          (T(qA, b, 3), !(RA && iq.earLoose) && ((b = Z - 1), tA(lA, e.head, v, O, oA, N[0] * 0.995, N[1] * 0.995, N[2] * 0.995), T(qA, b, 0)));
        });
      }
      function bq(e) {
        for (let r = 0; r < Z; r++) {
          const y = oq[r],
            F = Hq[r],
            K = jq[r],
            A = mA[r],
            i = lq[r],
            h = r * n;
          for (let g = 0; g < n; g += e) {
            const E = q[g],
              S = V[g],
              G = y * E + F * S,
              m = F * E + K * S,
              W = rq(G * E + m * S);
            ((c[h + g] = A + G / W), (a[h + g] = i + m / W), (C[h + g] = A * E + i * S + W));
          }
        }
      }
      function hq(e, r, y) {
        let F = -1e9;
        for (let K = 0; K < Z; K++) {
          if ((y >> o[K]) & 1) continue;
          const A = e - mA[K],
            i = r - lq[K];
          if (A * A + i * i > vq[K]) continue;
          const h = 1 - (A * A * aV[K] + 2 * A * i * mV[K] + i * i * $A[K]);
          if (h <= 0) continue;
          const g = xq[K] + MV[K] * A + w[K] * i + rq(h * H[K]);
          g > F && (F = g);
        }
        return F;
      }
      function Aq(e, r, y) {
        const F = tq(r.shadow.alpha, 0, 1) * 0.16;
        if (F <= 0.002) return;
        const K = r.shadow.scale == null ? 1 : r.shadow.scale,
          A = y ? 11 : 8,
          i = r.root.x,
          h = r.root.z,
          g = 4;
        (e.save(), e.transform(1, 0, 0, B, 0, 0));
        for (let E = 0; E < Z; E++) {
          const S = E * n,
            G = i + (rA[E] - i) * K,
            m = h + (f[E] - h) * K,
            W = wA[E] * K * K,
            T = l[E] * K * K,
            MA = Y[E] * K * K;
          for (let X = 0; X < n; X += g) {
            const b = q[X],
              _ = V[X],
              t = W * b + T * _,
              Q = T * b + MA * _,
              M = rq(t * b + Q * _);
            ((c[S + X] = G + t / M), (a[S + X] = m + Q / M), (C[S + X] = G * b + m * _ + M), (I[S + X] = M * 0.95));
          }
        }
        e.fillStyle = "rgba(" + Uq.shadow + "," + (1 - Math.pow(1 - F, 1 / A)).toFixed(5) + ")";
        for (let E = 0; E < A; E++) {
          const S = Bq(-4.5, 4.5, E / (A - 1));
          e.beginPath();
          for (const G of QA) {
            const m = G.part >= _A && G.b > G.a ? G.b - G.a : G.a === G.b ? 1 : G.part === Qq ? 2 : 1,
              W = eA(G.b, G.a + 1);
            for (let T = G.a; T < W; T += m) {
              const MA = gA(T + m, G.b),
                X = T * n,
                b = MA * n,
                _ = S * (0.55 + eA(0, Mq[T]) / 38),
                t = S * (0.55 + eA(0, Mq[MA]) / 38);
              if (!(_ < -s[T] && t < -s[MA])) {
                for (let Q = 0; Q < n; Q += g) {
                  const M = q[Q],
                    p = V[Q],
                    J = C[X + Q],
                    u = C[b + Q],
                    D = eA(_, -I[X + Q]),
                    U = eA(t, -I[b + Q]),
                    k = J + D >= u + U,
                    N = (k ? X : b) + Q,
                    v = k ? D : U;
                  Q ? e.lineTo(c[N] + M * v, a[N] + p * v) : e.moveTo(c[N] + M * v, a[N] + p * v);
                }
                e.closePath();
              }
            }
          }
          e.fill();
        }
        e.restore();
      }
      const qq = 7,
        Gq = 30;
      let KA = 0,
        hA = 0,
        kq = 0,
        tV = 0,
        Kq = 1,
        SV = 0,
        R = [],
        YA = null,
        TA = null,
        yA = null,
        sq = null;
      function kA(e) {
        let r = 1e9,
          y = 1e9,
          F = -1e9,
          K = -1e9;
        for (let i = 0; i < Z; i++) {
          const h = rq(oq[i]),
            g = rq(jq[i]);
          ((r = gA(r, mA[i] - h)), (F = eA(F, mA[i] + h)), (y = gA(y, lq[i] - g)), (K = eA(K, lq[i] + g)));
        }
        ((Kq = e > 3 ? 0.55 : tq(3.2 / e, 1, 1.25)),
          (kq = Math.floor((r - qq) / Kq) * Kq),
          (tV = Math.floor((y - qq) / Kq) * Kq),
          (KA = Math.ceil((F + qq - kq) / Kq) + 1),
          (hA = Math.ceil((K + qq - tV) / Kq) + 1));
        const A = KA * hA;
        A > SV &&
          ((SV = Math.ceil(A * 1.3)),
          (R = Array.from({ length: 9 }, () => new Float32Array(SV))),
          (YA = new Float32Array(SV)),
          (TA = new Float32Array(SV)),
          (yA = new Float32Array(SV)),
          (sq = new Int32Array(SV * 2)));
      }
      function zA(e, r, y, F, K, A = 0) {
        const i = r * n,
          h = y * n,
          g = I,
          E = n / 8;
        for (let D = 0; D < n; D += F) g[D] = eA(C[i + D], C[h + D]) - A;
        const S = eA(0, Math.floor((-g[n / 2] - qq - kq) / Kq)),
          G = gA(KA - 1, Math.ceil((g[0] + qq - kq) / Kq)),
          m = eA(0, Math.floor((-g[(n * 3) / 4] - qq - tV) / Kq)),
          W = gA(hA - 1, Math.ceil((g[n / 4] + qq - tV) / Kq)),
          T = g[0],
          MA = g[E],
          X = g[2 * E],
          b = g[3 * E],
          _ = g[4 * E],
          t = g[5 * E],
          Q = g[6 * E],
          M = g[7 * E],
          p = (mA[r] + mA[y]) / 2,
          J = (lq[r] + lq[y]) / 2,
          u = eA(rq(eA(oq[r], jq[r]) * 1 + Vq(Hq[r])), rq(eA(oq[y], jq[y]) + Vq(Hq[y]))) + uA(mA[r] - mA[y], lq[r] - lq[y]) / 2 - A;
        for (let D = m; D <= W; D++) {
          const U = tV + D * Kq,
            k = (U - J) * (U - J);
          for (let N = S; N <= G; N++) {
            const v = kq + N * Kq,
              O = D * KA + N,
              oA = e[O];
            if (oA < -7) continue;
            const tA = u + (oA + K < qq ? oA + K : qq);
            if (tA < 0 || (v - p) * (v - p) + k > tA * tA) continue;
            const qA = (v + U) * Math.SQRT1_2,
              AA = (U - v) * Math.SQRT1_2;
            let sA = v - T,
              RA = 0,
              cA = qA - MA;
            if (
              (cA > sA && ((sA = cA), (RA = E)),
              (cA = U - X),
              cA > sA && ((sA = cA), (RA = 2 * E)),
              (cA = AA - b),
              cA > sA && ((sA = cA), (RA = 3 * E)),
              (cA = -v - _),
              cA > sA && ((sA = cA), (RA = 4 * E)),
              (cA = -qA - t),
              cA > sA && ((sA = cA), (RA = 5 * E)),
              (cA = -U - Q),
              cA > sA && ((sA = cA), (RA = 6 * E)),
              (cA = -AA - M),
              cA > sA && ((sA = cA), (RA = 7 * E)),
              sA > oA + K || sA > qq)
            )
              continue;
            let d = RA + F;
            d === n && (d = 0);
            let BA = v * q[d] + U * V[d] - g[d],
              WA;
            if (((d = RA ? RA - F : n - F), (WA = v * q[d] + U * V[d] - g[d]), BA > sA))
              do ((WA = sA), (sA = BA), (RA = RA + F === n ? 0 : RA + F), (d = RA + F === n ? 0 : RA + F), (BA = v * q[d] + U * V[d] - g[d]));
              while (BA > sA);
            else for (; WA > sA;) ((BA = sA), (sA = WA), (RA = RA ? RA - F : n - F), (d = RA ? RA - F : n - F), (WA = v * q[d] + U * V[d] - g[d]));
            const x = 2 * sA - WA - BA;
            if ((x > 1e-6 && (sA += ((BA - WA) * (BA - WA)) / (8 * x)), K)) {
              const iA = eA(K - Vq(sA - oA), 0) / K;
              e[O] = gA(sA, oA) - (iA * iA * K) / 4;
            } else sA < oA && (e[O] = sA);
          }
        }
      }
      function _q(e, r, y) {
        for (; r > 0; r--) {
          const [F, K, A, i] = y || [0, 0, KA - 1, hA - 1];
          for (let h = K; h <= i; h++) {
            const g = h * KA + F,
              E = h * KA + A;
            ((yA[g] = e[g]), (yA[E] = e[E]));
            for (let S = g + 1; S < E; S++) yA[S] = (e[S - 1] + 2 * e[S] + e[S + 1]) * 0.25;
          }
          for (let h = K + 1; h < i; h++) for (let g = h * KA + F, E = h * KA + A; g <= E; g++) e[g] = (yA[g - KA] + 2 * yA[g] + yA[g + KA]) * 0.25;
        }
      }
      function Pq(e, r, y, F) {
        const K = KA * hA,
          A = [];
        sq.fill(-1, 0, K * 2);
        const [i, h, g, E] = F || [0, 0, KA - 1, hA - 1];
        for (let S = h; S < E; S++)
          for (let G = S * KA + i, m = S * KA + g; G < m; G++) {
            const W = (e[G] < r ? 1 : 0) | (e[G + 1] < r ? 2 : 0) | (e[G + KA + 1] < r ? 4 : 0) | (e[G + KA] < r ? 8 : 0);
            if (W === 0 || W === 15) continue;
            const T = G * 2,
              MA = (G + 1) * 2 + 1,
              X = (G + KA) * 2,
              b = G * 2 + 1;
            switch (W) {
              case 1:
                sq[b] = T;
                break;
              case 2:
                sq[T] = MA;
                break;
              case 3:
                sq[b] = MA;
                break;
              case 4:
                sq[MA] = X;
                break;
              case 6:
                sq[T] = X;
                break;
              case 7:
                sq[b] = X;
                break;
              case 8:
                sq[X] = b;
                break;
              case 9:
                sq[X] = T;
                break;
              case 11:
                sq[X] = MA;
                break;
              case 12:
                sq[MA] = b;
                break;
              case 13:
                sq[MA] = T;
                break;
              case 14:
                sq[T] = b;
                break;
              case 5:
                ((sq[b] = T), (sq[MA] = X));
                break;
              case 10:
                ((sq[T] = MA), (sq[X] = b));
                break;
            }
          }
        for (let S = h * KA * 2, G = gA(K, (E + 1) * KA) * 2; S < G; S++) {
          if (sq[S] < 0) continue;
          let m = [];
          for (let W = S; W >= 0 && sq[W] >= 0;) {
            const T = W >> 1,
              MA = W & 1,
              X = e[T],
              b = e[MA ? T + KA : T + 1],
              _ = tq((r - X) / (b - X), 0, 1),
              t = T % KA,
              Q = (T - t) / KA;
            m.push(kq + (t + (MA ? 0 : _)) * Kq, tV + (Q + (MA ? _ : 0)) * Kq);
            const M = sq[W];
            ((sq[W] = -1), (W = M));
          }
          if (!(m.length < 12)) {
            for (let W = 0; W < y; W++) {
              const T = m.length,
                MA = new Array(T);
              for (let X = 0; X < T; X++) MA[X] = (m[(X - 2 + T) % T] + 2 * m[X] + m[(X + 2) % T]) / 4;
              m = MA;
            }
            A.push(m);
          }
        }
        return A;
      }
      function Xq(e, r) {
        e.beginPath();
        for (const y of r) {
          const F = y.length;
          e.moveTo((y[F - 2] + y[0]) / 2, (y[F - 1] + y[1]) / 2);
          for (let K = 0; K < F; K += 2) {
            const A = (K + 2) % F;
            e.quadraticCurveTo(y[K], y[K + 1], (y[K] + y[A]) / 2, (y[K + 1] + y[A + 1]) / 2);
          }
          e.closePath();
        }
      }
      const Lq = (e) => {
        let r = 1e9,
          y = 1e9,
          F = -1e9,
          K = -1e9;
        for (let A = 0; A < Z; A++)
          if (o[A] === e || (e >= _A && o[A] === lA)) {
            const i = pq[A] * 1.5 + 4;
            ((r = gA(r, mA[A] - i)), (F = eA(F, mA[A] + i)), (y = gA(y, lq[A] - i)), (K = eA(K, lq[A] + i)));
          }
        return [
          eA(0, Math.floor((r - kq) / Kq)),
          eA(0, Math.floor((y - tV) / Kq)),
          gA(KA - 1, Math.ceil((F - kq) / Kq)),
          gA(hA - 1, Math.ceil((K - tV) / Kq)),
        ];
      };
      function bA(e, r, y, F) {
        kA(e);
        const K = KA * hA,
          A = [];
        for (const t of QA) {
          const Q = R[t.part];
          A[t.part] || ((A[t.part] = !0), Q.fill(Gq, 0, K));
          const M = eA(t.b, t.a + 1),
            p = t.rim === 1 && t.part !== Qq;
          for (let J = t.a; J < M; J++) zA(Q, J, gA(J + 1, t.b), r, p && J === M - 1 ? 2.5 : 0);
        }
        const i = F.root.y,
          h = y._.up,
          g = (1 - DA(y.pelvis.y - i, 17, 24)) * (1 - DA(Vq(F.root.roll), 0.2, 0.6));
        if (g > 0.02) {
          const t = QA.filter((Q) => Q.rim === 1 && Q.part !== Qq).map((Q) => ({ i: Q.b, up: eA(0, Mq[Q.b] - i - 5) }));
          for (let Q = 0; Q < 4; Q++) {
            for (let M = Q + 1; M < 4; M++) zA(R[FA], t[Q].i, t[M].i, r, 0, 14 * (1 - g) + 1.2 * eA(t[Q].up, t[M].up));
            Q < 2 && h > 0.05 && zA(R[FA], y._.chestAt, t[Q].i, r, 0, 14 * (1 - g * h) + 1.2 * t[Q].up);
          }
        }
        const E = 0.5 + 4.5 * (1 - g),
          S = R[FA],
          G = (t, Q, M) => {
            const p = M - Vq(t - Q);
            return (t < Q ? t : Q) - (p > 0 ? (p * p) / M / 4 : 0);
          },
          m = (t) => Math.round((2 * t * t) / (Kq * Kq));
        for (let t = 1; t <= 4; t++) A[t] && _q(R[t], m(1.1), Lq(t));
        const W = R[lA],
          T = R[_A],
          MA = R[P],
          X = R[Qq];
        for (let t = 0; t < K; t++) {
          const Q = S[t];
          let M = G(Q, W[t], 4);
          for (let p = 1; p <= 4; p++) {
            const J = G(Q, R[p][t], E);
            J < M && (M = J);
          }
          YA[t] = gA(M, G(W[t], gA(T[t], MA[t]), iq.earMelt));
        }
        (TA.set(YA.subarray(0, K)), _q(YA, m(1.7)));
        const b = dq(y.earL.tip),
          _ = dq(y.earR.tip);
        for (let t = 0, Q = 0; t < hA; t++)
          for (let M = 0; M < KA; M++, Q++) {
            const p = kq + M * Kq,
              J = tV + t * Kq,
              u = (p - b.x) * (p - b.x) + (J - b.y) * (J - b.y),
              D = (p - _.x) * (p - _.x) + (J - _.y) * (J - _.y),
              U = u < D ? u : D;
            (U < 144 && (YA[Q] = Bq(TA[Q], YA[Q], DA(rq(U), 4, 12))), (YA[Q] = G(YA[Q], X[Q], 5)));
          }
        _q(YA, 1);
      }
      function zq(e, r, y) {
        const F = eA(0.85, 1 / r);
        ((e.fillStyle = jA.rim), e.beginPath());
        for (const K of QA) {
          if (!K.rim) continue;
          const A = K.rim,
            i = 1 << K.part,
            h = A === 1 ? i : A === 2 ? i | (1 << _A) | (1 << P) : i | (1 << lA),
            g = A === 3 ? 5 : A === 2 ? 0.8 : 0.6,
            E = A === 3 ? 14 : A === 2 ? 5 : 3.6,
            S = A === 3 ? dq((K.part === _A ? y.earL : y.earR).tip) : null;
          for (const G of Pq(R[K.part], 0, 3, Lq(K.part))) {
            const m = G.length / 2;
            let W = new Float32Array(m),
              T = new Float32Array(m),
              MA = new Float32Array(m),
              X = !1;
            for (let Q = 0; Q < m; Q++) {
              const M = (Q - 2 + m) % m,
                p = (Q + 2) % m,
                J = G[p * 2] - G[M * 2],
                u = G[p * 2 + 1] - G[M * 2 + 1],
                D = uA(J, u) || 1;
              ((T[Q] = u / D), (MA[Q] = -J / D));
              const U = G[Q * 2],
                k = G[Q * 2 + 1];
              let N = 0,
                v = 0;
              for (let tA = K.a; tA <= K.b; tA++) {
                const qA = U - mA[tA],
                  AA = k - lq[tA],
                  sA = rq(qA * qA + AA * AA) - pq[tA];
                if (sA > 12) continue;
                const RA = sA > 0 ? Math.exp(-sA / 1.5) : 1;
                ((N += RA * (xq[tA] + MV[tA] * qA + w[tA] * AA)), (v += RA));
              }
              if (v < 1e-9) continue;
              N /= v;
              const O = hq(U + T[Q] * 0.6, k + MA[Q] * 0.6, h),
                oA = -YA[tq(Math.round((k - tV) / Kq), 0, hA - 1) * KA + tq(Math.round((U - kq) / Kq), 0, KA - 1)];
              O > -1e8 &&
                O < N + 0.4 &&
                ((W[Q] = DA(N - O, g, E) * DA(oA, 0.8, 2.6) * (S ? 1 - DA(uA(U - S.x, k - S.y), 7, 15) : 1)), W[Q] > 0 && (X = !0));
            }
            if (!X) continue;
            const b = eA(1, Math.round(2.6 / Kq)),
              _ = (Q) => {
                const M = new Float32Array(m);
                for (let p = 0; p < m; p++) {
                  let J = W[p];
                  for (let u = -b; u <= b; u++) J = Q(J, W[(p + u + m) % m]);
                  M[p] = J;
                }
                W = M;
              };
            (_(eA), _(gA), _(gA), _(eA));
            for (let Q = 0; Q < 2; Q++) {
              const M = new Float32Array(m);
              for (let p = 0; p < m; p++) {
                let J = 0;
                for (let u = -b; u <= b; u++) J += W[(p + u + m) % m];
                M[p] = J / (2 * b + 1);
              }
              W = M;
            }
            let t = 0;
            for (; t < m && W[t] > 0.04;) t++;
            t === m && (t = 0);
            for (let Q = 0; Q < m;) {
              if (W[(t + Q) % m] <= 0.04) {
                Q++;
                continue;
              }
              let M = Q,
                p = 0,
                J = 0;
              for (; M < m && W[(t + M) % m] > 0.04;) {
                const u = (t + M) % m,
                  D = (u + 1) % m;
                ((p += uA(G[D * 2] - G[u * 2], G[D * 2 + 1] - G[u * 2 + 1])), (J = eA(J, W[u])), M++);
              }
              if (p > 9 && J > 0.45) {
                for (let u = Q; u < M; u++) {
                  const D = (t + u) % m;
                  u === Q ? e.moveTo(G[D * 2], G[D * 2 + 1]) : e.lineTo(G[D * 2], G[D * 2 + 1]);
                }
                for (let u = M - 1; u >= Q; u--) {
                  const D = (t + u) % m,
                    U = W[D] * F;
                  e.lineTo(G[D * 2] - T[D] * U, G[D * 2 + 1] - MA[D] * U);
                }
                e.closePath();
              }
              Q = M;
            }
          }
        }
        e.fill();
      }
      function Tq(e, r, y, F, K, A = 1) {
        let i = [],
          h = !1;
        const g = (m) => {
            const W = r(m),
              T = dq(W.p);
            return { k: m, s: W, q: T, no: W.n.y * B + W.n.z * $ < -0.12 ? 1 : hq(T.x, T.y, 0) > T.depth + K ? 2 : 0 };
          },
          E = (m, W) => {
            let T = m,
              MA = W;
            for (let X = 0; X < 4; X++) {
              const b = g((T.k + MA.k) / 2);
              b.no ? (MA = b) : (T = b);
            }
            return { p: T, cut: MA.no === 2 };
          },
          S = (m) => {
            const W = i.length;
            if (W < 2) {
              i = [];
              return;
            }
            const T = [0];
            for (let _ = 1; _ < W; _++) T.push(T[_ - 1] + uA(i[_].q.x - i[_ - 1].q.x, i[_].q.y - i[_ - 1].q.y));
            const MA = T[W - 1],
              X = DA(MA, y * 1.4, y * 4),
              b = y * 4;
            if (X > 0.05) {
              const _ = [],
                t = [];
              i.forEach((M, p) => {
                let J = y * X * (A ? Math.pow(eA(0, 1 - M.k * M.k), 0.6) : 1);
                (A && h && (J *= rq(gA(1, T[p] / b))),
                  A && m && (J *= rq(gA(1, (MA - T[p]) / b))),
                  _.push(dq(yq(M.s.p, M.s.t, J))),
                  t.push(dq(yq(M.s.p, M.s.t, -J))));
              });
              const Q = (M) => {
                for (let p = 1; p < W; p++) e.quadraticCurveTo(M[p - 1].x, M[p - 1].y, (M[p - 1].x + M[p].x) / 2, (M[p - 1].y + M[p].y) / 2);
                e.lineTo(M[W - 1].x, M[W - 1].y);
              };
              (e.moveTo(_[0].x, _[0].y), Q(_), t.reverse(), e.lineTo(t[0].x, t[0].y), Q(t), e.closePath());
            }
            i = [];
          };
        let G = null;
        for (let m = 0; m <= F; m++) {
          const W = g((m / F) * 2 - 1);
          if (W.no) {
            if (G && !G.no) {
              const T = E(G, W);
              (T.p !== G && i.push(T.p), S(T.cut));
            }
          } else {
            if (G && G.no) {
              const T = E(W, G);
              ((h = T.cut), T.p !== W && i.push(T.p));
            } else G || (h = !1);
            i.push(W);
          }
          G = W;
        }
        S(!1);
      }
      function sV(e, r, y, F) {
        const K = r._,
          A = K.F,
          i = F ? 28 : 16;
        ((e.fillStyle = jA.stripe), e.beginPath());
        const h = (u, D, U, k, N) => {
            const v = Fq(yq(U, D, -Wq(U, D)), dA(0, 1, 0)),
              O = hV(D, v);
            return (oA) => {
              const tA = oA * N,
                qA = yq(dA(v.x * aA(tA), v.y * aA(tA), v.z * aA(tA)), O, z(tA));
              return { p: yq(u, qA, k), n: qA, t: D };
            };
          },
          g = (u, D, U, k) => Fq(pA(VV(u, D, U, gA(1, k + 0.05)), VV(u, D, U, eA(0, k - 0.05))), dA(0, 0, 1)),
          E = K.up,
          S = tq(Math.pow(28 / eA(K.sl, 8), 0.25), 0.93, 1.13),
          G = Bq(14.8, 19, E) * S,
          m = Bq(14.4, 19, E) * S,
          W = Bq(14.6, 16.4, E) * S;
        [
          [-0.02, 1.5, 1.9],
          [0.24, 1.95, 2.1],
          [0.49, 1.5, 2.1],
          [0.74, 1.95, 2.1],
          [0.98, 1.45, 1.9],
        ].forEach(([u, D, U]) => {
          const k = VV(r.pelvis, K.mid, r.chest, u),
            N = (1 - u) * (1 - u) * G + 2 * u * (1 - u) * m + u * u * W;
          Tq(e, h(k, g(r.pelvis, K.mid, r.chest, tq(u, 0, 1)), K.back, N, D), U, i, 4);
        });
        for (const u of ["legFL", "legFR", "legBL", "legBR"]) {
          const D = r[u],
            U = Oq(D.hip, D._front ? r.chest : r.pelvis, 0.22),
            k = A.dir(dA(D._side, 0, 0.35)),
            N = dA(
              D.knee.x * 1.7 - (D.hip.x + D.paw.x) * 0.35,
              D.knee.y * 1.7 - (D.hip.y + D.paw.y) * 0.35,
              D.knee.z * 1.7 - (D.hip.z + D.paw.z) * 0.35,
            ),
            v = D._front ? 7.4 : Bq(8.6, 12, E),
            O = D._front ? 6.4 : Bq(7.2, 9.5, E);
          for (const oA of [0.56, 0.86])
            Tq(
              e,
              h(VV(U, N, D.paw, oA), g(U, N, D.paw, oA), k, (1 - oA) * (1 - oA) * v + 2 * oA * (1 - oA) * O + oA * oA * 5.1, 1.35),
              1.35,
              10,
              2.5,
            );
        }
        const T = r.tail,
          MA = OA.tailN;
        for (const u of [2.5, 4.7, 6.9, 9.1]) {
          const D = Math.floor(u),
            U = Oq(T[D], T[D + 1], u - D),
            k = Fq(pA(T[D + 1], T[D]), dA(0, 1, 0)),
            N = dA(0, B, $);
          Tq(e, h(U, k, N, K.tr(u), 1.75), 1.25, 10, 2, 0);
        }
        e.fill();
        {
          const u = (U, k) => hq(U.x, U.y, 1 << Qq) < k + 1,
            D = dq(T[MA]);
          if (u(D, D.depth)) {
            e.beginPath();
            for (const U of [10.9, 11.4, 12]) {
              const k = gA(MA - 1, Math.floor(U)),
                N = dq(Oq(T[k], T[k + 1], U - k));
              (e.moveTo(N.x + 3.2, N.y), e.arc(N.x, N.y, K.tr(U) + 0.9, 0, HA));
            }
            e.fill();
          }
        }
        const X = OA.skull,
          b = K.hp,
          _ = r.headAxes,
          t = [Fq(_.x), Fq(_.y), Fq(_.z)],
          Q = (u, D) => {
            const U = X[0] * z(u),
              k = X[1] * aA(u) * z(D),
              N = X[2] * aA(u) * aA(D),
              v = U / X[0] ** 2,
              O = k / X[1] ** 2,
              oA = N / X[2] ** 2;
            return { p: b(U, k, N), n: Fq(yq(yq(dA(t[0].x * v, t[0].y * v, t[0].z * v), t[1], O), t[2], oA)) };
          },
          M = (u, D, U, k, N, v) =>
            Tq(
              e,
              (O) => {
                const oA = (O + 1) / 2,
                  tA = Q(Bq(u, U, oA), Bq(D, k, oA)),
                  qA = Q(Bq(u, U, oA + 0.03), Bq(D, k, oA + 0.03));
                return { p: tA.p, n: tA.n, t: Fq(hV(pA(qA.p, tA.p), tA.n)) };
              },
              N,
              v,
              1.2,
            ),
          p = 1 - tq(y.spinner.alpha || 0, 0, 1),
          J = e.globalAlpha;
        e.beginPath();
        for (const u of [1, -1])
          (M(u * 0.98, 0.02, u * 1.5, -0.25, 1.25, 8), M(u * 0.94, -0.42, u * 1.42, -0.95, 1.2, 8), M(u * 0.36, 1.85, u * 0.42, 2.75, 1.5, 10));
        if ((M(0, 1.75, 0, 2.95, 1.7, 12), e.fill(), p > 0.01)) {
          ((e.globalAlpha = J * p), e.beginPath(), M(0, 0.62, 0, 1.6, 1.7, 12));
          for (const u of [1, -1]) M(u * 0.27, 0.68, u * 0.3, 1.5, 1.5, 12);
          (e.fill(), (e.globalAlpha = J));
        }
      }
      function CV(e, r, y, F = 0.3) {
        const K = OA.skull,
          A = e._.hp,
          i = e.headAxes,
          h = z(r) * aA(y),
          g = z(y),
          E = aA(r) * aA(y),
          S = 1 / rq((h / K[0]) ** 2 + (g / K[1]) ** 2 + (E / K[2]) ** 2),
          G = h * S,
          m = g * S,
          W = E * S;
        let T = Fq(dA(G / K[0] ** 2, m / K[1] ** 2, W / K[2] ** 2));
        const MA = Fq(dA(T.z, 0, -T.x), dA(1, 0, 0)),
          X = hV(T, MA);
        return (b, _) => {
          let t = G + MA.x * b + X.x * _,
            Q = m + MA.y * b + X.y * _,
            M = W + MA.z * b + X.z * _;
          const p = 1 / rq((t / K[0]) ** 2 + (Q / K[1]) ** 2 + (M / K[2]) ** 2);
          ((t *= p), (Q *= p), (M *= p));
          const J = t / K[0] ** 2,
            u = Q / K[1] ** 2,
            D = M / K[2] ** 2,
            U = uA(J, u, D),
            k = i.x.y * J + i.y.y * u + i.z.y * D,
            N = i.x.z * J + i.y.z * u + i.z.z * D,
            v = A(t, Q, M),
            O = (k * B + N * $) / U / iq.head,
            oA = v.x,
            tA = v.z * B - v.y * $,
            qA = v.z * $ + v.y * B;
          return { u: oA, v: tA, f: O, ok: O > 0.06 && hq(oA, tA, 1 << lA) < qA + F };
        };
      }
      function BV(e, r, y, F, K) {
        const A = r.length;
        let i = 0,
          h = 0;
        for (const g of r) g.ok && ((i += g.f), h++);
        if (!(h < 2)) {
          if (((e.lineWidth = eA(K, F * (0.45 + 0.55 * tq((i / h) * 1.15, 0, 1)))), e.beginPath(), y && h === A))
            (r.forEach((g, E) => (E ? e.lineTo(g.u, g.v) : e.moveTo(g.u, g.v))), e.closePath());
          else {
            let g = 0;
            if (y) for (; r[g].ok;) g++;
            let E = !1;
            for (let S = 0; S < A; S++) {
              const G = r[(g + S) % A];
              G.ok ? (E ? e.lineTo(G.u, G.v) : e.moveTo(G.u, G.v), (E = !0)) : (E = !1);
            }
          }
          e.stroke();
        }
      }
      function DV(e, r, y, F, K) {
        const A = y.eyes,
          i = OA.eyeAz,
          h = 0.95 / F;
        (iq.faceUnder && (e.save(), iq.faceUnder(e, r, y, gq, { hi: K, minW: h, coat: jA }), e.restore()),
          (e.lineCap = "round"),
          (e.lineJoin = "round"));
        const g = e.globalAlpha,
          E = tq(A.open, 0, 1.25),
          S = tq(A.happy || 0, 0, 1),
          G = tq(A.dizzy || 0, 0, 1);
        if (iq.eyes)
          for (const MA of [1, -1]) {
            const X = CV(r, MA * i + tq(A.lookX || 0, -1, 1) * 0.09, OA.eyeEl + tq(A.lookY || 0, -1, 1) * 0.09),
              b = DA(X(0, 0).f, 0.08, 0.26);
            if (b <= 0) continue;
            e.globalAlpha = g * b;
            const _ = [],
              t = eA(S, 1 - DA(E, 0.3, 0.55));
            if (((e.strokeStyle = G > 0.5 || t > 0.5 ? jA.lid : jA.eye), G > 0.5)) {
              const k = K ? 44 : 30,
                N = (A.phase || 0) * MA,
                v = OA.eyeR + 0.5;
              for (let O = 0; O <= k; O++) {
                const oA = O / k,
                  tA = oA * HA * 2.15 + N,
                  qA = v * (0.06 + 0.94 * oA);
                _.push(X(aA(tA) * qA * MA, z(tA) * qA));
              }
              BV(e, _, !1, OA.eyeW * 0.92, h);
              continue;
            }
            const Q = OA.eyeR * Bq(1, 0.75, G * 2),
              M = K ? 40 : 26,
              p = gA(E, 1);
            let J = p > 0.12 ? Bq(0.3, 1, (p - 0.12) / 0.88) : Bq(-0.5, 0.3, p / 0.12),
              u = Bq(-0.5, -1, gA(1, p / 0.3));
            const D = 0.16 * DA(p, 0, 0.3) * (1 - DA(p, 0.45, 0.95)) * (1 - S) * MA;
            (E > 1 && ((J = E), (u = -E)), (J = Bq(J, 0.62, S)), (u = Bq(u, 0.62, S)));
            const U = Bq(Bq(1.2, 0, p), -2, S);
            for (let k = 0; k < M; k++) {
              const N = (k / M) * HA,
                v = z(N);
              _.push(X(aA(N) * Q * Bq(1, 1.04, eA(S, 1 - p)), U + Q * ((v > 0 ? J * v : -u * v) - (v > 0 ? D * aA(N) * v : 0))));
            }
            if (jA.pupil && t <= 0.5) {
              const k = _.filter((N) => N.ok);
              k.length > 5 &&
                ((e.fillStyle = jA.pupil),
                e.beginPath(),
                k.forEach((N, v) => (v ? e.lineTo(N.u, N.v) : e.moveTo(N.u, N.v))),
                e.closePath(),
                e.fill());
            }
            BV(e, _, !0, OA.eyeW * Bq(1, 1.12, S), h);
          }
        e.globalAlpha = g;
        const m = tq((y.mouth && y.mouth.open) || 0, 0, 1.15);
        if ((iq.face && (e.save(), iq.face(e, r, y, gq, { hi: K, minW: h, coat: jA }), e.restore()), iq.mouth && m > 0.03)) {
          const MA = CV(r, 0, -0.3, 0.6),
            X = DA(MA(0, 0).f, 0.06, 0.24),
            b = Bq(2.8, 8, Math.sqrt(gA(1, m))),
            _ = 12.5 * m,
            t = (u, D) => {
              const U = u.map((k) => MA(k[0], k[1])).filter((k) => k.ok);
              U.length < 3 ||
                ((e.fillStyle = D), e.beginPath(), U.forEach((k, N) => (N ? e.lineTo(k.u, k.v) : e.moveTo(k.u, k.v))), e.closePath(), e.fill());
            },
            Q = 3.2,
            M = (u, D) => {
              const U = z(u);
              return [aA(u) * b * D * (U < 0 ? 1 - 0.1 * U * U : 1), Q - 1.6 * m + U * (U > 0 ? 2.2 * m : _) * D];
            },
            p = K ? 36 : 22,
            J = Array.from({ length: p }, (u, D) => (D / p) * HA);
          if (X > 0) {
            if (
              ((e.globalAlpha = g * X),
              t(
                J.map((u) => M(u, 1)),
                jA.mouth,
              ),
              t(
                J.map((u) => {
                  const D = z(u),
                    U = Q - 1.6 * m - _ * 0.72 + D * _ * (D > 0 ? 0.26 : 0.2);
                  return [aA(u) * b * 0.62, U];
                }),
                "#F2878C",
              ),
              m > 0.35)
            )
              for (const u of [1, -1])
                t(
                  [
                    [u * b * 0.74, Q - 0.5 * m],
                    [u * b * 0.34, Q + 0.3 * m],
                    [u * b * 0.52, Q - 4.2 * m],
                  ],
                  "#FFFFFF",
                );
            e.globalAlpha = g;
          }
        }
        const W = y.spinner,
          T = tq(W.alpha || 0, 0, 1) * DA(r.headAxes.z.y * B + r.headAxes.z.z * $, -0.5, -0.15);
        if (T > 0.01) {
          const MA = CV(r, 0, OA.spinEl, 5),
            X = OA.spinR,
            b = (OA.spokeL - OA.spokeW) / 2,
            _ = OA.spokeW / 2,
            t = (((W.phase || 0) % 1) + 1) % 1;
          for (let Q = 0; Q < 8; Q++) {
            const M = (Q / 8) * HA,
              p = z(M),
              J = aA(M),
              u = (O, oA) => MA(-(p * O) - J * oA, J * O - p * oA),
              D = u(X, 0),
              U = D.ok ? DA(D.f, 0.16, 0.42) : 0;
            if (U < 0.02) continue;
            const k = (((t - Q / 8) % 1) + 1) % 1,
              N = DA(k, 0.12, 0.98),
              v = [0, 1, 2].map((O) => Math.round(Bq(jA.spin[0][O], jA.spin[1][O], N)));
            ((e.fillStyle = "rgba(" + v + "," + T * U + ")"), e.beginPath());
            for (let O = 0; O < 14; O++) {
              const oA = O < 7 ? 1 : -1,
                tA = ((O % 7) / 6) * vA - vA / 2 + (oA < 0 ? vA : 0),
                qA = u(X + oA * b + aA(tA) * _, z(tA) * _);
              O ? e.lineTo(qA.u, qA.v) : e.moveTo(qA.u, qA.v);
            }
            (e.closePath(), e.fill());
          }
        }
      }
      function AV(e, r, y, F, K, A) {
        ((e.lineJoin = e.lineCap = "round"),
          (e.strokeStyle = Uq.sticker),
          (e.lineWidth = (F ? K : 0) + 2.6),
          r(),
          e.stroke(),
          y && ((e.fillStyle = y), r(), e.fill()),
          F && ((e.strokeStyle = F), (e.lineWidth = K), r(), e.stroke()));
      }
      const Yq = {
          M: [
            10.6,
            [
              [0.2, 10.3],
              [0.9, 0.1],
              [4.7, 6.6],
              [8.5, -0.3],
              [9.5, 10],
            ],
          ],
          E: [
            6.6,
            [
              [6.3, 0.2],
              [0.5, 0],
              [0, 9.8],
              [6.6, 10.1],
            ],
            [
              [-0.3, 5.1],
              [5.3, 4.6],
            ],
          ],
          O: [
            9.4,
            [
              [5.4, -0.2],
              [1.5, 0.9],
              [-0.1, 5.2],
              [1.8, 9.4],
              [5.2, 10.1],
              [8.8, 8],
              [9.3, 4],
              [7.3, 0.6],
              [4, 0.1],
            ],
          ],
          W: [
            12,
            [
              [0, -0.2],
              [2.8, 10.1],
              [6, 2.6],
              [8.9, 9.8],
              [12.1, -0.6],
            ],
          ],
          "!": [
            1.2,
            [
              [0.9, -0.9],
              [0.4, 6.3],
            ],
            [
              [0.1, 9.7],
              [0.4, 10],
            ],
          ],
        },
        IV = [
          [-7, 0.7],
          [4, -0.8],
          [-3, 0.5],
          [6, -0.3],
          [9, -0.9],
        ],
        iV = (e) => {
          const r = Math.sin(e * 127.1 + 3.7) * 43758.5453;
          return (r - Math.floor(r)) * 2 - 1;
        };
      function cV(e, r, y) {
        const F = r.length,
          K = [],
          A = [];
        (r.forEach((i, h) => {
          const g = r[eA(0, h - 1)],
            E = r[gA(F - 1, h + 1)],
            S = uA(E[0] - g[0], E[1] - g[1]) || 1,
            G = y(h / (F - 1)) / 2,
            m = (-(E[1] - g[1]) / S) * G,
            W = ((E[0] - g[0]) / S) * G;
          (K.push([i[0] + m, i[1] + W]), A.push([i[0] - m, i[1] - W]));
        }),
          e.beginPath(),
          K.concat(A.reverse()).forEach((i, h) => (h ? e.lineTo(i[0], i[1]) : e.moveTo(i[0], i[1]))),
          e.closePath(),
          e.fill());
        for (const [i, h] of [
          [r[0], 0],
          [r[F - 1], 1],
        ])
          (e.beginPath(), e.arc(i[0], i[1], y(h) / 2, 0, HA), e.fill());
      }
      function yV(e, r, y, F, K) {
        const A = y.loud == null ? 1 : tq(y.loud, 0, 1),
          i = tq(y.meow, 0, 1),
          h = iq.word + (A > 0.5 ? "!" : ""),
          g = 3.1,
          E = (y.boil || 0) * 31,
          S = Bq(0.72, 1, A) * Bq(0.35, 1, i),
          G = [...h].reduce((D, U) => D + Yq[U][0] + g, -g),
          m = (G / 2 + 10.5) * S,
          W = 13.6 * S,
          T = dq(r.head),
          MA = tq((r.headAxes.z.x / iq.head) * 1.5, -1, 1);
        let X = T.x + MA * 24,
          b = T.y - 53.5 - 4 * A - (iq.bubble || 0);
        F.view && ((X = tq(X, F.view[0] + m + 5, F.view[2] - m - 5)), (b = tq(b, F.view[1] + W + 4.5, F.view[3])));
        const _ = (D, U, k, N, v, O, oA) => {
            const tA = aA(v),
              qA = z(v),
              AA = 1 + oA * (z(2 * v + O) * 0.5 + z(3 * v + O * 1.7) * 0.35 + z(5 * v + O * 2.3) * 0.18),
              sA = k > 9 * S ? 0.86 : 1;
            return [D + Math.sign(tA) * Math.pow(Vq(tA), sA) * k * AA, U + Math.sign(qA) * Math.pow(Vq(qA), sA) * N * AA];
          },
          t = (D, U, k, N, v, O, oA, tA) => {
            const qA = (cA) => _(D, U, k, N, cA, v, O),
              AA = k > 9 * S ? 64 : 24,
              sA = -2.2;
            ((e.fillStyle = "#FFFFFF"), e.beginPath());
            for (let cA = 0; cA < AA; cA++) {
              const d = qA(sA + (cA / AA) * HA);
              cA ? e.lineTo(d[0], d[1]) : e.moveTo(d[0], d[1]);
            }
            (e.closePath(), e.fill());
            const RA = [];
            for (let cA = 0; cA <= AA; cA++) {
              const d = cA / AA,
                BA = sA + d * (HA + oA),
                WA = qA(BA),
                x = 1 + O * 1.5 * (DA(d, 0.8, 1) - DA(1 - d, 0.86, 1) * 0.5);
              RA.push([D + (WA[0] - D) * x, U + (WA[1] - U) * x]);
            }
            (k < 9 * S && ((e.strokeStyle = "#FFFFFF"), (e.lineWidth = tA + 3 * S), e.stroke()),
              (e.fillStyle = Uq.ink),
              cV(e, RA, (cA) => tA * (0.8 + 0.3 * z(cA * 9 + v) * z(cA * 4 + 1)) * (0.45 + 0.55 * DA(gA(cA, 1 - cA), 0, 0.09))));
          };
        ((e.globalAlpha = K * DA(i, 0.05, 0.4)), (e.lineJoin = e.lineCap = "round"));
        const Q = T.x + MA * 5,
          M = X + tq((Q - X) * 0.55, -m * 0.62, m * 0.62),
          p = W * Math.sqrt(1 - Math.pow((M - X) / m, 2)) + 1.2 * S,
          J = tq(Q - M, -8, 8) * S;
        (t(M + J * 0.35, b + p + 4.6 * S, 3.9 * S, 3 * S, 1.3 + E, 0.1, 0.4, 1.7 * S),
          t(M + J, b + p + 11.2 * S, 2.2 * S, 1.8 * S, 4.1 + E, 0.1, 0.4, 1.4 * S),
          t(X, b, m, W, 0.6 + E * 0.4, 0.045, 0.3, 3 * S),
          (e.strokeStyle = Uq.ink));
        let u = X - (G / 2) * S;
        [...h].forEach((D, U) => {
          const [k, ...N] = Yq[D],
            v = IV[U % IV.length],
            O = ((v[0] + 1.6 * iV(U + E)) * vA) / 180,
            oA = aA(O),
            tA = z(O);
          (N.forEach((qA, AA) => {
            const sA = qA.map(([RA, cA], d) => {
              const BA = U * 40 + AA * 9 + d + E,
                WA = (RA - k / 2 + iV(BA) * 0.32) * S,
                x = (cA - 5 + iV(BA + 0.5) * 0.32) * S;
              return [u + (k / 2) * S + WA * oA - x * tA, b + v[1] * S + WA * tA + x * oA];
            });
            ((e.lineWidth = (2.45 + 0.35 * iV(U * 3 + AA)) * S), e.beginPath(), e.moveTo(sA[0][0], sA[0][1]));
            for (let RA = 1; RA < sA.length; RA++) {
              const cA = sA[RA - 1],
                d = sA[RA];
              if (D === "O") {
                const BA = sA[RA + 1];
                BA ? e.quadraticCurveTo(d[0], d[1], (d[0] + BA[0]) / 2, (d[1] + BA[1]) / 2) : e.lineTo(d[0], d[1]);
              } else {
                const BA = 0.045 * iV(U * 7 + AA * 3 + RA);
                e.quadraticCurveTo((cA[0] + d[0]) / 2 - (d[1] - cA[1]) * BA, (cA[1] + d[1]) / 2 + (d[0] - cA[0]) * BA, d[0], d[1]);
              }
            }
            e.stroke();
          }),
            (u += (k + g) * S));
        });
      }
      function qV(e, r, y, F) {
        const K = y || {},
          A = r.fx || {},
          i = K.layer;
        if (!(
          (A.zzz || 0) > 0.01 ||
          (A.hearts || 0) > 0.01 ||
          (A.stars || 0) > 0.01 ||
          (A.impactL || 0) > 0.01 ||
          (A.impactR || 0) > 0.01 ||
          (A.purr || 0) > 0.01 ||
          (A.meow || 0) > 0.01
        ))
          return;
        const h = F || fA(r),
          g = (((A.phase || 0) % 1) + 1) % 1,
          E = i !== "back",
          S = i !== "front";
        (e.save(), F || (e.translate(K.x || 0, K.y || 0), e.scale(K.scale || 1, K.scale || 1)));
        const G = dq(h.head),
          m = e.globalAlpha;
        if (A.stars > 0.01) {
          const _ = 24 * (0.7 + 0.3 * A.stars),
            t = h.head.y + 40,
            Q = [];
          for (let M = 0; M < 5; M++) {
            const p = (M / 5 + g) * HA;
            Q.push(dA(h.head.x + aA(p) * _, t + 1.5 * z(p * 2), h.head.z + z(p) * _));
          }
          Q.sort((M, p) => M.z - p.z);
          for (const M of Q) {
            if (M.z < h.head.z ? !S : !E) continue;
            const J = dq(M),
              u = 4.1 * (0.85 + (0.15 * (M.z - h.head.z)) / _) * Bq(0.4, 1, A.stars);
            ((e.globalAlpha = m * tq(A.stars * 1.5, 0, 1)),
              AV(
                e,
                () => {
                  e.beginPath();
                  for (let D = 0; D < 10; D++) {
                    const U = -vA / 2 + (D * vA) / 5,
                      k = D & 1 ? u * 0.52 : u;
                    D ? e.lineTo(J.x + aA(U) * k, J.y + z(U) * k) : e.moveTo(J.x + aA(U) * k, J.y + z(U) * k);
                  }
                  e.closePath();
                },
                Uq.amber,
                null,
                0,
              ));
          }
        }
        if (E && A.zzz > 0.01)
          for (let b = 0; b < 3; b++) {
            const _ = (g + b / 3) % 1,
              t = DA(_, 0, 0.18) * (1 - DA(_, 0.72, 1)) * A.zzz;
            if (t < 0.02) continue;
            const Q = Bq(2.4, 5.4, _),
              M = G.x + 17 + _ * 17 + z(_ * 7) * 2.2,
              p = G.y - 20 - _ * 30,
              J = -0.14 + 0.1 * z(_ * 6);
            ((e.globalAlpha = m * t),
              e.save(),
              e.translate(M, p),
              e.rotate(J),
              AV(
                e,
                () => {
                  (e.beginPath(), e.moveTo(-Q * 0.8, -Q), e.lineTo(Q * 0.8, -Q), e.lineTo(-Q * 0.8, Q), e.lineTo(Q * 0.8, Q));
                },
                null,
                "#3a3a3a",
                Bq(1.5, 2.2, _),
              ),
              e.restore());
          }
        if (E && A.hearts > 0.01)
          for (let b = 0; b < 3; b++) {
            const _ = (g + b / 3) % 1,
              t = DA(_, 0, 0.15) * (1 - DA(_, 0.7, 1)) * A.hearts;
            if (t < 0.02) continue;
            const Q = b === 1 ? -1 : 1,
              M = Bq(2.6, 4.8, DA(_, 0, 0.5)),
              p = G.x + Q * (22 + 9 * _ + 2.5 * z(_ * 9 + b)),
              J = G.y - 14 - _ * 32;
            ((e.globalAlpha = m * t), e.save(), e.translate(p, J), e.rotate(0.16 * z(_ * 8 + b)), e.scale(M, M));
            const u = () => {
              (e.beginPath(),
                e.moveTo(0, 1),
                e.bezierCurveTo(-1.5, -0.05, -1.15, -1.15, -0.5, -1.05),
                e.bezierCurveTo(-0.2, -1, 0, -0.75, 0, -0.5),
                e.bezierCurveTo(0, -0.75, 0.2, -1, 0.5, -1.05),
                e.bezierCurveTo(1.15, -1.15, 1.5, -0.05, 0, 1),
                e.closePath());
            };
            ((e.lineJoin = "round"),
              (e.strokeStyle = Uq.sticker),
              (e.lineWidth = 2.6 / M),
              u(),
              e.stroke(),
              (e.fillStyle = Uq.amber),
              e.fill(),
              e.restore());
          }
        if ((E && A.meow > 0.01 && yV(e, h, A, K, m), S && A.purr > 0.01)) {
          const b = dq(Oq(h.chest, h.head, 0.15)),
            _ = h.pelvis.x,
            t = h.chest.x,
            Q = gA(_ - 17, t - 18, G.x - 24),
            M = eA(_ + 17, t + 18, G.x + 24);
          e.lineCap = "round";
          for (const p of [-1, 1])
            for (let J = 0; J < 3; J++) {
              const u = (g * 2 + J / 3) % 1,
                D = 29 + u * 11,
                U = DA(u, 0, 0.25) * (1 - DA(u, 0.55, 1)) * A.purr;
              if (U < 0.02) continue;
              ((e.globalAlpha = m * U), (e.strokeStyle = Uq.grey), (e.lineWidth = 1.5));
              const k = 0.3;
              (e.beginPath(), e.arc(p > 0 ? M - 24 : Q + 24, b.y, D, p > 0 ? -k : vA - k, p > 0 ? k : vA + k), e.stroke());
            }
        }
        const W = h._.F.dir(dA(0, 0, 1)),
          T = A.impactL || 0,
          MA = A.impactR || 0,
          X = T > 0.01 && MA > 0.01;
        if (W.z > 0.1 ? E : S)
          for (const [b, _] of X
            ? [[eA(T, MA), Oq(h.legFL.foot, h.legFR.foot, 0.5)]]
            : [
                [T, h.legFL.foot],
                [MA, h.legFR.foot],
              ]) {
            if (b < 0.01) continue;
            const t = _,
              Q = r.root.y,
              M = (X ? 17 : 11) + (1 - b) * 7,
              p = (3 + 5 * b) * (X ? 1.15 : 1),
              J = NA(W.x, W.z);
            ((e.globalAlpha = m * tq(b * 1.8, 0, 1)), (e.lineCap = "round"));
            for (const u of [0, 1]) {
              e.beginPath();
              for (let D = -2; D <= 2; D++) {
                const U = J + D * 0.62,
                  k = D & 1 ? 0.6 : 1,
                  N = z(U),
                  v = aA(U);
                (e.moveTo(t.x + N * M, (t.z + v * M) * B - Q * $), e.lineTo(t.x + N * (M + p * k), (t.z + v * (M + p * k)) * B - Q * $));
              }
              ((e.strokeStyle = u ? "#2b2b2b" : Uq.sticker), (e.lineWidth = u ? 2 : 4.4), e.stroke());
            }
          }
        e.restore();
      }
      function xV(e, r, y) {
        const F = 1 / y,
          K = (A, i) => {
            ((e.strokeStyle = i),
              (e.lineWidth = eA(1.1, 1.4 * F)),
              e.beginPath(),
              A.forEach((h, g) => {
                const E = dq(h);
                g ? e.lineTo(E.x, E.y) : e.moveTo(E.x, E.y);
              }),
              e.stroke(),
              (e.fillStyle = "#fff"),
              A.forEach((h) => {
                const g = dq(h);
                (e.beginPath(), e.arc(g.x, g.y, eA(1.15, 1.5 * F), 0, HA), e.fill(), (e.lineWidth = eA(0.5, 0.7 * F)), e.stroke());
              }));
          };
        ((e.lineCap = e.lineJoin = "round"),
          K([r.chest, r.legFL.hip, r.legFL.knee, r.legFL.paw, r.legFL.toe], "#33b5e5"),
          K([r.pelvis, r.legBL.hip, r.legBL.knee, r.legBL.paw, r.legBL.toe], "#33b5e5"),
          K([r.chest, r.legFR.hip, r.legFR.knee, r.legFR.paw, r.legFR.toe], "#ff5d73"),
          K([r.pelvis, r.legBR.hip, r.legBR.knee, r.legBR.paw, r.legBR.toe], "#ff5d73"),
          K([r.pelvis].concat(r.tail), "#b07cff"),
          K([r.head, r.earL.base, r.earL.tip], "#5fd38d"),
          K([r.head, r.earR.base, r.earR.tip], "#5fd38d"),
          K([r.pelvis, r.spine, r.chest, r.neck, r.head], "#EAB73C"));
      }
      // Hands the pose to the native rig, in the order of CatPose (Sources/kernels.h).
      function send(r, A) {
        const p = native.pose;
        let i = 0;
        const a = r.root, b = r.pelvis, c = r.chest, d = r.head, t = r.tail, y = r.eyes;
        ((p[0] = a.x), (p[1] = a.y), (p[2] = a.z), (p[3] = a.yaw), (p[4] = a.pitch), (p[5] = a.roll), (p[6] = a.pivotY || 0), (p[7] = a.squash == null ? 1 : a.squash));
        ((p[8] = b.x), (p[9] = b.y), (p[10] = b.z), (p[11] = b.roll || 0), (p[12] = c.x), (p[13] = c.y), (p[14] = c.z), (p[15] = c.roll || 0));
        ((p[16] = d.x), (p[17] = d.y), (p[18] = d.z), (p[19] = d.yaw), (p[20] = d.pitch), (p[21] = d.roll));
        ((p[22] = r.earL.pitch || 0), (p[23] = r.earL.splay || 0), (p[24] = r.earR.pitch || 0), (p[25] = r.earR.splay || 0), (i = 26));
        for (const l of [r.legFL, r.legFR, r.legBL, r.legBR]) ((p[i++] = l.x), (p[i++] = l.y), (p[i++] = l.z), (p[i++] = l.curl || 0));
        ((p[42] = t.lift), (p[43] = t.side), (p[44] = t.curlUp || 0), (p[45] = t.curlSide || 0), (p[46] = t.wave || 0), (p[47] = t.phase || 0), (p[48] = t.ground == null ? 1 : t.ground));
        ((p[49] = y.open), (p[50] = y.lookX || 0), (p[51] = y.lookY || 0), (p[52] = y.happy || 0), (p[53] = y.dizzy || 0), (p[54] = y.phase || 0));
        ((p[55] = (r.mouth && r.mouth.open) || 0), (p[56] = r.spinner.alpha || 0), (p[57] = r.spinner.phase || 0));
        ((p[58] = r.shadow.alpha), (p[59] = r.shadow.scale == null ? 1 : r.shadow.scale), (p[60] = A));
        native.rig();
      }
      // uV with the native rig: the skeleton is only needed here for effects and for showing the bones.
      function nativeDraw(e, r, F, K, A) {
        const f = r.fx || {},
          on = F.fx !== !1 && Math.max(f.zzz || 0, f.hearts || 0, f.stars || 0, f.impactL || 0, f.impactR || 0, f.purr || 0, f.meow || 0) > 0.01,
          x = F.x || 0,
          y = F.y || 0,
          g = on || F.debug ? fA(r) : null;
        (send(r, A), e.save(), e.translate(x, y), e.scale(K, K), e.native(12), on && qV(e, r, { layer: "back" }, g), e.native(13), e.native(15), e.native(14));
        (on && qV(e, r, { layer: "front", view: F.view && [(F.view[0] - x) / K, (F.view[1] - y) / K, (F.view[2] - x) / K, (F.view[3] - y) / K] }, g),
          F.debug && xV(e, g, K),
          e.restore());
        return g;
      }
      function uV(e, r, y) {
        const F = y || {},
          K = F.scale || 1;
        (Eq(F.coat), iq.pose && (r = iq.pose(r, gq)));
        let A = K;
        if (e.getTransform) {
          const E = e.getTransform();
          A *= uA(E.a, E.b) || 1;
        }
        if (native && e.native && jA === QV.black) return nativeDraw(e, r, F, K, A);
        const i = A > 3,
          h = i ? 1 : 2,
          g = fA(r);
        return (
          fq(g, r, !1),
          e.save(),
          e.translate(F.x || 0, F.y || 0),
          e.scale(K, K),
          F.shadow !== !1 && Aq(e, r, i),
          F.fx !== !1 && qV(e, r, { layer: "back" }, g),
          i && fq(g, r, !0),
          bq(h),
          bA(A, h, g, r),
          F.outline !== !1 && ((e.fillStyle = Uq.sticker), Xq(e, Pq(YA, OA.outline, 6)), e.fill()),
          (e.fillStyle = jA.fur),
          Xq(e, Pq(YA, 0, 1)),
          e.fill(),
          iq.paint && (e.save(), e.clip(), iq.paint(e, g, r, gq, { hi: i, coat: jA }), e.restore(), Xq(e, Pq(YA, 0, 1))),
          jA.stripe && (e.save(), e.clip(), sV(e, g, r, i), e.restore()),
          DV(e, g, r, A / 1, i),
          F.rim !== !1 && zq(e, A, g),
          F.fx !== !1 &&
            qV(
              e,
              r,
              {
                layer: "front",
                view: F.view && [
                  (F.view[0] - (F.x || 0)) / K,
                  (F.view[1] - (F.y || 0)) / K,
                  (F.view[2] - (F.x || 0)) / K,
                  (F.view[3] - (F.y || 0)) / K,
                ],
              },
              g,
            ),
          F.debug && xV(e, g, K),
          e.restore(),
          g
        );
      }
      const gq = {
          V: dA,
          add: yq,
          sub: pA,
          dot: Wq,
          len: EV,
          nrm: Fq,
          lerpV: Oq,
          cross: hV,
          bez: VV,
          rot: lV,
          mix: Bq,
          clamp: tq,
          smooth: DA,
          project: dq,
          decal: CV,
          strokeDecal: BV,
          band: Tq,
          inkLine: cV,
          sticker: AV,
          LETTERS: Yq,
          COL: Uq,
          SE: B,
          CE: $,
          TAU: HA,
          depthAt: hq,
          BODY: FA,
          TAIL: Qq,
          SKULL: lA,
          EARL: _A,
          EARR: P,
          get DIM() {
            return OA;
          },
          hp: (e, r, y, F) => e._.hp(r, y, F),
          dir: (e, r) => e._.F.dir(r),
          up: (e) => e._.up,
          back: (e) => e._.back,
          spine: (e, r) => VV(e.pelvis, e._.mid, e.chest, r),
          lump: (e, r, y, F, K, A, i, h) => {
            const g = r.headAxes,
              E = dq(r._.hp(y, F, K)),
              S = [dq(g.x), dq(g.y), dq(g.z)],
              G = [A, i, h];
            for (let m = 0; m < 40; m++) {
              const W = (m / 40) * HA,
                T = aA(W),
                MA = z(W);
              let X = 0,
                b = 0,
                _ = 0;
              const t = S.map((Q, M) => {
                const p = (Q.x * T + Q.y * MA) * G[M];
                return ((_ += p * p), p);
              });
              ((_ = rq(_) || 1),
                S.forEach((Q, M) => {
                  ((X += (Q.x * G[M] * t[M]) / _), (b += (Q.y * G[M] * t[M]) / _));
                }),
                m ? e.lineTo(E.x + X, E.y + b) : e.moveTo(E.x + X, E.y + b));
            }
            e.closePath();
          },
        },
        $q = {
          solve: (
            (e) =>
            (r, ...y) => (Eq(), e(iq.pose ? iq.pose(r, gq) : r, ...y))
          )(fA),
          draw: uV,
          drawFx: qV,
          project: dq,
          addAnimal: XA,
          ANIMALS: wV,
          get animal() {
            return QV[Jq].animal || "cat";
          },
          get DIM() {
            return OA;
          },
          COLORS: Uq,
          COATS: QV,
          ELEVATION: nV,
          get coat() {
            return Jq;
          },
          set coat(e) {
            QV[e] && (Jq = e);
          },
        };
      ((JA.CatRig = $q), typeof module < "u" && (module.exports = $q));
})(globalThis);
(function (JA) {
      const Rq = JA.CatPose || (typeof require < "u" ? require("./pose.js") : null),
        { make: nV, DEG: B } = Rq,
        $ = Math.PI * 2,
        z = (q) => Math.sin(q * $),
        aA = (q) => Math.cos(q * $),
        rq = (q, V = 0, c = 1) => (q < V ? V : q > c ? c : q),
        Vq = (q, V, c) => q + (V - q) * c,
        gA = (q, V, c) => ((c = rq((c - q) / (V - q))), c * c * (3 - 2 * c)),
        eA = (q) => q - Math.floor(q),
        vA = (q, V, c) => {
          const a = Math.abs(q - V) / c;
          return a >= 1 ? 0 : (1 + Math.cos(a * Math.PI)) / 2;
        },
        uA = (q, V, c, a) => gA(V, V + a, q) * (1 - gA(c - a, c, q)),
        NA = (q) => {
          const V = {};
          for (const c in q) V[c] = Object.assign({}, q[c]);
          return V;
        },
        HA = (q, V) => Rq.merge(NA(q), V),
        Uq = (q, V) => {
          for (const c in V) for (const a in V[c]) q[c][a] += V[c][a];
          return q;
        };
      function Iq(q, V = {}) {
        const c = q.length,
          a = q.map((j) => j[0]),
          C = Object.keys(q[0][1]),
          I = {};
        for (const j of C) {
          I[j] = {};
          for (const EA in q[0][1][j]) {
            const Z = q.map((lA) => lA[1][j][EA]),
              QA = [],
              FA = new Array(c).fill(0),
              Qq = new Array(c).fill(0);
            for (let lA = 0; lA < c - 1; lA++) QA.push((Z[lA + 1] - Z[lA]) / (a[lA + 1] - a[lA]));
            for (let lA = 1; lA < c - 1; lA++) {
              if (q[lA][2] === "hit") {
                ((FA[lA] = 2 * QA[lA - 1]), (Qq[lA] = 0));
                continue;
              }
              if (QA[lA - 1] * QA[lA] > 0) {
                const _A = a[lA] - a[lA - 1],
                  P = a[lA + 1] - a[lA],
                  Zq = 2 * P + _A,
                  fq = P + 2 * _A;
                FA[lA] = Qq[lA] = (Zq + fq) / (Zq / QA[lA - 1] + fq / QA[lA]);
              }
            }
            I[j][EA] = { v: Z, mi: FA, mo: Qq };
          }
        }
        const L = (j, EA) => {
          let Z = 0;
          for (; Z < c - 2 && EA >= a[Z + 1];) Z++;
          const QA = a[Z + 1] - a[Z],
            FA = rq((EA - a[Z]) / QA),
            Qq = FA * FA,
            lA = Qq * FA;
          return (2 * lA - 3 * Qq + 1) * j.v[Z] + (lA - 2 * Qq + FA) * QA * j.mo[Z] + (3 * Qq - 2 * lA) * j.v[Z + 1] + (lA - Qq) * QA * j.mi[Z + 1];
        };
        return (j) => {
          const EA = {};
          for (const Z of C) {
            const QA = V[Z] || 0,
              FA = QA ? rq(j - QA * gA(0, 3 * QA, j) * (1 - gA(1 - 3 * QA, 1, j))) : j;
            EA[Z] = {};
            for (const Qq in I[Z]) EA[Z][Qq] = L(I[Z][Qq], FA);
          }
          return EA;
        };
      }
      const QV = (q) => Rq.merge(nV({ pelvis: { y: 28, z: -16.5 }, chest: { y: 29.5, z: 14 }, head: { y: 53, z: 23 } }), q || {}),
        mq = QV({ tail: { lift: 50 * B, curlUp: 55 * B, side: 0, curlSide: 0 } });
      function wV(q) {
        const V = NA(mq),
          c = 0.5 - 0.5 * aA(2 * q);
        ((V.chest.y += 0.9 * c),
          (V.pelvis.y += 0.5 * c),
          (V.head.y += 1.4 * (0.5 - 0.5 * aA(2 * q - 0.08))),
          (V.head.x += 0.9 * z(q)),
          (V.head.yaw += 6 * B * vA(q, 0.62, 0.2)),
          (V.head.roll += 4 * B * vA(q, 0.62, 0.22)),
          (V.pelvis.x += 0.7 * z(q)),
          (V.chest.x += 0.7 * z(q)),
          (V.tail.side += 14 * B * z(q)),
          (V.tail.curlSide += 30 * B * z(q - 0.14)),
          (V.tail.curlUp += 8 * B * z(2 * q - 0.2)),
          (V.eyes.open = 1 - vA(q, 0.3, 0.035) - 0));
        const a = vA(q, 0.545, 0.022) + 0.7 * vA(q, 0.6, 0.022);
        return ((V.earL.splay += 24 * B * a), (V.earL.pitch += 14 * B * a), V);
      }
      const Jq = wV(0),
        jA = { stride: 40, duty: 0.62 },
        iq = { legBL: 0, legFL: 0.25, legBR: 0.5, legFR: 0.75 };
      function OA(q, V, c, a) {
        q = eA(q);
        const C = (V * c) / 2;
        if (q < c) return { z: C - V * q, y: 0, curl: 0, swing: 0 };
        const I = (q - c) / (1 - c),
          L = 1 - c,
          j = -V * L,
          EA = I * I,
          Z = EA * I,
          QA = (2 * Z - 3 * EA + 1) * -C + (Z - 2 * EA + I) * j + (3 * EA - 2 * Z) * C + (Z - EA) * j,
          FA = a * Math.pow(Math.sin(Math.PI * Math.pow(I, 0.85)), 1.25);
        return { z: QA, y: FA, curl: Math.pow(Math.sin(Math.PI * Math.pow(I, 0.7)), 2), swing: Math.sin(Math.PI * I) };
      }
      function Eq(q) {
        const V = QV();
        for (const c in iq) {
          const a = OA(q - iq[c], jA.stride, jA.duty, c[3] === "F" ? 10.5 : 9),
            C = c[4] === "L" ? 1 : -1,
            I = V[c];
          ((I.z += a.z), (I.y = a.y), (I.curl = 0.8 * a.curl), (I.x = C * (8.6 - 1.4 * a.swing)));
        }
        return (
          (V.pelvis.y = 27.4 + 1.3 * aA(2 * q - 0.62)),
          (V.chest.y = 29 + 1.3 * aA(2 * q - 0.62 - 0.5)),
          (V.pelvis.x = 1.6 * aA(q - 0.31)),
          (V.chest.x = 1.4 * aA(q - 0.56)),
          (V.pelvis.roll = 6 * B * aA(q - 0.31)),
          (V.chest.roll = 5 * B * aA(q - 0.56)),
          (V.head.y = 52 + 1.2 * aA(2 * q - 1.28)),
          (V.head.z = 24.5 + 0.8 * aA(2 * q - 0.3)),
          (V.head.x = 1 * aA(q - 0.62)),
          (V.head.pitch = 3 * B + 2.2 * B * aA(2 * q - 0.2)),
          (V.head.roll = -2 * B * aA(q - 0.6)),
          (V.earL.pitch = V.earR.pitch = 5 * B + 3 * B * aA(2 * q - 0.45)),
          Object.assign(V.tail, {
            lift: 48 * B + 4 * B * aA(2 * q - 0.8),
            curlUp: 62 * B + 9 * B * aA(2 * q - 1.05),
            side: 12 * B * aA(q - 0.45),
            curlSide: 30 * B * aA(q - 0.68),
          }),
          V
        );
      }
      const XA = { stride: 100, duty: 0.27 },
        tq = { legBL: 0, legBR: 0.07, legFR: 0.43, legFL: 0.51 };
      function DA(q) {
        const V = QV(),
          c = aA(q - 0.36),
          a = 0.5 + 0.5 * aA(2 * q - 0.74);
        for (const C in tq) {
          const I = C[3] === "F",
            L = C[4] === "L" ? 1 : -1,
            j = OA(q - tq[C], XA.stride, XA.duty, I ? 13 : 12),
            EA = V[C];
          ((EA.z = (I ? 22 : -16) + j.z), (EA.y = j.y), (EA.curl = 0.9 * j.curl), (EA.x = L * (I ? 7.5 : 9)));
        }
        return (
          (V.pelvis.y = 26 + 4 * a + 4.5 * aA(q - 0.86)),
          (V.chest.y = 27 + 4 * a + 4 * aA(q - 0.3)),
          (V.pelvis.z = -16 - 4.5 * c),
          (V.chest.z = 14 + 5 * c),
          (V.head.y = 47 + 4 * a + 2.6 * aA(q - 0.36)),
          (V.head.z = 27 + 5 * c),
          (V.head.pitch = 7 * B - 6 * B * aA(q - 0.42)),
          (V.earL.pitch = V.earR.pitch = 18 * B + 7 * B * aA(q - 0.62)),
          (V.earL.splay = V.earR.splay = 6 * B),
          Object.assign(V.tail, {
            lift: 20 * B + 13 * B * aA(q - 0.16),
            curlUp: 12 * B + 28 * B * aA(q - 0.42),
            side: 5 * B * z(q),
            curlSide: 10 * B * z(q - 0.15),
            wave: 0.1,
            phase: -$ * q,
          }),
          (V.shadow.scale = 1 - 0.1 * a),
          (V.shadow.alpha = 1 - 0.15 * a),
          V
        );
      }
      const Bq = nV({
        pelvis: { y: 14, z: -6 },
        chest: { y: 33, z: 3.5 },
        head: { y: 62.5, z: 12, yaw: 0.47, roll: 0.15, pitch: -0.04 },
        legFL: { x: 7.5, z: 18 },
        legFR: { x: -7.5, z: 18 },
        legBL: { x: 16, z: 8 },
        legBR: { x: -16, z: 8 },
        tail: { lift: 0, side: 2.35, curlUp: 0, curlSide: -2.1 },
      });
      function dA(q) {
        const V = NA(Bq),
          c = 0.5 - 0.5 * aA(2 * q);
        ((V.chest.y += 0.9 * c),
          (V.head.y += 1.3 * (0.5 - 0.5 * aA(2 * q - 0.08))),
          (V.head.x += 0.5 * z(q)),
          (V.head.roll += 3 * B * z(q)),
          (V.tail.curlSide += 16 * B * z(q - 0.1)),
          (V.tail.side += 4 * B * z(q)),
          (V.tail.curlUp += 14 * B * vA(q, 0.55, 0.13)),
          (V.eyes.open = 1 - vA(q, 0.4, 0.035)));
        const a = vA(q, 0.7, 0.025);
        return ((V.earR.splay += 22 * B * a), (V.earR.pitch += 12 * B * a), V);
      }
      function yq(q) {
        const V = NA(Bq),
          c = 0.5 - 0.5 * aA(2 * q);
        ((V.chest.y += 0.8 * c), (V.head.y += 1.3 * (0.5 - 0.5 * aA(2 * q - 0.08))));
        const a = uA(q, 0.12, 0.46, 0.09),
          C = uA(q, 0.58, 0.92, 0.09);
        return (
          (V.head.roll += 9 * B * a - 8 * B * C),
          (V.head.x += 1.6 * a - 1.4 * C),
          (V.earL.splay += 5 * B * a),
          (V.earR.splay += 5 * B * C),
          (V.eyes.lookX = 0),
          (V.eyes.open = 1 - vA(q, 0.53, 0.03)),
          (V.tail.curlSide += 16 * B * z(q - 0.1)),
          (V.tail.side += 4 * B * z(q)),
          (V.spinner.alpha = 1),
          (V.spinner.phase = eA(0.75 + 4 * q)),
          V
        );
      }
      const pA = nV({
        pelvis: { x: 6, y: 12, z: -15 },
        chest: { x: -2, y: 12, z: 5 },
        head: { x: 4, y: 14, z: 22, yaw: 52 * B, pitch: 10 * B, roll: 14 * B },
        earL: { pitch: 8 * B, splay: 6 * B },
        earR: { pitch: 8 * B, splay: 4 * B },
        legFL: { x: 13, z: 9, curl: 1 },
        legFR: { x: -4, z: 16, curl: 1 },
        legBL: { x: 17, z: 1, curl: 0.6 },
        legBR: { x: -9, z: -10, curl: 0.6 },
        tail: { lift: -10 * B, side: 84 * B, curlUp: 0, curlSide: 140 * B },
        eyes: { open: 0 },
        shadow: { scale: 1.05 },
      });
      function Wq(q) {
        const V = NA(pA),
          c = 0.5 - 0.5 * aA(q);
        ((V.root.squash = 1 + 0.035 * c),
          (V.chest.y += 1.3 * c),
          (V.pelvis.y += 1 * c),
          (V.head.y += 0.7 * (0.5 - 0.5 * aA(q - 0.08))),
          (V.tail.curlSide += 5 * B * c));
        const a = vA(q, 0.72, 0.03) + 0.6 * vA(q, 0.79, 0.03);
        return ((V.earL.splay += 14 * B * a), (V.fx.zzz = 1), (V.fx.phase = q), V);
      }
      const EV = Wq(0),
        Fq = (() => {
          const q = HA(Bq, { eyes: { open: 1 }, head: { pitch: 3 * B } }),
            V = HA(Bq, {
              pelvis: { y: 11, z: -12 },
              chest: { y: 12, z: 6 },
              head: { y: 32, z: 16, pitch: 6 * B, yaw: 8 * B },
              legFL: { x: 8, z: 24 },
              legFR: { x: -8, z: 24 },
              legBL: { x: 13, z: -5 },
              legBR: { x: -12, z: -6 },
              tail: { side: 112 * B, curlSide: 0 },
              eyes: { open: 0.78 },
            }),
            c = HA(pA, {
              pelvis: { y: 13 },
              head: { y: 22, x: 5, z: 21, yaw: 36 * B, roll: 5 * B, pitch: 2 * B },
              chest: { y: 13 },
              legFL: { z: 19, curl: 0.6 },
              legFR: { z: 19, curl: 0.6 },
              tail: { curlSide: 100 * B },
              eyes: { open: 0.08 },
            }),
            a = HA(EV, { root: { squash: 0.95 }, head: { y: 13.2 }, fx: { zzz: 0 } });
          return Iq(
            [
              [0, Jq],
              [0.26, q],
              [0.36, HA(q, { head: { y: 61 } })],
              [0.58, V],
              [0.78, c],
              [0.9, a],
              [1, EV],
            ],
            { tail: 0.05, earL: 0.03, earR: 0.03, head: 0.02 },
          );
        })();
      function Oq(q) {
        const V = Fq(q);
        return (
          (V.eyes.open *= 1 - vA(q, 0.33, 0.045)),
          (V.legBL.y += 3.5 * vA(q, 0.12, 0.07)),
          (V.legBR.y += 3.5 * vA(q, 0.19, 0.07)),
          (V.legFL.y += 3 * vA(q, 0.43, 0.05)),
          (V.legFR.y += 3 * vA(q, 0.5, 0.05)),
          (V.fx.zzz = gA(0.92, 1, q)),
          (V.fx.phase = 0),
          V
        );
      }
      const hV = (() => {
        const q = HA(pA, { head: { y: 24, x: 8, yaw: 26 * B, roll: 4 * B, pitch: 0 }, eyes: { open: 0.55 }, fx: { zzz: 0 } }),
          V = HA(Jq, {
            pelvis: { y: 21, z: -14 },
            chest: { y: 19, z: 7 },
            head: { y: 40, z: 18, pitch: 4 * B },
            legFL: { z: 20 },
            legFR: { z: 20 },
            tail: { lift: 30 * B, side: 20 * B, curlSide: 30 * B },
            eyes: { open: 0.6 },
          }),
          c = HA(Jq, {
            pelvis: { y: 32, z: -18 },
            chest: { y: 13, z: 7 },
            head: { y: 27, z: 21, pitch: -8 * B },
            legFL: { x: 11, z: 38 },
            legFR: { x: -11, z: 38 },
            legBL: { x: 11, z: -18 },
            legBR: { x: -11, z: -18 },
            earL: { pitch: 13 * B, splay: 10 * B },
            earR: { pitch: 13 * B, splay: 10 * B },
            tail: { lift: 88 * B, curlUp: 55 * B },
            eyes: { open: 0 },
          }),
          a = HA(c, {
            pelvis: { y: 33.5, z: -19 },
            chest: { y: 11.5 },
            head: { y: 25, pitch: -14 * B },
            legFL: { z: 40 },
            legFR: { z: 40 },
            tail: { lift: 96 * B, curlUp: 40 * B },
          }),
          C = HA(Jq, { pelvis: { y: 27 }, chest: { y: 31, z: 15 }, head: { y: 55, z: 24, pitch: -3 * B }, eyes: { open: 0.35 } });
        return Iq(
          [
            [0, EV],
            [0.13, q],
            [0.2, HA(q, { head: { y: 24.6 } })],
            [0.34, V],
            [0.46, c],
            [0.6, a],
            [0.74, C],
            [0.9, HA(Jq, {})],
            [1, Jq],
          ],
          { tail: 0.035, earL: 0.025, earR: 0.025 },
        );
      })();
      function VV(q) {
        const V = hV(q);
        ((V.fx.zzz = 1 - gA(0, 0.09, q)),
          (V.fx.phase = 0),
          (V.legFL.y += 4 * vA(q, 0.27, 0.05) + 3 * vA(q, 0.4, 0.05) + 5 * vA(q, 0.66, 0.05)),
          (V.legFR.y += 4 * vA(q, 0.31, 0.05) + 3 * vA(q, 0.43, 0.05) + 5 * vA(q, 0.7, 0.05)));
        const c = uA(q, 0.44, 0.62, 0.05) * Math.sin(q * 230);
        return ((V.tail.curlSide += 8 * B * c), lV(V, q, 0.76, 0.93, 3.5), (V.eyes.open *= 1 - vA(q, 0.17, 0.03)), V);
      }
      function lV(q, V, c, a, C) {
        if (V <= c || V >= a) return;
        const I = (V - c) / (a - c),
          L = Math.pow(Math.sin(Math.PI * I), 1.2),
          j = z(C * I),
          EA = z(C * I - 0.16);
        ((q.head.roll += 15 * B * L * j),
          (q.head.yaw += 13 * B * L * j),
          (q.earL.splay += 20 * B * L * (0.6 - EA)),
          (q.earR.splay += 20 * B * L * (0.6 + EA)),
          (q.chest.roll += 4 * B * L * z(C * I - 0.1)),
          (q.tail.curlSide -= 14 * B * L * z(C * I - 0.3)),
          (q.eyes.open *= 1 - 0.95 * gA(0, 0.2, I) * (1 - gA(0.8, 1, I))));
      }
      const dq = 0.4,
        aq = { x: 5, z: 40 };
      function YV(q) {
        const V = NA(q);
        for (const a of ["ear", "leg"])
          for (const C in q)
            if (C.startsWith(a) && C.endsWith("L")) {
              const I = C.slice(0, -1) + "R";
              ((V[C] = Object.assign({}, q[I])), (V[I] = Object.assign({}, q[C])));
            }
        for (const a in V) for (const C of ["x", "yaw", "roll", "side", "curlSide", "lookX"]) C in V[a] && (V[a][C] = -V[a][C] || 0);
        const c = V.fx.impactL;
        return ((V.fx.impactL = V.fx.impactR), (V.fx.impactR = c), V);
      }
      const fA = (q, V) => {
          const c = V
            ? HA(q, {
                root: { yaw: 24 * B },
                pelvis: { x: 0, y: 21, z: -13 },
                chest: { x: -4, y: 36, z: 7, roll: 10 * B },
                head: { x: -9, y: 57, z: 14, yaw: 2 * B, pitch: 2 * B, roll: -16 * B },
                legFL: { x: 38, y: 55, z: 10, curl: 0.1 },
              })
            : HA(q, {
                root: { yaw: 0 },
                pelvis: { x: 0, y: 21, z: -15 },
                chest: { x: -4, y: 36, z: 2, roll: 10 * B },
                head: { x: -9, y: 57, z: 6, yaw: 4 * B, pitch: 2 * B, roll: -14 * B },
                legFL: { x: 27, y: 47, z: 26, curl: 0.15 },
              });
          Rq.merge(c, { legFR: { z: 16 }, earL: { pitch: 10 * B }, earR: { pitch: 10 * B }, tail: { side: -10 * B, curlSide: -24 * B } });
          const a = HA(q, {
              pelvis: { x: 0, y: 26.5, z: -12 },
              chest: { x: 2, y: 20.5, z: 18, roll: 7 * B },
              head: { x: 0, y: 39, z: 25, yaw: 6 * B, pitch: 14 * B, roll: 5 * B },
              legFL: { x: aq.x, y: 0, z: aq.z, curl: 0 },
              legFR: { z: 16 },
              earL: { pitch: 24 * B, splay: 6 * B },
              earR: { pitch: 24 * B, splay: 6 * B },
              tail: { lift: 60 * B, side: 4 * B, curlSide: 4 * B },
            }),
            C = HA(a, { chest: { y: 19.8 }, head: { y: 38 }, legFL: { z: aq.z + 0.6 } }),
            I = HA(q, { chest: { y: 28, z: 14.5 }, head: { y: 50, z: 23.5, pitch: 4 * B }, legFL: { x: 9, y: 7, z: 25, curl: 0.5 } });
          return Iq(
            [
              [0, q],
              [0.24, c],
              [dq, a, "hit"],
              [0.55, C],
              [0.76, I],
              [1, q],
            ],
            { tail: 0.07, earL: 0.03, earR: 0.03 },
          );
        },
        ZA = (q) => {
          const V = fA(q, !0),
            c = fA(q, !1);
          return (a, C) => Rq.lerp(c(a), V(a), C);
        },
        eq = ZA(Jq),
        CA = ZA(YV(Jq)),
        LA = -45 * B;
      function IA(q, V, c) {
        let a = (c > 0 ? eq : CA)(q, V);
        const C = Math.cos(a.root.yaw),
          I = Math.sin(a.root.yaw);
        for (const L of ["legFR", "legBL", "legBR"]) {
          const j = a[L],
            EA = j.x,
            Z = j.z;
          ((j.x = EA * C - Z * I), (j.z = Z * C + EA * I));
        }
        return (
          (a.fx.impactL = q < dq ? 0 : Math.pow(rq(1 - (q - dq) / 0.36), 1.4)),
          q >= dq && (a.fx.phase = q < 1 ? rq((q - dq) / 0.36) : 0),
          c > 0 ? a : YV(a)
        );
      }
      const UA = (q, V) => Math.max(gA(-0.6, 0.6, -V * Math.sin(q)), gA(-0.1, 0.6, -Math.cos(q))),
        mA = (q, V = LA) => IA(q, UA(V, 1), 1),
        lq = (q, V = LA) => IA(q, UA(V, -1), -1),
        xq = (() => {
          const q = (L, j) => HA(Jq, Object.assign(L, { legFL: j, legFR: Object.assign({}, j, { x: -j.x }) })),
            V = q(
              {
                pelvis: { y: 22, z: -15 },
                chest: { y: 25, z: 9 },
                head: { x: 0, y: 46, z: 19, pitch: 6 * B },
                earL: { pitch: 8 * B },
                earR: { pitch: 8 * B },
              },
              { x: 11, y: 4, z: 19, curl: 0.5 },
            ),
            c = q(
              {
                pelvis: { x: 0, y: 21, z: -13 },
                chest: { x: 0, y: 43, z: 0 },
                head: { x: 0, y: 65, z: 6, yaw: 0, pitch: -4 * B, roll: 0 },
                earL: { pitch: 10 * B, splay: 8 * B },
                earR: { pitch: 10 * B, splay: 8 * B },
                tail: { lift: 25 * B, curlUp: 50 * B, side: 0, curlSide: 0 },
                eyes: { open: 1.12 },
              },
              { x: 39, y: 58, z: 9, curl: 0.1 },
            ),
            a = q(
              {
                pelvis: { x: 0, y: 28, z: -11 },
                chest: { x: 0, y: 19.5, z: 18 },
                head: { x: 0, y: 37, z: 26, yaw: 0, pitch: 16 * B, roll: 0 },
                earL: { pitch: 28 * B, splay: 10 * B },
                earR: { pitch: 28 * B, splay: 10 * B },
                tail: { lift: 72 * B, side: 0, curlSide: 0 },
              },
              { x: 7.5, y: 0, z: aq.z, curl: 0 },
            ),
            C = HA(a, { chest: { y: 18.6 }, head: { y: 35.5 } }),
            I = q({ chest: { y: 28, z: 14.5 }, head: { x: 0, y: 50, z: 23.5, pitch: 4 * B } }, { x: 9.5, y: 6, z: 25, curl: 0.5 });
          return Iq(
            [
              [0, Jq],
              [0.07, V],
              [0.27, c],
              [dq, a, "hit"],
              [0.56, C],
              [0.78, I],
              [1, Jq],
            ],
            { tail: 0.07, earL: 0.03, earR: 0.03 },
          );
        })();
      function Mq(q, V = LA) {
        const c = xq(q),
          a = -38 * B * Math.sin(V) * gA(0.04, 0.24, q) * (1 - gA(0.28, dq, q));
        c.root.yaw += a;
        for (const C of ["legBL", "legBR"]) {
          const I = c[C],
            L = I.x,
            j = I.z;
          ((I.x = L * Math.cos(a) - j * Math.sin(a)), (I.z = j * Math.cos(a) + L * Math.sin(a)));
        }
        return (
          (c.fx.impactL = c.fx.impactR = q < dq ? 0 : Math.pow(rq(1 - (q - dq) / 0.36), 1.4)),
          q >= dq && (c.fx.phase = q < 1 ? rq((q - dq) / 0.36) : 0),
          c
        );
      }
      function vq(q, V, c, a, C, I, L) {
        for (const j in L) {
          const EA = eA(V / c - L[j]),
            Z = q[j];
          let QA,
            FA = 0,
            Qq = 0;
          if (EA < a) QA = c * (a / 2 - EA);
          else {
            const P = (EA - a) / (1 - a);
            ((QA = c * a * (gA(0, 1, P) - 0.5)), (FA = Math.sin(Math.PI * P)), (Qq = FA * FA));
          }
          QA *= I;
          const lA = Z.x,
            _A = Z.z;
          ((Z.x = lA * Math.cos(QA) + _A * Math.sin(QA)),
            (Z.z = _A * Math.cos(QA) - lA * Math.sin(QA)),
            (Z.y += C * I * FA),
            (Z.curl = Math.max(Z.curl, 0.9 * I * Qq)));
        }
      }
      const pq = { legFL: 0, legBR: 0.04, legFR: 0.5, legBL: 0.54 },
        oq = (() => {
          const q = HA(Jq, { chest: { y: 27 }, head: { y: 49, pitch: 6 * B }, pelvis: { y: 26 }, tail: { lift: 60 * B } }),
            V = HA(Jq, {
              chest: { y: 32, z: 14 },
              pelvis: { y: 29.5 },
              head: { y: 57, z: 22, pitch: -7 * B },
              tail: { lift: 90 * B, curlUp: 6 * B },
            });
          return Iq(
            [
              [0, Jq],
              [0.07, q],
              [0.17, V],
              [0.84, V],
              [0.93, HA(Jq, { chest: { y: 28.5 }, head: { y: 51 } })],
              [1, Jq],
            ],
            { tail: 0.03, earL: 0.02, earR: 0.02 },
          );
        })();
      function Hq(q) {
        const V = oq(q),
          c = uA(q, 0.07, 0.95, 0.1),
          a = rq((q - 0.09) / 0.8),
          C = 0.16,
          I = ($ * (a < C ? (a * a) / (2 * C) : a > 1 - C ? 1 - C - ((1 - a) * (1 - a)) / (2 * C) : a - C / 2)) / (1 - C);
        V.root.yaw = q >= 0.89 ? $ : I;
        const L = 6,
          j = (V.root.yaw / $) * L;
        vq(V, V.root.yaw, $ / L, 0.56, 12, uA(q, 0.08, 0.92, 0.07), pq);
        const EA = 0.5 - 0.5 * aA(2 * j - 0.05);
        return (
          (V.chest.y += 1.9 * c * EA),
          (V.pelvis.y += 1.6 * c * (0.5 - 0.5 * aA(2 * j - 0.12))),
          (V.head.y += 2 * c * (0.5 - 0.5 * aA(2 * j - 0.16))),
          (V.head.roll += 7 * B * c * z(j - 0.1)),
          (V.head.yaw += 14 * B * c),
          (V.chest.roll += 4 * B * c * z(j)),
          (V.pelvis.roll -= 4 * B * c * z(j)),
          (V.tail.wave += 0.1 * c),
          (V.tail.phase = -$ * 9 * q),
          (V.tail.curlSide += 9 * B * c * Math.sin($ * 17 * q) - 10 * B * c * uA(q, 0.1, 0.9, 0.15)),
          (V.eyes.happy = gA(0.09, 0.14, q) * (1 - gA(0.9, 0.95, q))),
          (V.fx.purr = c),
          (V.fx.hearts = uA(q, 0.16, 0.97, 0.1)),
          (V.fx.phase = q < 1 ? eA(q * 2) : 0),
          V
        );
      }
      const jq = { a: 0.05, b: 0.4, turns: 3 },
        GA = (() => {
          const V = (a) => Math.min(1, a / 0.14) * Math.pow(1 - a, 0.75),
            c = [0];
          for (let a = 0; a < 200; a++) c.push(c[a] + V((a + 0.5) / 200));
          return (a) => {
            const C = rq((a - jq.a) / (jq.b - jq.a)) * 200,
              I = Math.min(199, Math.floor(C));
            return (jq.turns * $ * Vq(c[I], c[I + 1], C - I)) / c[200];
          };
        })(),
        rV = (() => {
          const q = { legFL: { x: 14, z: 19 }, legFR: { x: -14, z: 19 }, legBL: { x: 14, z: -19 }, legBR: { x: -14, z: -19 } },
            V = HA(Jq, {
              root: { yaw: -26 * B },
              chest: { y: 22 },
              pelvis: { y: 21 },
              head: { y: 42, yaw: -14 * B },
              tail: { side: 20 * B, curlSide: 40 * B },
              earL: { pitch: 8 * B },
              earR: { pitch: 8 * B },
            }),
            c = HA(HA(Jq, q), {
              chest: { y: 26 },
              pelvis: { y: 24 },
              head: { y: 48, pitch: -2 * B },
              earL: { pitch: 8 * B, splay: 14 * B },
              earR: { pitch: 8 * B, splay: 14 * B },
              tail: { lift: 30 * B, curlUp: 10 * B, side: -25 * B, curlSide: -95 * B },
              eyes: { dizzy: 0.7 },
            }),
            a = HA(HA(Jq, q), {
              root: { roll: -10 * B },
              chest: { x: 6, y: 24 },
              pelvis: { x: 3, y: 22 },
              head: { x: 12, y: 44, roll: -18 * B, pitch: 4 * B },
              tail: { lift: 45 * B, side: 25 * B, curlSide: 60 * B },
              eyes: { dizzy: 1 },
              legFR: { y: 9, x: -14, z: 21, curl: 0.3 },
              legBR: { y: 4 },
            }),
            C = HA(HA(Jq, q), {
              root: { roll: 13 * B, yaw: -10 * B },
              chest: { x: -6, y: 25 },
              pelvis: { x: -4, y: 22 },
              head: { x: -14, y: 45, roll: 20 * B, pitch: -6 * B },
              tail: { lift: 60 * B, side: -20 * B, curlSide: -50 * B },
              eyes: { dizzy: 1 },
              legFL: { y: 17, x: 18, z: 22, curl: 0.2 },
              legBL: { y: 9, x: 17 },
            }),
            I = HA(Jq, {
              root: { roll: 90 * B, yaw: -30 * B, x: 24, z: 6, y: 7 },
              chest: { y: 25, z: 11 },
              pelvis: { y: 25 },
              head: { x: -2, y: 38, z: 27, yaw: 8 * B, pitch: 40 * B },
              legFL: { x: 12, y: -6, z: 18 },
              legFR: { x: -6, y: -8, z: 23 },
              legBL: { x: 12, y: -6, z: -18 },
              legBR: { x: -6, y: -8, z: -23 },
              tail: { lift: 25 * B, side: -10 * B, curlUp: 25 * B, curlSide: 0 },
              eyes: { dizzy: 1 },
            }),
            L = HA(I, {
              root: { roll: 150 * B, yaw: -35 * B, x: 12, z: 9, y: 9 },
              head: { y: 34, yaw: -25 * B, pitch: 62 * B },
              legFL: { x: 24, y: -13, z: 13 },
              legFR: { x: -24, y: -9, z: 12 },
              legBL: { x: 26, y: -8, z: -22 },
              legBR: { x: -18, y: -13, z: -22 },
              tail: { side: 0, curlUp: -20 * B, curlSide: -55 * B },
            }),
            j = HA(L, {
              root: { roll: 162 * B, y: 13 },
              head: { pitch: 50 * B },
              legFL: { x: 28, y: -14, z: 18 },
              legBL: { x: 30, y: -8, z: -28 },
              legFR: { x: -23, y: -10 },
              legBR: { x: -21, y: -14 },
              tail: { curlUp: 20 * B },
            }),
            EA = HA(Jq, {
              root: { roll: 34 * B, yaw: -14 * B, x: 8, y: 3 },
              chest: { y: 18 },
              pelvis: { y: 17 },
              head: { x: 5, y: 37, z: 21, pitch: 14 * B, roll: -16 * B },
              eyes: { dizzy: 0.5 },
              legFL: { x: 15, z: 20 },
              legFR: { x: -6, z: 17 },
              legBL: { x: 14 },
              legBR: { x: -7 },
            }),
            Z = HA(HA(Jq, q), { chest: { y: 25 }, pelvis: { y: 23.5 }, head: { y: 46, pitch: 5 * B } });
          return Iq(
            [
              [0, Jq],
              [0.05, V],
              [0.13, c],
              [0.34, c],
              [0.43, a],
              [0.51, C],
              [0.57, I, "hit"],
              [0.61, j],
              [0.65, L],
              [0.82, L],
              [0.885, EA],
              [0.925, Z],
              [1, Jq],
            ],
            { tail: 0.02, earL: 0.012, earR: 0.012 },
          );
        })();
      function aV(q) {
        const V = q.root.x,
          c = q.root.z,
          a = Math.cos(q.root.roll),
          C = Math.sin(q.root.roll);
        q.root.x = q.root.z = 0;
        for (const I of ["pelvis", "chest", "head", "legFL", "legFR", "legBL", "legBR"]) ((q[I].x += V * a), (q[I].y -= V * C), (q[I].z += c));
        return q;
      }
      function mV(q) {
        const V = aV(rV(q)),
          c = rq((q - jq.a) / (jq.b - jq.a)),
          a = GA(q),
          C = uA(q, 0.07, 0.43, 0.05);
        ((V.root.yaw += a),
          vq(V, a, $ * 0.42, 0.5, 12, C, pq),
          (V.root.x += 3.5 * C * z(a / $)),
          (V.root.z += 3.5 * C * aA(a / $)),
          (V.root.roll += 6 * B * C * z(c * 3)),
          (V.head.roll += 9 * B * C * z(c * 3 - 0.12)));
        const I = uA(q, 0.64, 0.85, 0.05),
          L = (q - 0.64) / 0.115;
        return (
          (V.legFL.z += 3.5 * I * z(L)),
          (V.legBL.z += 3 * I * z(L - 0.3)),
          (V.legFR.z += 2 * I * z(L - 0.5)),
          (V.legBR.y += 2 * I * z(L - 0.2)),
          (V.head.roll += 7 * B * I * z(L * 0.5)),
          (V.tail.curlUp += 40 * B * vA(q, 0.745, 0.05)),
          (V.eyes.dizzy = gA(0.12, 0.2, q) * (1 - gA(0.885, 0.9, q))),
          lV(V, q, 0.885, 0.985, 3),
          (V.eyes.phase = q < 0.92 ? 3 * q * $ : 0),
          (V.fx.stars = gA(0.52, 0.6, q) * (1 - gA(0.85, 0.9, q))),
          (V.fx.phase = q < 0.95 ? eA(q * 3) : 0),
          V
        );
      }
      function $A(q, V) {
        const c = rq(V / 34),
          a = 0.5 - 0.5 * aA(2 * q),
          C = 0.5 - 0.5 * aA(q),
          I = HA(Jq, {
            pelvis: { x: 0, y: 32 - 2 * c, z: -20 - 1.5 * C },
            chest: { x: 0, y: 15.5 + 8 * c + 0.6 * a, z: 11 - C },
            head: { x: 0, y: 32 + 27 * c + 0.8 * a, z: 21 - 9 * c - C, yaw: 0, roll: 3 * B * z(q), pitch: (4 - 2 * c) * B },
            earL: { pitch: 14 * B, splay: 8 * B },
            earR: { pitch: 14 * B, splay: 8 * B },
            tail: { lift: 74 * B, curlUp: 34 * B, side: 12 * B * z(q), curlSide: 34 * B * z(q - 0.14) },
          });
        for (const L of [1, -1]) {
          const j = I[L > 0 ? "legFL" : "legFR"],
            EA = I[L > 0 ? "legBL" : "legBR"];
          ((j.x = L * (6.5 - c)), (j.y = V), (j.z = aq.z), (j.curl = 0), (EA.z = -22));
        }
        return ((I.eyes.open = 1 - vA(q, 0.5, 0.05)), I);
      }
      const MV = (q) => $A(q, 0),
        w = {
          pelvis: { y: -1.5 },
          chest: { y: 3, z: 1.5 },
          head: { y: 6, z: 3, pitch: -19 * B },
          earL: { pitch: 20 * B, splay: 16 * B },
          earR: { pitch: 20 * B, splay: 16 * B },
          tail: { lift: 16 * B, curlUp: -22 * B },
        },
        H = { up: 0.17, down: 0.72, end: 0.95 },
        rA = (q) => gA(0.03, H.up, q) * (1 - gA(H.down, H.end, q)) - 0.16 * vA(q, 0.03, 0.05);
      function f(q, V, c, a) {
        const C = V * (0.6 + 0.4 * c),
          I = rq(V),
          L = Math.max(0, V) * c;
        for (const j in w) for (const EA in w[j]) q[j][EA] += w[j][EA] * C;
        return (
          (q.mouth.open = Math.max(q.mouth.open, I * (0.62 + 0.38 * c) * (1 + 0.07 * Math.sin(a * 41)))),
          (q.head.x += 0.5 * L * Math.sin(a * 67)),
          (q.head.roll += 1.6 * B * L * Math.sin(a * 53)),
          (q.eyes.happy = Math.max(q.eyes.happy, gA(0.3, 0.7, V))),
          (q.fx.meow = Math.max(q.fx.meow, I)),
          (q.fx.loud = c),
          (q.fx.boil = Math.floor(a * 7) % 3),
          q
        );
      }
      function wA(q) {
        return f(NA(Jq), rA(q), 1, q * 1.1);
      }
      const l = nV({
        root: { pivotY: 22 },
        pelvis: { y: 18, z: -10 },
        chest: { y: 26, z: 0 },
        head: { y: 21, z: 14, pitch: 32 * B },
        legFL: { x: 7, y: 3, z: 6, curl: 1 },
        legFR: { x: -7, y: 3, z: 6, curl: 1 },
        legBL: { x: 9, y: 2, z: -2, curl: 1 },
        legBR: { x: -9, y: 2, z: -2, curl: 1 },
        tail: { lift: -115 * B, curlUp: -120 * B, ground: 0 },
      });
      function Y(q) {
        const V = NA(l),
          c = $ * q;
        V.root.pitch = c;
        const a = Math.pow(0.5 + 0.5 * Math.cos(c - 130 * B), 1.5);
        return ((V.earL.pitch = V.earR.pitch = (10 + 85 * a) * B), (V.root.y = 2 * a), (V.shadow.scale = 1 - 0.06 * a), V);
      }
      const s = {
          idle: { label: "Idle", duration: 4, loop: !0, frames: 32, pose: wV },
          walk: { label: "Walk", duration: 0.72, loop: !0, frames: 16, pose: Eq, strideLength: jA.stride },
          run: { label: "Run", duration: 0.44, loop: !0, frames: 12, pose: DA, strideLength: XA.stride },
          sit: { label: "Sit", duration: 4, loop: !0, frames: 32, pose: dA },
          loading: { label: "Loading", duration: 3.2, loop: !0, frames: 32, pose: yq },
          lieDown: { label: "Lie down", duration: 2.1, loop: !1, frames: 32, pose: Oq, next: "sleep" },
          sleep: { label: "Sleep", duration: 3.6, loop: !0, frames: 32, pose: Wq },
          wake: { label: "Wake up", duration: 2.8, loop: !1, frames: 42, pose: VV, next: "idle" },
          pawLeft: { label: "Left paw", duration: 0.42, loop: !1, frames: 16, pose: mA, next: "idle", hit: dq, reach: { x: aq.x, z: aq.z } },
          pawRight: { label: "Right paw", duration: 0.42, loop: !1, frames: 16, pose: lq, next: "idle", hit: dq, reach: { x: -aq.x, z: aq.z } },
          pawBoth: { label: "Both paws", duration: 0.52, loop: !1, frames: 20, pose: Mq, next: "idle", hit: dq, reach: { x: 0, z: aq.z } },
          spinFall: { label: "Spin and fall", duration: 3.6, loop: !1, frames: 48, pose: mV, next: "idle" },
          purr360: { label: "Purr and turn", duration: 2.6, loop: !1, frames: 40, pose: Hq, next: "idle" },
          stretch: { label: "Stretch", duration: 2.8, loop: !0, frames: 24, pose: MV },
          meow: { label: "Meow", duration: 1.1, loop: !1, frames: 28, pose: wA, next: "idle" },
          roll: { label: "Roll", duration: 0.64, loop: !0, frames: 24, pose: Y },
        },
        o = {};
      let n = "cat";
      for (const q in s) {
        const V = s[q].pose;
        s[q].pose = (c, a) => {
          const C = o[n] && o[n][q];
          return C ? C(c, a, V) : V(c, a);
        };
      }
      ((JA.CatClips = {
        own: o,
        get animal() {
          return n;
        },
        set animal(q) {
          n = q;
        },
        tools: { sin: z, cos: aA, clamp: rq, mix: Vq, ss: gA, frac: eA, bump: vA, win: uA, clone: NA, over: HA, add: Uq, seq: Iq, DEG: B, TAU: $ },
        clips: s,
        scream: f,
        meowAt: rA,
        MEOW: H,
        stretchAt: $A,
        names: Object.keys(s),
        strideLength: { walk: jA.stride, run: XA.stride },
      }),
        typeof module < "u" && (module.exports = JA.CatClips));
})(globalThis);
(function (JA) {
      "use strict";
      const Rq = typeof require < "u" ? require : null,
        nV = JA.CatPose || Rq("./pose.js"),
        B = () => JA.CatClips || Rq("./clips.js"),
        $ = () => JA.CatClips || Rq("./clips.js"),
        { sin: z, cos: aA, sqrt: rq, abs: Vq, min: gA, max: eA, exp: vA, PI: uA, hypot: NA, atan2: HA, sign: Uq, floor: Iq } = Math,
        QV = () => {
          let ZA = JA.CatRig;
          if (!ZA && Rq)
            try {
              ZA = Rq("./rig.js");
            } catch {}
          return (ZA && ZA.ELEVATION) || (22 * uA) / 180;
        },
        mq = uA * 2,
        wV = z(QV()),
        Jq = Math.pow(wV, 0.62),
        jA = (ZA, eq, CA) => (ZA < eq ? eq : ZA > CA ? CA : ZA),
        iq = (ZA, eq, CA) => ((CA = jA((CA - ZA) / (eq - ZA), 0, 1)), CA * CA * (3 - 2 * CA)),
        OA = (ZA, eq, CA) => ZA + (eq - ZA) * CA,
        Eq = (ZA) => ZA - Iq(ZA),
        XA = nV.wrap,
        tq = (ZA, eq) => eq * Math.tanh(ZA / eq),
        DA = -uA / 4,
        Bq = { left: "pawLeft", right: "pawRight", both: "pawBoth" },
        dA = { left: ["legFL"], right: ["legFR"], both: ["legFL", "legFR"] },
        yq = ["legFL", "legFR", "legBL", "legBR"],
        pA = {
          tow: 0.026,
          towMax: 34,
          back: 200,
          backLag: 0.06,
          lead: [0.045, 0.115],
          look: 0.12,
          turn: 21,
          turnMax: 17,
          dash: 0.3,
          jumpPx: 150,
          walkOn: 20,
          walkOff: 9,
          runOn: 185,
          runOff: 130,
          walkRate: 3.5,
          runRate: 4.6,
          stretch: [1.32, 1.8],
          ease: { walk: 2.4, run: 2.9 },
          stepAt: 9,
          stepMax: 17,
          settleAt: 2.2,
          sitAfter: 1,
          sleepAfter: 2.2,
          faceAfter: 0.5,
          wakePx: 5,
          runWakePx: 26,
          fastWake: 0.26,
          hard: { strokes: 4, within: 1, len: 55, speed: 1100, each: 420, even: 0.25 },
          soft: {
            strokes: 3,
            min: 0.45,
            within: 2.6,
            lenMin: 7,
            lenMax: 200,
            durMin: 0.06,
            dur: 0.36,
            speedMin: 40,
            speed: 1100,
            even: 0.3,
            grow: 1.5,
          },
          straight: 1.27,
          cooldown: 1.2,
          quiet: 0.35,
          roll: { rate: [1.15, 3], px: [250, 4500], quiet: 0.16, finish: 3.3, up: 0.9, demo: 1.6 },
          touchLift: 44,
          tapMs: 260,
          longPressMs: 480,
          slop: 10,
        };
      class Wq {
        constructor() {
          this.reset();
        }
        reset() {
          ((this.S = []), (this.L = null), (this.k = null));
        }
        add(eq, CA, LA) {
          const IA = this.L;
          if (!IA) return ((this.L = { x: eq, y: CA, t: LA }), (this.k = { px: eq, py: CA, pt: LA, ex: eq, ey: CA, et: LA, path: 0, pathE: 0 }), !1);
          const UA = NA(eq - IA.x, CA - IA.y),
            mA = this.k;
          if (UA < 2.5) return (NA(mA.ex - mA.px, mA.ey - mA.py) < 4 && (mA.pt = LA), !1);
          ((this.L = { x: eq, y: CA, t: LA }), (mA.path += UA));
          const lq = mA.ex - mA.px,
            xq = mA.ey - mA.py,
            Mq = NA(lq, xq);
          if (Mq < 4) return ((mA.ex = eq), (mA.ey = CA), (mA.et = LA), (mA.pathE = mA.path), !1);
          const vq = ((eq - mA.ex) * lq + (CA - mA.ey) * xq) / Mq;
          return vq >= 0
            ? ((mA.ex = eq), (mA.ey = CA), (mA.et = LA), (mA.pathE = mA.path), !1)
            : -vq < eA(5, 0.1 * Mq)
              ? !1
              : (this.S.push({
                  len: Mq,
                  dur: eA(0.004, (mA.et - mA.pt) / 1e3),
                  path: mA.pathE,
                  ux: lq / Mq,
                  uy: xq / Mq,
                  t0: mA.pt,
                  t: mA.et,
                  mx: (mA.ex + mA.px) / 2,
                  my: (mA.ey + mA.py) / 2,
                }),
                this.S.length > 24 && this.S.shift(),
                (this.k = {
                  px: mA.ex,
                  py: mA.ey,
                  pt: mA.et,
                  ex: eq,
                  ey: CA,
                  et: LA,
                  path: NA(eq - mA.ex, CA - mA.ey),
                  pathE: NA(eq - mA.ex, CA - mA.ey),
                }),
                !0);
        }
        chain(eq, CA) {
          const LA = [];
          for (let IA = this.S.length - 1; IA >= 0; IA--) {
            const UA = this.S[IA],
              mA = LA[LA.length - 1];
            if (
              UA.len < eq ||
              UA.dur > CA ||
              UA.path / UA.len > pA.straight + (UA.len < 32 ? 4.5 : 1.5) / UA.len ||
              (mA && (UA.ux * mA.ux + UA.uy * mA.uy > -0.78 || mA.t0 - UA.t > 60))
            )
              break;
            LA.push(UA);
          }
          return LA;
        }
        read(eq) {
          const CA = pA.hard,
            LA = pA.soft,
            IA = this.chain(LA.lenMin, 0.6),
            UA = this.k,
            mA = IA.length && eq - IA[0].t < 420 ? IA : [],
            lq = { kind: null, n: mA.length, x: 0, y: 0, len: 0 };
          if (!mA.length) return lq;
          const xq = mA.slice(0, 2);
          for (const oq of xq) ((lq.x += oq.mx / xq.length), (lq.y += oq.my / xq.length), (lq.len = eA(lq.len, oq.len)));
          const Mq = (oq, Hq) => oq.reduce((jq, GA) => jq + Hq(GA), 0),
            vq = (oq) => gA(...oq.map((Hq) => Hq.len)) / eA(...oq.map((Hq) => Hq.len));
          if (mA.length >= CA.strokes) {
            const oq = mA.slice(0, CA.strokes),
              Hq = Mq(oq, (GA) => GA.len),
              jq = Mq(oq, (GA) => GA.dur);
            if (
              jq <= CA.within &&
              Hq / oq.length >= CA.len &&
              Hq / jq >= CA.speed &&
              oq.every((GA) => GA.len / GA.dur >= CA.each) &&
              vq(oq) >= CA.even
            )
              return ((lq.kind = "hard"), lq);
          }
          const pq = mA.filter((oq) => eq - oq.t0 < LA.within * 1e3 && oq.len <= LA.lenMax && oq.dur >= LA.durMin);
          if (pq.length >= LA.strokes && pq.length === mA.slice(0, pq.length).length && pq[pq.length - 1] === mA[pq.length - 1]) {
            const oq = Mq(pq, (w) => w.len),
              Hq = Mq(pq, (w) => w.dur),
              jq = pq.length,
              GA = (w) => Mq(w, (H) => H.len) / Mq(w, (H) => H.dur),
              rV = pq.slice(0, LA.strokes),
              aV = NA(rV[0].mx - rV[rV.length - 1].mx, rV[0].my - rV[rV.length - 1].my),
              mV = eA(0.03, (UA.et - UA.pt) / 1e3),
              $A = NA(UA.ex - UA.px, UA.ey - UA.py),
              MV = GA(pq.slice(0, 2)) > LA.grow * GA(pq.slice(2)) || ($A > 0.6 * pq[0].len && $A / mV > (LA.grow * 1.25 * oq) / Hq);
            (eq - pq[jq - 1].t0) / 1e3 >= LA.min &&
              Hq / jq <= LA.dur &&
              oq / Hq >= LA.speedMin &&
              oq / Hq < LA.speed &&
              GA(pq.slice(0, 2)) < LA.speed &&
              vq(rV) >= LA.even &&
              aV < (1.1 * oq) / jq &&
              !MV &&
              (lq.kind = "soft");
          }
          return lq;
        }
      }
      const EV = { "root.yaw": 1, "root.roll": 1, "root.pitch": 1, "head.yaw": 1, "tail.phase": 1 },
        Fq = { "eyes.phase": 1, "fx.phase": 1, "spinner.phase": 1, "spinner.alpha": 1 },
        Oq = [];
      {
        const ZA = nV.rest();
        for (const eq in ZA) for (const CA in ZA[eq]) Fq[eq + "." + CA] || Oq.push([eq, CA, !!EV[eq + "." + CA]]);
      }
      const hV = Oq.length,
        VV = (ZA, eq) => {
          for (let CA = 0; CA < hV; CA++) eq[CA] = ZA[Oq[CA][0]][Oq[CA][1]];
          return eq;
        },
        lV = (ZA, eq) => {
          const CA = gA(1, eq / ZA),
            LA = CA * CA * CA,
            IA = LA * CA,
            UA = IA * CA;
          return [1 - 10 * LA + 15 * IA - 6 * UA, (CA - 6 * LA + 8 * IA - 3 * UA) * ZA];
        },
        dq = (ZA, eq) => {
          for (const CA of eq) ZA[CA] = jA(ZA[CA], 0, 1);
        };
      function aq() {
        const ZA = $().clips,
          eq = { C: ZA },
          CA = (UA, mA, lq, xq) => {
            let Mq = mA,
              vq = 1e9;
            for (let pq = 0; pq <= 80; pq++) {
              const oq = OA(mA, lq, pq / 80),
                Hq = ZA[UA].pose(oq);
              let jq = 0;
              for (const GA of ["pelvis", "chest", "head"]) for (const rV of ["x", "y", "z"]) jq += (Hq[GA][rV] - xq[GA][rV]) ** 2;
              jq < vq && ((vq = jq), (Mq = oq));
            }
            return Mq;
          };
        eq.sitAt = CA("lieDown", 0, 0.6, ZA.sit.pose(0));
        const LA = ZA.idle.pose(0);
        eq.riseAt = 0.35;
        for (let UA = 0; UA <= 100; UA++)
          if (ZA.wake.pose(UA / 100).pelvis.y > 0.8 * LA.pelvis.y) {
            eq.riseAt = UA / 100;
            break;
          }
        eq.gait = {};
        for (const UA of ["walk", "run"]) {
          const lq = { stride: ZA[UA].strideLength || ($().strideLength || {})[UA] || 60, mid: {}, air: [], down: {} };
          for (const Mq of yq) lq.mid[Mq] = [1e9, -1e9];
          const xq = [];
          for (let Mq = 0; Mq < 72; Mq++) {
            const vq = ZA[UA].pose(Mq / 72);
            let pq = 1e9;
            for (const oq of yq)
              ((pq = gA(pq, vq[oq].y)), (lq.mid[oq][0] = gA(lq.mid[oq][0], vq[oq].z)), (lq.mid[oq][1] = eA(lq.mid[oq][1], vq[oq].z)));
            xq.push(pq > 0.4);
          }
          for (const Mq of yq) lq.mid[Mq] = (lq.mid[Mq][0] + lq.mid[Mq][1]) / 2;
          for (let Mq = 0; Mq < 72; Mq++) {
            if (!xq[Mq]) {
              lq.air.push(-1);
              continue;
            }
            let vq = 0,
              pq = 0;
            for (; vq < 72 && xq[(Mq - vq - 1 + 72) % 72];) vq++;
            for (; pq < 72 && xq[(Mq + pq + 1) % 72];) pq++;
            lq.air.push((vq + 0.5) / (vq + pq + 1));
          }
          ((lq.airAt = (Mq) => lq.air[Iq(Eq(Mq) * 72) % 72]), (eq.gait[UA] = lq));
        }
        const IA = ZA.pawLeft;
        return (
          (eq.hit = IA.hit || 0.4),
          (eq.reach = ((IA.reach && IA.reach.z) || ZA.pawLeft.pose(eq.hit).legFL.z) + 1.8),
          (eq.spin = ((ZA.loading.pose(0.02).spinner.phase - ZA.loading.pose(0).spinner.phase + 1) % 1) / 0.02 / ZA.loading.duration),
          (eq.spin0 = ZA.loading.pose(0).spinner.phase),
          eq
        );
      }
      function YV(ZA) {
        const eq = Object.assign({ x: 0, y: 0, scale: 1, reducedMotion: !1, heading: DA }, ZA),
          CA = aq(),
          LA = CA.C,
          IA = CA.reach;
        let UA = eq.scale,
          mA = !!eq.reducedMotion,
          lq = 1 / 0,
          xq = 1 / 0;
        const Mq = { state: new Set(), hit: new Set(), meow: new Set() },
          vq = (t, Q) => {
            for (const M of [...Mq[t]]) M(Q);
          },
          pq = (t) => t / UA,
          oq = (t) => t / (UA * wV),
          Hq = (t) => t * UA,
          jq = (t) => t * UA * wV,
          GA = { x: eq.x, y: eq.y, t: null, hist: [], seen: !1 },
          rV = new Wq();
        let aV = 0,
          mV = null,
          $A = 0,
          MV = 0,
          w = 0,
          H = { n: 0, kind: null },
          rA = !0,
          f = -1e9,
          wA = -1e9,
          l = -1e9,
          Y = null,
          s = !1,
          o = { x: 0, z: 0 },
          n = { x: 0, z: 0 },
          q = eq.heading,
          V = 0,
          c = 0,
          a = eq.heading;
        ((o.x = pq(GA.x) - IA * z(q)), (o.z = oq(GA.y) - IA * aA(q)));
        let C = { x: pq(GA.x), z: oq(GA.y) },
          I = null,
          L = 0,
          j = !1,
          EA = 0,
          Z = null,
          QA = null,
          FA = null,
          Qq = 0,
          lA = "idle",
          _A = 0,
          P = 0,
          Zq = 0,
          fq = 0,
          bq = 0,
          hq = 0,
          Aq = 0,
          qq = 0,
          Gq = { x: GA.x, y: GA.y },
          KA = 0,
          hA = { name: "idle", t: 0 },
          kq = !1,
          tV = 0,
          Kq = 0,
          SV = 0,
          R = null,
          YA = [],
          TA = null,
          yA = "idle",
          sq = null,
          kA = null;
        const zA = { d: 0, dir: 1, rate: 0, until: -1e9, demo: -1e9 },
          _q = new Float64Array(hV),
          Pq = new Float64Array(hV),
          Xq = new Float64Array(hV),
          Lq = new Float64Array(hV),
          bA = new Float64Array(hV);
        let zq = null,
          Tq = 1 / 60,
          sV = 0,
          CV = 0;
        const BV = { vx: 0, vz: 0, tx: 0, tz: 0, ax: 0, az: 0 },
          DV = { x: 0, v: 0 },
          AV = { yaw: 0, ex: 0, ey: 0, w: 1 },
          Yq = {};
        let IV = null;
        const iV = (t) => t === "spinFall" || t === "purr360",
          cV = (t) => t === "sit" || t === "lieDown" || t === "sleep";
        function yV(t) {
          zq = { dur: t, t: 0, fresh: !0 };
        }
        function qV(t, Q, M) {
          if (iV(hA.name) || hA.name === "lieDown") {
            const p = _q[xV];
            ((q = XA(q + p)), (a = XA(a + p)), (Pq[xV] -= p), (_q[xV] = 0), (V = 0));
          }
          ((hA = { name: t, t: M || 0 }), yV(Q));
        }
        const xV = Oq.findIndex((t) => t[0] === "root" && t[1] === "yaw");
        function uV(t, Q, M) {
          if (!isFinite(t) || !isFinite(Q)) return;
          ((M == null || !isFinite(M)) && (M = aV), (t = jA(t, 0, lq)), (Q = jA(Q, 0, xq)));
          const p = NA(t - GA.x, Q - GA.y),
            J = GA.t == null ? 1e9 : M - GA.t;
          J < 0 && (M = GA.t);
          const u = p > pA.jumpPx && (J > 70 || !GA.seen);
          ((GA.x = t),
            (GA.y = Q),
            (GA.t = M),
            (GA.seen = !0),
            u && (wq(), rV.reset(), (GA.hist.length = 0)),
            GA.hist.push({ x: t, y: Q, t: M }),
            GA.hist.length > 400 && GA.hist.splice(0, 200),
            QA && NA(t - QA.px, Q - QA.py) > 18 && (QA = null),
            !(u || QA) && rV.add(t, Q, M) && gq(M));
        }
        function gq(t) {
          const Q = (H = rV.read(t));
          (Q.n >= 2 && (f = t),
            Q.kind &&
              (hA.name === "spinFall" ||
                kA ||
                !rA ||
                t < wA ||
                (Q.kind === "soft" && (s || t < l || hA.name === "purr360")) ||
                ((Y = Q.kind === "hard" ? "spinFall" : "purr360"), (rA = !1))));
        }
        function wq() {
          const t = NA(pq(GA.x) - o.x, oq(GA.y) - o.z) - IA;
          I = { v: 0, max: jA(t / pA.dash, 500, 9e3) };
        }
        function $q(t, Q, M) {
          const p = Vq(Q) >= Vq(t) ? +Q : +t;
          !p ||
            !isFinite(p) ||
            ((zA.d += jA(p, -600, 600)),
            (zA.dir = Uq(p)),
            (zA.until = eA(zA.until, (M != null && isFinite(M) ? gA(M, aV + 100) : aV) + pA.roll.quiet * 1e3)));
        }
        function e() {
          (rV.reset(), (H = { n: 0, kind: null }), (GA.seen = !1));
        }
        function r(t, Q, M, p) {
          if (
            (Bq[t] || (t = "left"),
            isFinite(Q) && isFinite(M) && Q != null && M != null && uV(Q, M, p),
            (QA = null),
            (FA = null),
            (qq = 0),
            (Gq.x = GA.x),
            (Gq.y = GA.y),
            (KA = 0),
            !(hA.name === "spinFall" || (kA && kA.on)))
          ) {
            if (TA) {
              (TA.push(t), TA.length > 3 && TA.shift());
              return;
            }
            if (I) {
              (y(!0), (TA = [t]));
              return;
            }
            F(t);
          }
        }
        function y(t) {
          const Q = hA.name,
            M = (p) => {
              (qV("idle", p), (lA = "idle"), (P = 0));
            };
          Q === "sit" || Q === "loading" || Q === "roll" || (Q === "lieDown" && hA.t < CA.sitAt + 0.12)
            ? M(0.17)
            : Q === "purr360"
              ? M(0.14)
              : Q === "lieDown" || Q === "sleep"
                ? (qV("wake", Q === "sleep" ? 0.05 : 0.12), (hA.full = !t), t && !mA && (hq = 1))
                : Q === "wake" && t && hA.full && (hA.t > CA.riseAt ? M(0.16) : (hA.full = !1));
        }
        function F(t) {
          if (
            (hA.name === "purr360" && qV("idle", 0.12),
            (cV(hA.name) || hA.name === "wake" || hA.name === "loading" || hA.name === "roll") && (qV("idle", 0.13), (P = 0), (lA = "idle")),
            !R)
          ) {
            ((R = { side: t, t: 0, hit: !1 }), (YA = []));
            return;
          }
          YA.length < 3 ? YA.push(t) : (YA[2] = t);
        }
        function K(t) {
          if (hA.name === "spinFall") return;
          if (
            ((t = t == null || !isFinite(t) ? 1 : jA(+t, 0, 1)),
            (qq = 0),
            (KA = 0),
            (Gq.x = GA.x),
            (Gq.y = GA.y),
            vq("meow", { loud: t }),
            (hA.name === "lieDown" || hA.name === "sleep" || hA.name === "wake") && (qV("idle", 0.16), (P = 0), (lA = "idle")),
            !sq)
          ) {
            sq = { t: 0, clock: 0, loud: t, to: t };
            return;
          }
          const Q = B().MEOW,
            M = B().meowAt;
          if (((sq.to = t), sq.t > Q.down)) {
            const p = M(sq.t);
            let J = 0.05,
              u = Q.up;
            for (let D = 0; D < 12; D++) {
              const U = (J + u) / 2;
              M(U) < p ? (J = U) : (u = U);
            }
            sq.t = J;
          } else sq.t > Q.up && (sq.t = Q.up);
        }
        function A(t) {
          if (hA.name === "spinFall") return !1;
          ((t = t || {}),
            (QA = null),
            (Z = null),
            (FA = null),
            (TA = null),
            (R = null),
            (YA = []),
            (KA = 0),
            hA.name !== "idle" && (qV("idle", 0.16), (P = 0), (lA = "idle")));
          const Q = kA;
          return (
            (kA = {
              on: !0,
              g: Q ? Q.g : 0,
              h: t.height || 0,
              dy: t.dy || 0,
              off: Q ? Q.off : 0,
              t: Q ? Q.t : 0,
              until: t.until || 1 / 0,
              x: 0,
              z: 0,
              c: 0,
              s: 0,
            }),
            !0
          );
        }
        function i() {
          kA && (kA.on = !1);
        }
        function h(t) {
          if ((kA && kA.until < 1 / 0 && i(), !LA[t])) return;
          ((QA = null), (I = null), (Z = null), (FA = null));
          const Q = () => {
              ((qq = 0), (Gq.x = GA.x), (Gq.y = GA.y), (KA = 24));
            },
            M = Object.keys(Bq).find((p) => Bq[p] === t);
          if (M) {
            hA.name !== "spinFall" && (F(M), (qq = 0));
            return;
          }
          if (((R = null), (YA = []), (TA = null), iV(t))) {
            ((Y = t), (rA = !1), Q());
            return;
          }
          if (t === "meow") {
            K(1);
            return;
          }
          if (t === "stretch") {
            (Q(), A({ until: aV + 2400 }));
            return;
          }
          if (t === "roll") {
            ((zA.dir = 1), (zA.rate = 1800), (zA.demo = aV + pA.roll.demo * 1e3), (zA.until = zA.demo), Q());
            return;
          }
          if (t === "loading") {
            ((tV = aV + 4e3), Q());
            return;
          }
          if (t === "walk" || t === "run") {
            const p = t === "run" && !mA,
              J = p ? 135 : 46,
              u = p ? 340 : 105,
              D = isFinite(lq) ? pq(lq / 2) - o.x : 1,
              U = isFinite(xq) ? oq(xq / 2) - o.z : 0,
              k = D * aA(q) - U * z(q) >= 0 ? 1 : -1;
            if ((y(!0), hA.name === "spinFall")) return;
            ((QA = { t: 0, dur: (mq * J) / u, r: J, s: k, yaw: q, x: pq(GA.x), z: oq(GA.y), px: GA.x, py: GA.y }), Q());
            return;
          }
          if ((Q(), cV(t))) {
            if (Vq(XA(S() - q)) > 0.05 || hA.name === "spinFall") {
              (hA.name !== "idle" && (qV("idle", 0.16), (P = 0)), (lA = "idle"), (FA = t));
              return;
            }
            g(t);
          } else t === "idle" ? (qV("idle", 0.16), (P = 0), (lA = "idle")) : (qV(t, 0.32), (hA.full = !0));
        }
        function g(t) {
          ((FA = null), (qq = t === "sleep" ? pA.sleepAfter : pA.sitAfter), qV(t, t === "lieDown" ? 0.16 : 0.32));
        }
        function E() {
          const t = GA.hist;
          if (t.length < 2) return { x: 0, y: 0 };
          const Q = eA(aV, t[t.length - 1].t),
            M = Q - 50;
          let p = t.length - 1;
          for (; p > 0 && t[p].t > M;) p--;
          let J = t[p];
          if (J.t < M && p + 1 < t.length) {
            const D = t[p + 1],
              U = jA((M - J.t) / eA(1, D.t - J.t), 0, 1);
            J = D.t - J.t > 120 ? D : { x: OA(J.x, D.x, U), y: OA(J.y, D.y, U) };
          }
          const u = t[t.length - 1];
          return { x: (u.x - J.x) / 0.05, y: (u.y - J.y) / 0.05 };
        }
        function S() {
          const t = XA(q),
            Q = -1.35,
            M = -0.5,
            p = (D) => {
              const U = Hq(pq(GA.x) - IA * z(D)),
                k = jq(oq(GA.y) - IA * aA(D));
              return 0.06 * eA(0, 20 - U / UA, U / UA - (lq / UA - 20)) + (k > 60 * UA && k < xq ? 0 : 50);
            };
          if (t > Q && t < M && !p(t)) return t;
          let J = null,
            u = 1e9;
          for (let D = -20; D <= 20; D++) {
            const U = (D * uA) / 20,
              k = Vq(XA(U - t)) + 3 * Vq(XA(U - jA(U, Q + 0.25, M - 0.25))) + p(U);
            k < u && ((u = k), (J = U));
          }
          return J;
        }
        function G(t, Q, M) {
          let p = Q.x - o.x,
            J = Q.z - o.z,
            u = NA(p, J) || 1e-6;
          const D = NA(M.x, M.z * Jq);
          (!j && L > 7 && D > 110 && !$A && !Z && (j = !0), j && (D < 70 || $A || p * M.x + J * M.z > 0.3 * IA * NA(M.x, M.z)) && (j = !1));
          const U = OA(pA.lead[0], pA.lead[1], iq(150, 420, D)) * (1 - $A);
          let k = M.x * U,
            N = M.z * U;
          const v = NA(k, N),
            O = 1.6 * IA;
          v > O && ((k *= O / v), (N *= O / v));
          const oA = p + k,
            tA = J + N;
          Z
            ? (a = XA(a + jA(XA(Z.to - a), -Z.w * t, Z.w * t)))
            : j
              ? (a = HA(M.x, M.z))
              : $A < 0.3 && NA(oA, tA) > OA(0.45, 0.2, iq(150, 420, D)) * IA && (a = HA(oA, tA));
          let qA = XA(a - q);
          (Vq(qA) > 2.6 && !c && (c = z(q) > 0 ? -1 : 1), Vq(qA) > 2.4 && c && Uq(qA) !== c ? (qA += mq * c) : (c = Vq(qA) > 0.6 ? Uq(qA) : 0));
          const AA = pA.turn,
            sA = AA * AA * qA - 2 * AA * V;
          ((V = jA(V + sA * t, -pA.turnMax, pA.turnMax)), (q = XA(q + V * t)));
          const RA = o.x,
            cA = o.z;
          if (Z) {
            const d = Q.x - IA * z(q) - o.x,
              BA = Q.z - IA * aA(q) - o.z,
              WA = gA(1, (700 * t) / (NA(d, BA) || 1));
            ((o.x += d * WA), (o.z += BA * WA));
          } else if (u > IA) {
            let d = u - IA,
              BA;
            (I
              ? ((I.max = eA(I.max, d / 0.35)),
                (I.v = gA(I.v + (I.max / 0.07) * t, I.max, d / 0.055 + 40)),
                (BA = eA(0, d - I.v * t)),
                BA < 5 && (I = null))
              : (BA = gA(d * vA(-t / pA.tow), pA.towMax)),
              (o.x += (p / u) * (d - BA)),
              (o.z += (J / u) * (d - BA)));
          } else I = null;
          if (!Z && !I) {
            ((p = Q.x - o.x), (J = Q.z - o.z), (u = NA(p, J) || 1e-6));
            const d = z(q),
              BA = aA(q),
              WA = u < 0.45 * IA ? 1 : iq(-0.1, 0.7, (p * d + J * BA) / u),
              x = p - IA * d,
              iA = J - IA * BA,
              nA = NA(x, iA),
              SA = pA.back * (nA / (NA(x, iA * Jq) || 1)) * WA * (1 - 0.92 * iq(260, 700, D)) * (u < IA + 0.5 ? 1 : 0.4) * (j ? 0.15 : 1),
              cq = iq(4, 13, L) * (1 - iq(95, 125, D)),
              VA = M.x * d + M.z * BA,
              Sq = (1 - 0.85 * cq * iq(4, 25, -VA)) * gA(nA * (1 - vA(-t / pA.backLag)), SA * t);
            if ((nA > 1e-6 && ((o.x += (x / nA) * Sq), (o.z += (iA / nA) * Sq)), VA < -4)) {
              L = gA(60, L - VA * t * NA(d, BA * Jq));
              const oV = M.x * BA - M.z * d;
              (Vq(oV) > 0.3 * D ? L < 10 : !EA) && (EA = Vq(oV) > 0.3 * D ? (oV > 0 ? -1 : 1) : d > 0 ? 1 : -1);
              const gV = gA(5.5 * cq * -VA, 430) * t;
              ((o.x += BA * gV * EA), (o.z -= d * gV * EA));
            } else ((L = eA(0, L - 40 * t - eA(0, VA) * t)), L || (EA = 0));
          }
          ((n.x = (o.x - RA) / t), (n.z = (o.z - cA) / t));
        }
        function m(t) {
          let Q = 0,
            M = 1e9;
          const p = aA(q),
            J = z(q);
          for (let u = 0; u < 24; u++) {
            const D = LA[t].pose(u / 24);
            let U = 0;
            for (const k of yq) {
              const N = Yq[k];
              if (!N) return 0;
              const v = N.x - o.x,
                O = N.z - o.z,
                oA = v * J + O * p;
              U += (oA - D[k].z) ** 2 + 2 * (N.y - D[k].y) ** 2;
            }
            U < M && ((M = U), (Q = u / 24));
          }
          return Q;
        }
        function W(t, Q) {
          if (((t = jA(+t || 0, 0, 0.05)), (aV = Q != null && isFinite(Q) ? Q : aV + t * 1e3), t < 1e-4)) {
            if (IV) return IV;
            t = 1e-4;
          }
          const M = E(),
            p = NA(M.x, M.y),
            J = NA(GA.x - Gq.x, GA.y - Gq.y);
          qq += t;
          const u = eA(KA, hA.name === "sleep" || hA.name === "lieDown" ? pA.wakePx : cV(hA.name) ? 3.5 : 2.5),
            D = J > u;
          if (
            (H.n && aV - f > pA.quiet * 1e3 && (H = { n: 0, kind: null }),
            aV - f > pA.quiet * 1e3 && aV > wA && !iV(hA.name) && ((rA = !0), (s = !1)),
            kA && ((qq = 0), aV > kA.until && i()),
            Y)
          ) {
            const xA = Y;
            ((Y = null),
              (xA === "purr360" && hA.name === "spinFall") ||
                ((R = null),
                (YA = []),
                (TA = null),
                (Z = null),
                (QA = null),
                (I = null),
                qV(xA, 0.1),
                (hA.hx = $A > 0 ? MV : C.x),
                (hA.hz = $A > 0 ? w : C.z),
                (hA.len = pq(H.len || 40)),
                xA === "purr360" && ((rA = !0), (hA.far = 0)),
                (s = !0)));
          }
          (t > 0 && (zA.rate += ((aV < zA.demo ? 1800 : Vq(zA.d) / t) - zA.rate) * (1 - vA(-t / 0.14))), (zA.d = 0));
          const U = aV < zA.until;
          if (U && hA.name !== "roll" && hA.name !== "spinFall" && !R && !TA && !kA) {
            ((QA = null), (Z = null), (FA = null), qV("roll", 0.15), (hA.v = 0), (hA.sum = 0));
            const xA = ((65 * uA) / 180) * (z(q) > 0 ? 1 : -1);
            !I && Qq < pA.walkOn && (Z = { to: xA, w: 260 / IA });
          }
          const k = hA,
            N = LA[k.name],
            v = mA && iV(k.name) ? 1.5 : N.duration;
          if (k.name === "spinFall")
            ((k.t += t / v),
              (qq = 0),
              (Gq.x = GA.x),
              (Gq.y = GA.y),
              k.t >= 1 &&
                (qV("idle", 0.12),
                (lA = "idle"),
                (P = 0),
                (wA = aV + pA.cooldown * 1e3),
                (rA = !1),
                NA(pq(GA.x) - o.x, oq(GA.y) - o.z) > IA + 30 && wq()));
          else if (k.name === "purr360") {
            ((k.t += t / v),
              (qq = 0),
              (Gq.x = GA.x),
              (Gq.y = GA.y),
              (k.far = NA(pq(GA.x) - k.hx, oq(GA.y) - k.hz) > eA(80, k.len * 1.2) ? k.far + t : 0));
            const xA = k.far > 0.14;
            (k.t >= 1 || xA) && (qV("idle", xA ? 0.14 : 0.1), (lA = "idle"), (P = 0), (l = aV + pA.cooldown * 1e3));
          } else if (k.name === "wake") {
            const xA = !k.full;
            ((k.t += t / (xA ? pA.fastWake / CA.riseAt : N.duration)),
              k.full && (J > eA(pA.runWakePx, KA) || (p > 260 && J > KA + 8)) && y(!0),
              (xA ? k.t >= CA.riseAt : k.t >= 1) &&
                (qV("idle", xA ? 0.18 : 0.05), (lA = "idle"), (P = 0), (qq = 0), (Gq.x = GA.x), (Gq.y = GA.y), (KA = 0)));
          } else if (cV(k.name))
            ((k.t += t / N.duration),
              D || (kq && !R)
                ? y(J > pA.runWakePx || p > 260 || kq)
                : k.name === "lieDown" && k.t >= 1
                  ? qV("sleep", 0.05)
                  : k.name === "sit" && qq > pA.sleepAfter && qV("lieDown", 0.12, CA.sitAt));
          else if (k.name === "loading") k.t += t / N.duration;
          else if (k.name === "roll") {
            const xA = pA.roll;
            qq = 0;
            const uq = U ? zA.dir * OA(xA.rate[0], xA.rate[1], iq(xA.px[0], xA.px[1], zA.rate)) : (Uq(k.v) || 1) * eA(Vq(k.v), xA.finish);
            k.v += (uq - k.v) * (1 - vA(-t / 0.07));
            const PA = k.t - xA.up;
            ((k.t += k.v * t), (k.sum += Vq(k.v) * t));
            const Cq = k.t - xA.up,
              Dq = Iq(PA) !== Iq(Cq) || mA;
            !U &&
              Dq &&
              (k.sum > 0.6 || mA) &&
              ((k.t = mA ? k.t : xA.up), qV("idle", 0.26), (lA = "idle"), (P = 0), (Gq.x = GA.x), (Gq.y = GA.y), (KA = 0));
          }
          const O = qq;
          (D && hA.name !== "wake" && ((qq = 0), (Gq.x = GA.x), (Gq.y = GA.y), (KA = 0), Z && J > 0 && (Z = null)),
            (R || I || QA) && (qq = gA(qq, 0.05)));
          const oA = kq || aV < tV,
            tA = !kA && H.n >= 2 && !iV(hA.name) && !QA;
          kA && (kA.off += ((kA.on ? kA.dy : 0) - kA.off) * (1 - vA(-t / 0.06)));
          const qA = pq(GA.x),
            AA = oq(GA.y + (kA ? kA.off : 0));
          let sA = { x: M.x / UA, z: M.y / (UA * wV) },
            RA = { x: qA, z: AA };
          if (tA) {
            const xA = pq(H.x),
              uq = oq(H.y);
            ($A < 0.02 && ((MV = xA), (w = uq)),
              (MV += (xA - MV) * (1 - vA(-t / 0.1))),
              (w += (uq - w) * (1 - vA(-t / 0.1))),
              NA(qA - MV, AA - w) > pq(H.len) * 1.25 + 40 && (H = { n: 0, kind: null }));
          }
          if (
            (($A += ((tA ? 1 : 0) - $A) * (1 - vA(-t / 0.05))),
            $A < 0.003 && ($A = 0),
            $A && ((RA.x = OA(RA.x, MV, $A)), (RA.z = OA(RA.z, w, $A)), (sA.x *= 1 - $A), (sA.z *= 1 - $A)),
            hA.name === "purr360" && ((RA.x = hA.hx), (RA.z = hA.hz), (sA.x = sA.z = 0)),
            QA)
          ) {
            QA.t += t;
            const xA = gA(1, QA.t / QA.dur),
              uq = (xA - (z(mq * xA) / mq) * 0.35) * mq,
              PA = QA,
              Cq = PA.x + PA.s * PA.r * aA(PA.yaw),
              Dq = PA.z - PA.s * PA.r * z(PA.yaw),
              Nq = PA.yaw - (PA.s * uA) / 2,
              RV = Nq + PA.s * uq,
              kV = { x: Cq + PA.r * z(RV), z: Dq + PA.r * aA(RV) };
            ((sA = { x: (kV.x - C.x) / t, z: (kV.z - C.z) / t }), (RA = kV), xA >= 1 && (QA = null));
          }
          if ((FA && (D || hA.name !== "idle") && (FA = null), FA && !Z && NA(qA - o.x - IA * z(q), AA - o.z - IA * aA(q)) < 6)) {
            const xA = S();
            Vq(XA(xA - q)) > 0.05 ? (Z = { to: xA, w: 150 / IA }) : g(FA);
          }
          const cA = hA.name === "idle" && !kA && !R && !I && !$A && lA === "idle" && !FA;
          if (cA && !Z && !iV(hA.name) && qq > (oA ? 0.2 : pA.faceAfter)) {
            const xA = S();
            Vq(XA(xA - q)) > 0.25 && (Z = { to: xA, w: 95 / IA });
          }
          if (
            (cA && !Z && sq && sq.t < 0.5 && aA(q) < 0.45 && (Z = { to: S(), w: 330 / IA }),
            Z && (Vq(XA(Z.to - q)) < 0.03 || R) && (Z = null),
            hA.name === "spinFall" &&
              hA.t > 0.05 &&
              hA.t < 0.4 &&
              ((q = XA(q + XA(DA - q) * gA(1, t / (0.4 - hA.t) / LA.spinFall.duration))), (a = q)),
            hA.name !== "spinFall" && !cV(hA.name) && !(hA.name === "wake" && hA.full))
          ) {
            const xA = eA(1, Math.ceil(t / 0.006)),
              uq = t / xA;
            let PA = 0,
              Cq = 0;
            for (let Dq = 1; Dq <= xA; Dq++)
              (G(uq, { x: OA(C.x, RA.x, Dq / xA), z: OA(C.z, RA.z, Dq / xA) }, sA), (PA += n.x / xA), (Cq += n.z / xA));
            ((n.x = PA), (n.z = Cq));
          } else ((n.x = n.z = 0), (V *= vA(-t / 0.05)));
          C = RA;
          const d = aA(q),
            BA = z(q),
            WA = NA(BA, d * 0.72),
            x = n.x * BA + n.z * d,
            iA = NA(n.x, n.z);
          if (((Qq += (NA(x, 0.45 * (n.x * d - n.z * BA)) - Qq) * (1 - vA(-t / 0.045))), TA)) {
            const xA = NA(qA - o.x, AA - o.z) - IA,
              uq = I ? xA / eA(I.v, 1) : 0;
            if (!I || uq < 0.07) {
              const PA = TA;
              TA = null;
              for (const Cq of PA) F(Cq);
            }
          }
          const nA = Qq * WA;
          if (hA.name === "idle") {
            const xA = lA;
            (kA && lA === "run" && (lA = "walk"),
              (Zq = nA < pA.walkOff ? Zq + t : 0),
              mA
                ? (lA = nA > pA.walkOn ? "walk" : Zq > 0.05 ? "idle" : lA)
                : lA === "run"
                  ? nA < pA.runOff && (lA = nA < pA.walkOn ? "idle" : "walk")
                  : nA > pA.runOn && !kA && (fq += t) > 0.07 * (1 - iq(190, 290, nA))
                    ? (lA = "run")
                    : lA === "walk"
                      ? Zq > 0.05 && (lA = "idle")
                      : nA > pA.walkOn && !Z && (lA = "walk"),
              nA <= pA.runOn && (fq = 0),
              lA !== xA && (lA === "idle" ? ((P = 0), yV(0.17)) : ((_A = m(lA)), yV(xA === "idle" ? 0.13 : 0.11))),
              lA === "idle" && (P += t / LA.idle.duration));
          }
          let SA = 1;
          bq = 0;
          let cq = 0;
          if (hA.name === "idle" && lA !== "idle") {
            const xA = CA.gait[lA],
              uq = lA === "walk" ? pA.walkRate : pA.runRate,
              PA = OA(pA.stretch[0], pA.stretch[1], d ** 4);
            SA = jA(Qq / (xA.stride * pA.ease[lA]), 1, PA);
            let Cq = (Vq(x) > 0.4 * iA ? x : 0) / (xA.stride * SA);
            const Dq = uq * 1.02;
            if (((bq = lA === "run" || mA ? iq(1, 1.25, Vq(Cq) / Dq) : 0), lA === "run" && bq > 0)) {
              const Nq = jA(Vq(Cq) / Dq, 1, 4),
                RV = xA.airAt(_A);
              ((Cq = Uq(Cq) * (RV >= 0 ? OA(Dq, 2.7, iq(1, 2, Nq)) : Dq * OA(1, 1.45, iq(1, 2, Nq)))),
                (cq = RV >= 0 ? z(uA * RV) * 9 * iq(1, 2.4, Nq) : 0));
            } else Cq = jA(Cq, -Dq, Dq);
            (lA === "run" && Vq(Cq) < 1.6 && (Cq = Cq < -0.3 ? Cq : 1.6), (_A = Eq(_A + Cq * t)));
          }
          if (
            ((Aq += (cq - Aq) * (1 - vA(-t / 0.03))),
            hA.name === "idle" &&
              !R &&
              !TA &&
              !I &&
              !QA &&
              !Z &&
              !$A &&
              lA === "idle" &&
              !FA &&
              (cA || mA) &&
              (oA ? qq > 0.22 && qV("loading", 0.3) : qq > pA.sitAfter && qV("sit", 0.34)),
            hA.name === "loading")
          ) {
            if (D) (qV("idle", 0.16), (lA = "idle"), (P = 0));
            else if (!oA) {
              const xA = hA.t;
              (qV("sit", 0.2, xA % 1), (qq = eA(qq, pA.sitAfter)));
            }
          }
          let VA;
          const Sq = hA.name;
          if (Sq === "idle") {
            if (lA === "idle") VA = LA.idle.pose(mA ? 0 : Eq(P));
            else if (mA && bq > 0) VA = LA.idle.pose(0);
            else if (((VA = LA[lA].pose(_A)), SA > 1)) for (const xA of yq) VA[xA].z = CA.gait[lA].mid[xA] + (VA[xA].z - CA.gait[lA].mid[xA]) * SA;
          } else
            mA && Sq === "roll"
              ? (VA = LA.roll.pose(0.86))
              : mA && iV(Sq)
                ? ((VA = LA[Sq].pose(Sq === "spinFall" ? 0.74 : 0.5)), Sq === "purr360" && (VA.root.yaw = 0))
                : (VA = LA[Sq].pose(LA[Sq].loop ? Eq(hA.t) : gA(1, hA.t), q));
          if ((R && T(VA, t), kA)) {
            const xA = !I && NA(qA - o.x, AA - o.z) < IA + 34;
            if (
              ((kA.t += t),
              (kA.g += ((kA.on && xA && Sq === "idle" ? 1 : 0) - kA.g) * (1 - vA(-t / 0.075))),
              Sq === "spinFall" || (!kA.on && kA.g < 0.01))
            )
              kA = null;
            else {
              const uq = B().stretchAt(mA ? 0 : Eq(kA.t / LA.stretch.duration), kA.h),
                PA = kA.g;
              for (const [Cq, Dq] of [
                ["pelvis", 0.85],
                ["chest", 0.9],
                ["head", 0.9],
                ["earL", 1],
                ["earR", 1],
                ["tail", 0.9],
              ])
                for (const Nq in VA[Cq]) VA[Cq][Nq] = OA(VA[Cq][Nq], uq[Cq][Nq], PA * Dq);
              for (const Cq of ["legBL", "legBR"]) VA[Cq].z += -5 * PA;
              for (const Cq of ["legFL", "legFR"]) for (const Dq in VA[Cq]) VA[Cq][Dq] = OA(VA[Cq][Dq], uq[Cq][Dq], PA);
            }
          }
          sq &&
            ((sq.t += t / LA.meow.duration),
            (sq.clock += t),
            (sq.loud += (sq.to - sq.loud) * (1 - vA(-t / 0.05))),
            (qq = gA(qq, 0.1)),
            sq.t >= 1 || Sq === "spinFall" ? (sq = null) : B().scream(VA, B().meowAt(sq.t), sq.loud, mA ? 0 : sq.clock));
          const oV = R ? dA[R.side] : kA && kA.g > 0.02 ? dA.both : [];
          if ((VV(VA, Xq), zq)) {
            if (zq.fresh) {
              zq.fresh = !1;
              for (let PA = 0; PA < hV; PA++) {
                let Cq = _q[PA] - Xq[PA],
                  Dq = _q[PA] - Pq[PA];
                (Oq[PA][2] && ((Cq = XA(Cq)), (Dq = XA(Dq))), (Dq /= Tq));
                const Nq = (3 * Vq(Cq)) / zq.dur;
                ((Lq[PA] = Cq), (bA[PA] = Dq * Cq > 0 ? Uq(Dq) * gA(Vq(Dq), Nq * 0.5) : Uq(Dq) * gA(Vq(Dq), Nq)));
              }
            }
            zq.t += t;
            const xA = lV(zq.dur, zq.t),
              uq = lV(zq.dur * 1.6, zq.t);
            for (let PA = 0; PA < hV; PA++) {
              const Cq = Oq[PA][0] === "tail" ? uq : xA;
              Xq[PA] += Lq[PA] * Cq[0] + bA[PA] * Cq[1];
            }
            for (let PA = 0; PA < hV; PA++) VA[Oq[PA][0]][Oq[PA][1]] = Xq[PA];
            (dq(VA.fx, ["zzz", "hearts", "stars", "impactL", "impactR", "purr", "meow", "loud"]), dq(VA.eyes, ["open", "happy", "dizzy"]));
            for (const PA of yq) ((VA[PA].curl = jA(VA[PA].curl, 0, 1)), VA.root.roll || (VA[PA].y = eA(VA[PA].y, 0)));
            zq.t >= zq.dur * 1.6 && (zq = null);
          }
          (Pq.set(_q),
            _q.set(Xq),
            (Tq = t),
            (sV = { sleep: 1, spinFall: 1, purr360: 1 }[Sq] ? VA.fx.phase : Eq(sV + t * 0.35)),
            (VA.fx.phase = sV),
            Sq === "spinFall" ? (CV = VA.eyes.phase) : (VA.eyes.phase = CV),
            (SV += ((oA ? 1 : 0) - SV) * (1 - vA(-t / 0.06))),
            SV < 0.004 ? ((SV = 0), (Kq = 0)) : (Kq += t * CA.spin),
            (VA.spinner.alpha = gA(1, SV * 1.02)),
            (VA.spinner.phase = Eq(CA.spin0 + Kq)),
            MA(VA, t, sA, qA, AA, p),
            (hq = eA(0, hq - t / 0.3)));
          const pV = mA ? 0 : 4.5 * iq(9, 15, Vq(V)) * (Sq === "idle" ? 1 : 0),
            eV = mA ? 0 : Aq + 11 * z(uA * hq) + pV;
          (eV > 0 && ((VA.root.y += eV), (VA.shadow.scale *= 1 - 0.012 * eV), (VA.shadow.alpha *= 1 - 0.015 * eV)),
            X(VA, t, Sq, oV, eV),
            (VA.root.yaw += q));
          const nq =
            Sq === "spinFall"
              ? Sq
              : R
                ? Bq[R.side]
                : kA && kA.on
                  ? "stretch"
                  : sq
                    ? "meow"
                    : Sq === "purr360" || Sq === "roll"
                      ? Sq
                      : oA
                        ? "loading"
                        : Sq === "idle"
                          ? Z
                            ? "walk"
                            : lA
                          : Sq;
          if (
            ((IV = {
              pose: VA,
              x: Hq(o.x),
              y: jq(o.z),
              scale: UA,
              state: nq,
              hotspot: { x: GA.x, y: GA.y },
              grip: kA && kA.g > 0.02 ? { x: Hq(kA.x), y: jq(kA.z), g: kA.g, on: kA.on } : null,
              away: NA(Hq(o.x + IA * z(q)) - GA.x, jq(o.z + IA * aA(q)) - GA.y),
            }),
            nq !== yA)
          ) {
            const xA = yA;
            ((yA = nq), vq("state", { state: nq, prev: xA }));
          }
          return (R && R.now && ((R.now = !1), vq("hit", { side: R.side, x: GA.x, y: GA.y })), IV);
        }
        function T(t, Q) {
          const M = () => Bq[R.side],
            p = YA.length ? 1.7 : 1;
          if (
            ((R.t += (Q / LA[M()].duration) * (R.t < CA.hit ? p : p * 1.25)),
            R.t >= CA.hit && !R.hit && ((R.hit = !0), (R.now = !0), (R.hx = C.x), (R.hz = C.z)),
            YA.length && R.hit && !R.now && R.t > CA.hit + 0.08 && ((R = { side: YA.shift(), t: 0.1, hit: !1, chained: !0 }), yV(0.07)),
            R.t >= 1)
          ) {
            ((R = null), (qq = 0));
            return;
          }
          const J = LA[M()],
            u = J.pose(R.t, q),
            D = J.pose(0, q),
            U = dA[R.side],
            k = lA === "idle" ? 0 : 1;
          R.mv = R.mv == null ? k : R.mv + (k - R.mv) * (1 - vA(-Q / 0.05));
          const N = (R.chained ? 1 : iq(0, 0.1, R.t)) * (1 - iq(0.76, 1, R.t)),
            v = R.mv;
          for (const O in u) {
            if (O === "spinner" || O === "shadow") continue;
            if (U.includes(O)) {
              for (const tA in u[O]) t[O][tA] = OA(t[O][tA], u[O][tA], N);
              continue;
            }
            const oA =
              O === "fx"
                ? 1
                : yq.includes(O)
                  ? 1 - v
                  : O === "pelvis"
                    ? 1 - 0.55 * v
                    : O === "root"
                      ? 1 - 0.6 * v
                      : O === "chest"
                        ? 1 - 0.3 * v
                        : 1 - 0.15 * v;
            for (const tA in u[O]) (O === "fx" && tA === "phase") || (t[O][tA] += (u[O][tA] - D[O][tA]) * oA);
          }
        }
        function MA(t, Q, M, p, J, u) {
          const D = hA.name,
            U = D === "idle" && !mA,
            k = BV;
          AV.w += ((U ? 1 : D === "sit" || D === "loading" ? 0.25 : 0) - AV.w) * (1 - vA(-Q / 0.09));
          const N = Q / 4;
          for (let SA = 0; SA < 4; SA++)
            ((k.vx += (n.x - k.vx) * (1 - vA(-N / 0.03))),
              (k.vz += (n.z - k.vz) * (1 - vA(-N / 0.03))),
              (k.ax += ((k.vx - k.tx) * 300 - k.ax * 17) * N),
              (k.az += ((k.vz - k.tz) * 300 - k.az * 17) * N),
              (k.tx += k.ax * N),
              (k.tz += k.az * N),
              (DV.v += ((jA(V, -9, 9) * 0.075 - DV.x) * 210 - DV.v * 13) * N),
              (DV.x += DV.v * N));
          if (mA) return;
          const v = aA(q),
            O = z(q),
            oA = k.tx - k.vx,
            tA = k.tz - k.vz,
            qA = AV.w,
            AA = tq((oA * O + tA * v) * 0.02, 6) * qA,
            sA = tq((oA * v - tA * O) * 0.016, 4) * qA;
          ((t.pelvis.z += AA * 0.4),
            (t.chest.z += AA * 0.8),
            (t.head.z += AA * 1.35),
            (t.head.y -= Vq(AA) * 0.3),
            (t.chest.y -= Vq(AA) * 0.15),
            (t.head.pitch += AA * 0.022),
            (t.pelvis.x += sA * 0.3),
            (t.chest.x += sA * 0.6),
            (t.head.x += sA * 1.1),
            (t.head.roll -= sA * 0.02),
            (t.earL.pitch += eA(0, -AA) * 0.02),
            (t.earR.pitch += eA(0, -AA) * 0.02));
          const RA = tq(DV.x, 0.75) * qA;
          ((t.tail.side -= RA * 0.6), (t.tail.curlSide -= RA * 1.5), (t.tail.curlUp += tq(AA * 0.05, 0.3)));
          const cA = p + M.x * pA.look - o.x,
            d = J + M.z * pA.look - o.z,
            BA = NA(cA, d);
          let WA = 0,
            x = 0,
            iA = 0;
          if (U && BA > 0.5 * IA) {
            const SA = XA(HA(cA, d) - q);
            ((WA = jA(SA, -0.85, 0.85) * (Vq(SA) > 2.6 ? 0.3 : 1)),
              (x = jA(SA * 1.4, -1, 1)),
              (iA = -jA((IA - BA) / IA, 0, 0.6) + 0.35 * (R ? 1 : 0) * -1));
          }
          const nA = 1 - vA(-Q / 0.055);
          ((AV.yaw += (WA * 0.8 - AV.yaw) * nA),
            (AV.ex += (x - AV.ex) * nA),
            (AV.ey += (iA - AV.ey) * nA),
            (t.head.yaw += AV.yaw * qA),
            (t.head.roll -= AV.yaw * 0.12 * qA),
            (t.eyes.lookX = jA(t.eyes.lookX + AV.ex * qA, -1, 1)),
            (t.eyes.lookY = jA(t.eyes.lookY + AV.ey * qA, -1, 1)));
        }
        function X(t, Q, M, p, J) {
          const u = q + t.root.yaw,
            D = aA(u),
            U = z(u),
            k = o.x + t.root.x,
            N = o.z + t.root.z,
            v = M === "idle" || M === "sit" || M === "loading",
            O = J > 1.2 || !v,
            oA = yq.filter((WA) => Yq[WA] && Yq[WA].step),
            tA = Qq < 14 && Vq(V) < 0.6,
            qA = NA(n.x, n.z * Jq) + Vq(V) * 20,
            AA = jA(0.17 - qA * 2e-4, 0.09, 0.17),
            sA = [];
          for (const WA of yq) {
            const x = t[WA],
              iA = k + x.x * D + x.z * U,
              nA = N - x.x * U + x.z * D,
              SA = Yq[WA] || (Yq[WA] = { x: iA, z: nA, y: x.y, rx: 0, rz: 0, h: 0, step: null, down: !0 });
            if (((SA.bx = iA), (SA.bz = nA), (SA.curl = x.curl), (SA.by = x.y), O || x.y > 0.9 || p.includes(WA))) {
              ((SA.step = null), (SA.down = !1));
              const VA = vA(-Q / (p.includes(WA) ? 0.03 : O ? 0.05 : 0.04));
              ((SA.rx *= VA), (SA.rz *= VA), (SA.h *= VA));
            } else if (SA.step) {
              const VA = SA.step;
              VA.u = gA(1, VA.u + Q / VA.dur);
              const Sq = iq(0, 1, VA.u),
                oV = VA.tx == null ? 1 : 1 - iq(0.35, 0.7, VA.u),
                gV = iA + jA(n.x * VA.dur * 0.6, -14, 14),
                pV = nA + jA(n.z * VA.dur * 0.6, -14, 14);
              ((VA.tx = oV === 1 ? gV : OA(VA.tx, gV, oV)),
                (VA.tz = oV === 1 ? pV : OA(VA.tz, pV, oV)),
                (SA.rx = OA(VA.x, VA.tx, Sq) - iA),
                (SA.rz = OA(VA.z, VA.tz, Sq) - nA),
                (SA.h = VA.h * z(uA * VA.u)),
                (SA.curl = eA(SA.curl, 0.5 * z(uA * VA.u))),
                VA.u >= 1 && ((SA.step = null), (SA.down = !0), (SA.h = 0)));
            } else {
              if ((SA.down ? ((SA.rx = SA.x - iA), (SA.rz = SA.z - nA)) : (SA.down = !0), (SA.h *= vA(-Q / 0.03)), bq > 0 && lA !== "idle")) {
                const VA = vA((-Q / 0.05) * bq);
                ((SA.rx *= VA), (SA.rz *= VA));
              }
              sA.push([NA(SA.rx, SA.rz * Jq), WA, SA]);
            }
          }
          sA.sort((WA, x) => x[0] - WA[0]);
          const RA = { legFL: "legFR", legFR: "legFL", legBL: "legBR", legBR: "legBL" },
            cA = tA && lA === "idle" ? pA.settleAt : pA.stepAt,
            d = pA.stepMax * (lA === "run" ? 1.4 : 1);
          let BA = oA.length;
          for (const [WA, x, iA] of sA)
            (WA > d || (WA > cA && BA < 2 && !Yq[RA[x]].step)) &&
              ((iA.step = { u: 0, dur: WA > d ? AA * 0.75 : AA, x: iA.x, z: iA.z, h: jA(3 + WA * 0.35, 3, 9) }), BA++);
          for (const WA of yq) {
            const x = Yq[WA],
              iA = t[WA];
            let nA = x.bx + x.rx,
              SA = x.bz + x.rz,
              cq = 0;
            if (kA && !R && p.includes(WA)) {
              const oV = aA(q),
                gV = z(q),
                pV = kA.g;
              let eV = C.x - (o.x + IA * gV),
                nq = C.z - (o.z + IA * oV);
              const xA = NA(eV, nq),
                uq = 26;
              (xA > uq && ((eV *= uq / xA), (nq *= uq / xA)),
                (kA.x = o.x + IA * gV + eV),
                (kA.z = o.z + IA * oV + nq),
                (nA += eV * pV),
                (SA += nq * pV),
                (t.chest.x += (eV * oV - nq * gV) * 0.15 * pV),
                (t.chest.z += (eV * gV + nq * oV) * 0.15 * pV));
            } else if (p.includes(WA)) {
              const oV = LA[Bq[R.side]],
                gV = oV.pose(CA.hit, q)[WA],
                pV = { x: p.length > 1 ? 0 : gV.x, z: gV.z },
                eV = 0.25 / p.length,
                nq = iq(0.12, CA.hit, R.t) * (1 - iq(0.56, 0.86, R.t)),
                xA = aA(q),
                uq = z(q),
                PA = pV.z + 1.8,
                Cq = R.hit ? R.hx : C.x,
                Dq = R.hit ? R.hz : C.z;
              let Nq = Cq - (o.x + pV.x * xA + PA * uq),
                RV = Dq - (o.z - pV.x * uq + PA * xA);
              const kV = NA(Nq, RV),
                UV = 26;
              (kV > UV && ((Nq *= UV / kV), (RV *= UV / kV)),
                (R.cx = Nq * nq),
                (R.cz = RV * nq),
                (nA += R.cx),
                (SA += R.cz),
                (cq = 0),
                (t.chest.x += (R.cx * xA - R.cz * uq) * eV),
                (t.chest.z += (R.cx * uq + R.cz * xA) * eV),
                (x.lx = nA),
                (x.lz = SA),
                (x.wasHit = !0));
            } else x.wasHit && (x.wasHit = !1);
            ((x.x = nA), (x.z = SA), (x.y = iA.y + x.h + cq));
            const VA = nA - k,
              Sq = SA - N;
            ((iA.x = VA * D - Sq * U), (iA.z = VA * U + Sq * D), (iA.y = x.y), (iA.curl = x.curl));
          }
        }
        const b = {
          pointerMove: uV,
          press: r,
          scroll: $q,
          meow: K,
          grab: A,
          drop: i,
          trigger: h,
          update: W,
          pointerLeave: e,
          setLoading(t) {
            ((kq = !!t), t || (tV = 0));
          },
          setBounds(t, Q) {
            ((lq = t > 0 ? t : 1 / 0), (xq = Q > 0 ? Q : 1 / 0));
            const M = jA(GA.x, 0, lq),
              p = jA(GA.y, 0, xq);
            (M !== GA.x || p !== GA.y) && ((GA.x = M), (GA.y = p), (GA.hist.length = 0), rV.reset(), wq());
          },
          setScale(t) {
            if (!(t > 0) || t === UA) return;
            const Q = pq(GA.x),
              M = oq(GA.y);
            UA = t;
            const p = pq(GA.x) - Q,
              J = oq(GA.y) - M;
            ((o.x += p),
              (o.z += J),
              (C.x += p),
              (C.z += J),
              (MV += p),
              (w += J),
              hA.hx != null && ((hA.hx += p), (hA.hz += J)),
              kA && ((kA.x += p), (kA.z += J)),
              QA && ((QA.x += p), (QA.z += J)),
              R && R.hx != null && ((R.hx += p), (R.hz += J)));
            for (const u in Yq) {
              const D = Yq[u];
              ((D.x += p), (D.z += J), D.step && ((D.step.x += p), (D.step.z += J), D.step.tx != null && ((D.step.tx += p), (D.step.tz += J))));
            }
          },
          setReducedMotion(t) {
            mA !== !!t && ((mA = !!t), yV(0.15));
          },
          on(t, Q) {
            return Mq[t] ? (Mq[t].add(Q), () => Mq[t].delete(Q)) : () => {};
          },
          attach: _,
          get state() {
            return yA;
          },
          _: {
            TUNE: pA,
            facts: CA,
            get feet() {
              return Yq;
            },
            get root() {
              return o;
            },
            get yaw() {
              return q;
            },
            get gait() {
              return lA;
            },
            get hold() {
              return $A;
            },
            get speed() {
              return Qq;
            },
          },
        };
        return (VV(LA.idle.pose(0), _q), Pq.set(_q), b);
        function _(t, Q) {
          const M = t || window,
            p = M.document || M.ownerDocument || M,
            J = [],
            u = Object.assign({ touchLift: pA.touchLift }, Q),
            D = (d, BA, WA, x) => {
              (d.addEventListener(BA, WA, x), J.push(() => d.removeEventListener(BA, WA, x)));
            },
            U = (d) => (d.timeStamp > 0 ? d.timeStamp : performance.now()),
            k = new Map();
          let N = null,
            v = null,
            O = 0,
            oA = -1e9;
          const tA = (d, BA, WA) => {
              WA - oA < 60 || ((oA = WA), r("right", d, BA, WA));
            },
            qA = (d, BA) => {
              const WA = d.getCoalescedEvents ? d.getCoalescedEvents() : null;
              if (WA && WA.length) for (const x of WA) BA(x);
              else BA(d);
            };
          (D(
            M,
            "pointermove",
            (d) => {
              if (d.pointerType !== "touch") {
                qA(d, (WA) => uV(WA.clientX, WA.clientY, U(WA)));
                return;
              }
              const BA = k.get(d.pointerId);
              if (BA) {
                if (v) {
                  const WA = BA.x - d.clientX,
                    x = BA.y - d.clientY;
                  ((BA.x = d.clientX),
                    (BA.y = d.clientY),
                    !v.moved && NA(BA.x - BA.x0, BA.y - BA.y0) > pA.slop && (v.moved = !0),
                    v.moved && $q(WA, x, U(d)));
                  return;
                }
                BA === N &&
                  ((BA.x = d.clientX),
                  (BA.y = d.clientY),
                  !BA.drag && NA(BA.x - BA.x0, BA.y - BA.y0) > pA.slop && ((BA.drag = !0), clearTimeout(O)),
                  BA.drag && qA(d, (WA) => uV(WA.clientX, WA.clientY - u.touchLift, U(WA))));
              }
            },
            { passive: !0 },
          ),
            D(M, "pointerdown", (d) => {
              if (d.pointerType !== "touch") {
                d.button === 2 || (d.button === 0 && d.ctrlKey)
                  ? tA(d.clientX, d.clientY, U(d))
                  : d.button === 1
                    ? r("both", d.clientX, d.clientY, U(d))
                    : d.button === 0 && r("left", d.clientX, d.clientY, U(d));
                return;
              }
              const BA = { x0: d.clientX, y0: d.clientY, x: d.clientX, y: d.clientY, t: U(d), drag: !1, done: !1 };
              (k.set(d.pointerId, BA),
                clearTimeout(O),
                k.size === 1
                  ? ((N = BA),
                    (O = setTimeout(() => {
                      N !== BA ||
                        BA.drag ||
                        (uV(BA.x, BA.y - u.touchLift, performance.now()),
                        (O = setTimeout(() => {
                          N === BA && !BA.drag && !BA.done && ((BA.done = !0), tA(BA.x, BA.y - u.touchLift, performance.now()));
                        }, pA.longPressMs - 160)));
                    }, 160)))
                  : k.size === 2 && N && !N.drag && !N.done && BA.t - N.t < 300
                    ? ((N.done = BA.done = !0), (v = { x: N.x, y: N.y, moved: !1 }))
                    : k.size === 3 && v && !v.moved && (v.three = !0));
            }),
            D(p, "keydown", (d) => {
              const BA = /Volume(Up|Down|Mute)$/.exec(d.key || "") || /Volume(Up|Down|Mute)$/.exec(d.code || "");
              BA && K(BA[1] === "Up" ? 1 : 0);
            }),
            D(M, "mousedown", (d) => {
              d.button === 1 && d.preventDefault();
            }),
            D(M, "pointerup", (d) => {
              const BA = k.get(d.pointerId);
              if (BA) {
                if ((k.delete(d.pointerId), v)) {
                  (v.moved || ((v.moved = !0), v.three ? r("both", v.x, v.y, U(d)) : tA(v.x, v.y, U(d))), k.size || (v = N = null));
                  return;
                }
                BA === N && (clearTimeout(O), (N = null), !BA.drag && !BA.done && U(d) - BA.t < pA.longPressMs && r("left", BA.x, BA.y, U(d)));
              }
            }),
            D(M, "pointercancel", (d) => {
              (k.delete(d.pointerId) && (clearTimeout(O), (N = v = null)), e());
            }),
            D(
              M,
              "wheel",
              (d) => {
                if (d.ctrlKey) return;
                const BA = d.deltaMode === 1 ? 16 : d.deltaMode === 2 ? 800 : 1;
                $q(d.deltaX * BA, d.deltaY * BA, U(d));
              },
              { passive: !0 },
            ));
          const AA = () => (p.defaultView || window).scrollY || 0;
          let sA = AA(),
            RA = -1e9;
          (D(
            p,
            "scroll",
            (d) => {
              const BA = AA(),
                WA = U(d),
                x = BA - sA,
                iA = WA - RA < 150;
              ((sA = BA), (RA = WA), iA && $q(0, x, WA));
            },
            { passive: !0 },
          ),
            D(M, "contextmenu", (d) => {
              d.preventDefault();
            }),
            D(p.documentElement || p, "pointerleave", (d) => {
              d.pointerType !== "touch" && e();
            }));
          const cA = p.defaultView || window;
          return (
            D(cA, "blur", () => {
              (k.clear(), (N = v = null), clearTimeout(O), e());
            }),
            D(p, "visibilitychange", () => {
              p.hidden && (k.clear(), (N = v = null), clearTimeout(O), e());
            }),
            () => {
              (clearTimeout(O), J.forEach((d) => d()));
            }
          );
        }
      }
      const fA = { create: YV, Shake: Wq, TUNE: pA };
      ((JA.CatController = fA), typeof module < "u" && (module.exports = fA));
})(globalThis);
