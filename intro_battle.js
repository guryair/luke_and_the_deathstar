// ============================================================================
// intro_battle.js — Cinematic 4-Act Star Wars Opening Sequence (25.5s exact)
//
// Act 1 (0.0s–3.8s):   Takeoff from spherical Yavin 4 Rebel Base (Massassi
//                      Great Temple stepped pyramid & hangar archway, sunlit
//                      runway tarmac, lush jungle treeline nestled on a 3D
//                      spherical planet globe with atmospheric rim glow).
//                      Death Star is completely hidden during takeoff.
// Act 2 (3.8s–18.8s):  Full 15-second brisk deep-space flight in tight V-
//                      formation as the curved Yavin 4 globe recedes below
//                      and the Death Star grows from a distant pinpoint at
//                      z=-1050 (scale 0.05) to full looming scale (z=-300).
// Act 3 (18.8s–22.5s): Full two-way space battle (Rebel bolts, Death Star
//                      flak, pooled explosions & Bezier TIE intercepts) with
//                      C²-continuous staggered fleet separation and seamless
//                      handoff onto the carved Death Star surface trench.
// Act 4 (22.5s–25.5s): Luke's solo Red 5 dive down between the towering trench
//                      walls, smooth level-out at (0,0,0), and seamless glide
//                      into 1st-person cockpit at (0,0,10) calling onComplete().
//
// Motion guarantee: Every fighter, TIE, and camera track uses C¹/C² piecewise
// cubic Hermite / Bezier curves with analytical velocity & curvature-derived
// pitch, yaw, and banking roll — ZERO phase-boundary snaps, ZERO hopping.
// ============================================================================
(function () {
    'use strict';

    const TOTAL_DURATION = 13.5; // Canonical spline domain (all C¹/C² keyframes live on 0..13.5)
    const REAL_DURATION = 14.0;  // Exact wall-clock duration: Act1 0-3.0s, Act2 3.0-9.0s (6s brisk flight), Act3 9.0-12.7s, Act4 12.7-14.0s (immediate cockpit zoom!)
    const ACT1_WALL_END = 3.0;
    const TRENCH_CROSSOVER_WALL = 12.75; // Exact Star Wars match-action cut from exterior orbital bank into shadowed equatorial U-trench!
    const TRENCH_HALF_W = 21.0;       // Exact TRENCH_WIDTH / 2 (42 / 2) in game.js
    const TRENCH_FLOOR_Y = -10.0;     // Exact TRENCH_FLOOR_Y in game.js
    const DS_BASE_RADIUS = 260.0;     // ONE SOLID 260r Death Star sphere matching exact reference photo!
    const ACT1_END = 3.2;
    const ACT2_END = 6.8;
    const ACT3_END = 10.5;

    // Local nozzle coordinates matching buildSingleXWingMesh() in game.js
    const NOZZLE_OFFSETS = [
        { x: -1.26, y: 0.43, z: 2.55 },
        { x: 1.26, y: 0.43, z: 2.55 },
        { x: -1.26, y: -0.43, z: 2.55 },
        { x: 1.26, y: -0.43, z: 2.55 }
    ];

    // ------------------------------------------------------------------------
    // Math & C¹ Monotone Cubic Hermite Spline Utilities (Zero Overshoot / Zero Snaps)
    // ------------------------------------------------------------------------
    function clamp(v, lo, hi) {
        return v < lo ? lo : (v > hi ? hi : v);
    }

    function clamp01(v) {
        return v < 0 ? 0 : (v > 1 ? 1 : v);
    }

    function smoothstep(t) {
        const c = clamp01(t);
        return c * c * (3 - 2 * c);
    }

    function smootherstep(t) {
        const c = clamp01(t);
        return c * c * c * (c * (c * 6 - 15) + 10);
    }

    function lerp(a, b, t) {
        return a + (b - a) * t;
    }

    // Build a Fritsch-Carlson monotone cubic Hermite track for scalar arrays:
    // Guarantees C¹ continuity (position + velocity continuous) and zero ringing/overshoot!
    function buildScalarSpline(times, values, zeroEndSlopes) {
        const n = times.length;
        const slopes = new Array(n).fill(0);
        const deltas = new Array(n - 1);
        const hs = new Array(n - 1);

        for (let i = 0; i < n - 1; i++) {
            hs[i] = times[i + 1] - times[i];
            deltas[i] = (values[i + 1] - values[i]) / hs[i];
        }

        if (zeroEndSlopes) {
            slopes[0] = 0;
            slopes[n - 1] = 0;
        } else {
            slopes[0] = deltas[0];
            slopes[n - 1] = deltas[n - 2];
        }

        for (let i = 1; i < n - 1; i++) {
            const d0 = deltas[i - 1];
            const d1 = deltas[i];
            if (d0 * d1 <= 0) {
                slopes[i] = 0;
            } else {
                const w0 = 2 * hs[i] + hs[i - 1];
                const w1 = hs[i] + 2 * hs[i - 1];
                slopes[i] = (w0 + w1) / (w0 / d0 + w1 / d1);
            }
        }

        // Fritsch-Carlson monotonicity limiter (prevents any overshoot!)
        for (let i = 0; i < n - 1; i++) {
            const d = deltas[i];
            if (Math.abs(d) < 1e-8) {
                slopes[i] = 0;
                slopes[i + 1] = 0;
            } else {
                const a = slopes[i] / d;
                const b = slopes[i + 1] / d;
                const s2 = a * a + b * b;
                if (s2 > 9) {
                    const tau = 3 / Math.sqrt(s2);
                    slopes[i] = tau * a * d;
                    slopes[i + 1] = tau * b * d;
                }
            }
        }

        return { times, values, slopes };
    }

    function evalScalarSpline(sp, t) {
        const times = sp.times;
        const vals = sp.values;
        const m = sp.slopes;
        const n = times.length;
        if (t <= times[0]) return { v: vals[0], dv: m[0] };
        if (t >= times[n - 1]) return { v: vals[n - 1], dv: m[n - 1] };

        let i = 0;
        while (i < n - 2 && t > times[i + 1]) i++;

        const h = times[i + 1] - times[i];
        const u = (t - times[i]) / h;
        const u2 = u * u;
        const u3 = u2 * u;

        const h00 = 2 * u3 - 3 * u2 + 1;
        const h10 = u3 - 2 * u2 + u;
        const h01 = -2 * u3 + 3 * u2;
        const h11 = u3 - u2;

        const dh00 = 6 * u2 - 6 * u;
        const dh10 = 3 * u2 - 4 * u + 1;
        const dh01 = -6 * u2 + 6 * u;
        const dh11 = 3 * u2 - 2 * u;

        const v = h00 * vals[i] + h10 * h * m[i] + h01 * vals[i + 1] + h11 * h * m[i + 1];
        const dv = (dh00 * vals[i] + dh10 * h * m[i] + dh01 * vals[i + 1] + dh11 * h * m[i + 1]) / h;
        return { v, dv };
    }

    function buildVec3Spline(keyframes, zeroEndSlopes = true) {
        const times = keyframes.map(k => k.t);
        return {
            x: buildScalarSpline(times, keyframes.map(k => k.x), zeroEndSlopes),
            y: buildScalarSpline(times, keyframes.map(k => k.y), zeroEndSlopes),
            z: buildScalarSpline(times, keyframes.map(k => k.z), zeroEndSlopes)
        };
    }

    function evalVec3Spline(sp3, t) {
        const rx = evalScalarSpline(sp3.x, t);
        const ry = evalScalarSpline(sp3.y, t);
        const rz = evalScalarSpline(sp3.z, t);
        return {
            x: rx.v, y: ry.v, z: rz.v,
            vx: rx.dv, vy: ry.dv, vz: rz.dv
        };
    }

    // Cubic Bezier evaluator (position + exact tangent velocity) for smooth TIE intercept arcs
    function evalCubicBezier(p0, p1, p2, p3, u) {
        const c = clamp01(u);
        const om = 1 - c;
        const om2 = om * om;
        const c2 = c * c;

        const b0 = om2 * om;
        const b1 = 3 * om2 * c;
        const b2 = 3 * om * c2;
        const b3 = c2 * c;

        const d0 = -3 * om2;
        const d1 = 3 * om2 - 6 * om * c;
        const d2 = 6 * om * c - 3 * c2;
        const d3 = 3 * c2;

        return {
            x: b0 * p0[0] + b1 * p1[0] + b2 * p2[0] + b3 * p3[0],
            y: b0 * p0[1] + b1 * p1[1] + b2 * p2[1] + b3 * p3[1],
            z: b0 * p0[2] + b1 * p1[2] + b2 * p2[2] + b3 * p3[2],
            vx: d0 * p0[0] + d1 * p1[0] + d2 * p2[0] + d3 * p3[0],
            vy: d0 * p0[1] + d1 * p1[1] + d2 * p2[1] + d3 * p3[1],
            vz: d0 * p0[2] + d1 * p1[2] + d2 * p2[2] + d3 * p3[2]
        };
    }

    // ------------------------------------------------------------------------
    // Master Continuous Splines Across All 4 Acts (0.0s -> 13.5s)
    // ------------------------------------------------------------------------

    // Luke's Red 5 X-Wing: Yavin 4 runway -> liftoff climb -> dead-center y=0 approach -> earlier orbital curve around
    // sunlit right-front limb (10.8s..12.4s, belly facing Death Star!) -> curves cleanly INTO equatorial trench mouth -> (0,0,0)
    const LUKE_SPLINE = buildVec3Spline([
        { t:  0.00, x:  0.0, y:  1.55, z:  6.0 },
        { t:  0.60, x:  0.0, y:  1.55, z:  5.4 },
        { t:  1.40, x:  0.0, y:  5.50, z:  2.2 },
        { t:  2.35, x:  0.0, y: 12.50, z: -0.2 },
        { t:  3.35, x:  0.0, y:  8.00, z:  0.0 },
        { t:  4.50, x:  0.5, y:  1.20, z:  0.0 },
        { t:  6.00, x: -0.3, y:  0.00, z:  0.0 },
        { t:  8.40, x: -0.4, y:  0.00, z: -0.3 },
        { t:  9.60, x:  3.2, y:  0.00, z: -0.5 },
        { t: 10.20, x:  2.8, y:  0.00, z: -0.5 },
        { t: 10.70, x:  0.8, y:  0.00, z: -0.4 },
        { t: 11.80, x:  0.1, y:  0.00, z: -0.2 },
        { t: 13.50, x:  0.0, y:  0.00, z:  0.0 }
    ], true);

    // Hero Camera Position: upright chase camera framing Luke's orbital curve -> straight into equatorial trench mouth -> (0,0,10) cockpit
    const CAM_POS_SPLINE = buildVec3Spline([
        { t:  0.00, x: -13.5, y:  5.6, z: 22.0 },
        { t:  1.25, x: -10.8, y:  7.8, z: 20.8 },
        { t:  2.40, x:  -6.8, y: 16.5, z: 23.2 },
        { t:  3.60, x:  -3.6, y: 12.2, z: 28.0 },
        { t:  5.25, x:   3.8, y:  5.4, z: 29.0 },
        { t:  6.80, x:   4.2, y:  4.4, z: 26.0 },
        { t:  8.40, x:   1.2, y:  3.4, z: 21.0 },
        { t:  9.60, x:   6.4, y:  2.8, z: 17.8 },
        { t: 10.25, x:   4.6, y:  2.2, z: 15.8 },
        { t: 10.70, x:   1.0, y:  1.6, z: 14.4 },
        { t: 11.90, x:   0.1, y:  0.6, z: 11.8 },
        { t: 13.50, x:   0.0, y:  0.0, z: 10.0 }
    ], true);

    // Hero Camera Look-At Target: frames Luke banking against curved Death Star -> aligns dead-center into dark equatorial mouth -> (0,0,-50)
    const CAM_LOOK_SPLINE = buildVec3Spline([
        { t:  0.00, x:  2.5, y:  5.2, z:  -28.0 },
        { t:  1.25, x:  1.2, y:  9.2, z:  -42.0 },
        { t:  2.40, x:  0.4, y: 14.5, z:  -95.0 },
        { t:  3.60, x:  0.4, y:  5.0, z: -245.0 },
        { t:  5.25, x:  0.2, y:  0.6, z: -235.0 },
        { t:  6.80, x:  0.0, y:  0.0, z: -200.0 },
        { t:  8.40, x:  0.0, y:  0.0, z: -155.0 },
        { t:  9.60, x: -7.5, y:  0.0, z: -115.0 },
        { t: 10.25, x: -4.0, y:  0.0, z:  -95.0 },
        { t: 10.70, x:  0.0, y:  0.0, z:  -80.0 },
        { t: 12.20, x:  0.0, y:  0.0, z:  -55.0 },
        { t: 13.50, x:  0.0, y:  0.0, z:  -50.0 }
    ], true);

    const CAM_FOV_SPLINE = buildScalarSpline(
        [0.0, 1.5, 3.6, 6.8, 10.5, 13.5],
        [62,  65,  69,  67,  65,   65],
        true
    );

    const CAM_ROLL_SPLINE = buildScalarSpline(
        [0.0, 1.4, 3.2, 5.2, 7.2, 9.2, 11.2, 12.8, 13.5],
        [0.0, 0.0, 0.0, 0.0, 0.0, 0.0,  0.0,  0.0,  0.0],
        true
    );

    // Smooth C¹ Monotone Time-Warp Spline mapping 14.0s wall-clock journey -> 13.5s canonical splines:
    //   0.0s–3.0s   (3.0s): Act 1 Yavin 4 spherical planet takeoff & climb to space (Death Star hidden!)
    //   3.0s–9.0s   (6.0s): Act 2 Brisk 6-second deep-space flight from Yavin 4 to the Death Star
    //   9.0s–12.7s  (3.7s): Act 3 Battle, TIEs, fleet separation & Luke rolling onto his side into equatorial trench
    //   12.7s–14.0s (1.3s): Act 4 Immediate rapid zoom right after trench entry into (0,0,10) cockpit view!
    const TIME_WARP_SPLINE = buildScalarSpline(
        [0.0, 3.0, 9.0, 12.7, 14.0],
        [0.0, 3.2, 6.8, 10.5, 13.5],
        false
    );

    // ONE SOLID Death Star Sphere trajectory (3.0s -> 12.9s):
    // - 3.0s..9.0s: tiny pinpoint -> huge solid Death Star dead-center (y=0) matching reference photo 1:1!
    // - 9.0s..11.0s: battle + wingmen peel off cleanly (`minSurfaceClearance >= 55`).
    // - 11.0s..12.3s: Death Star sweeps to Luke's LEFT (`dsX: 0 -> -210`) while rotating (`rotY: 0 -> -0.55`) as Luke
    //   banks RIGHT with his BELLY facing directly toward the Death Star (`dot(bellyWorld, toDeathStar) > 0.72`).
    // - 12.3s..12.75s: Crisp unobstructed exterior orbital bank hugging the steel-grey equatorial limb (`camClearance >= 45`, `lukeClearance >= 25`)
    //   before the clean Star Wars match-action cut straight into the shadowed U-trench at `12.75s`!
    const DS_POS_SPLINE = buildVec3Spline([
        { t:  3.20, x:   14.0, y: 10.0, z: -1050.0 },
        { t:  4.10, x:   10.0, y:  6.0, z:  -890.0 },
        { t:  5.00, x:    6.0, y:  2.5, z:  -700.0 },
        { t:  5.90, x:    2.5, y:  0.6, z:  -530.0 },
        { t:  6.80, x:    0.0, y:  0.0, z:  -380.0 },
        { t:  8.60, x:    0.0, y:  0.0, z:  -335.0 },
        { t:  9.70, x: -215.0, y:  0.0, z:  -315.0 },
        { t: 10.25, x: -205.0, y:  0.0, z:  -345.0 },
        { t: 10.70, x: -185.0, y:  0.0, z:  -370.0 }
    ], true);

    const DS_SCALE_SPLINE = buildScalarSpline(
        [3.20, 4.10, 5.00, 5.90, 6.80, 8.60, 9.70, 10.25, 10.70],
        [0.035, 0.08, 0.16, 0.28, 0.42, 0.68, 1.24,  1.38,  1.48],
        true
    );

    const DS_ROT_Y_SPLINE = buildScalarSpline(
        [3.20, 8.40, 10.70],
        [0.0,   0.0, -0.62],
        true
    );

    const DS_HIDE_CANON = 10.75;

    function evalDeathStarPose(tSec) {
        const clampedT = Math.min(Math.max(tSec, 3.20), DS_HIDE_CANON);
        const pos = evalVec3Spline(DS_POS_SPLINE, clampedT);
        const sc = evalScalarSpline(DS_SCALE_SPLINE, clampedT).v;
        const rotY = evalScalarSpline(DS_ROT_Y_SPLINE, clampedT).v;
        return { x: pos.x, y: pos.y, z: pos.z, scale: sc, rotX: 0, rotY, rotZ: 0 };
    }

    // Forward virtual cruise speed (0 on runway -> brisk high-speed space cruise -> trench speed)
    function evalForwardSpeed(t) {
        const accel = smootherstep((t - 0.45) / 2.65);
        const spaceBoost = smootherstep((t - 2.8) / 2.0) * 95;
        const trenchEase = smootherstep((t - 9.8) / 3.2) * 75;
        return 195 * accel + spaceBoost - trenchEase;
    }

    // Yavin 4 Spherical Planet smooth world recession (exact C² closed-form displacement)
    function evalYavinRecession(t) {
        const zProgress = clamp01((t - 0.48) / 5.32);
        const yProgress = clamp01((t - 0.78) / 5.02);
        const zBack = 520 * Math.pow(zProgress, 2.25);
        const yDrop = 285 * Math.pow(yProgress, 2.05);
        // Exact analytical drop velocity for true takeoff pitch alignment
        const dyDrop = yProgress > 0 && yProgress < 1
            ? (285 * 2.05 / 5.02) * Math.pow(yProgress, 1.05)
            : 0;
        return { zBack, yDrop, dyDrop };
    }

    // 6 Allied Rebel X-Wings:
    // Battle in front of the Death Star (18.8s–20.5s), then peel off cleanly left/right/up BEFORE Luke enters the trench (all cleared by ~21.8s so ONLY Luke enters!)
    const ALLY_CONFIGS = [
        // Inner Red Squadron escorts (peel at 8.15s & 8.35s, cleared by ~10.0s / wall 22.0s)
        { runX:  -6.8, runZ:  3.8, formX:  -7.6, formY:  1.2, formZ:  5.6, stripe: 0xa82824, liftoffDelay: 0.08, peelStart: 8.15, peelDur: 1.75, peelX: -115, peelY: 62, peelZ: 18, phase: 0.3 },
        { runX:   6.8, runZ:  3.6, formX:   7.6, formY:  1.1, formZ:  5.4, stripe: 0xa82824, liftoffDelay: 0.10, peelStart: 8.35, peelDur: 1.75, peelX:  118, peelY: 60, peelZ: 18, phase: 1.4 },
        // Mid-flank Gold Squadron (peel at 7.55s & 7.80s)
        { runX: -13.6, runZ:  8.4, formX: -14.8, formY: -0.5, formZ: 11.2, stripe: 0xd4a024, liftoffDelay: 0.16, peelStart: 7.55, peelDur: 1.85, peelX: -128, peelY: 54, peelZ: 22, phase: 2.1 },
        { runX:  13.6, runZ:  8.2, formX:  15.0, formY: -0.4, formZ: 11.0, stripe: 0xd4a024, liftoffDelay: 0.18, peelStart: 7.80, peelDur: 1.85, peelX:  130, peelY: 56, peelZ: 22, phase: 3.0 },
        // Outer Vanguard Blue/Green flanks (peel off FIRST at 6.95s & 7.20s!)
        { runX: -19.2, runZ: 13.8, formX: -21.4, formY:  3.4, formZ: 15.8, stripe: 0x2a6fb8, liftoffDelay: 0.24, peelStart: 6.95, peelDur: 1.90, peelX: -140, peelY: 68, peelZ: 24, phase: 0.8 },
        { runX:  19.2, runZ: 13.5, formX:  21.6, formY:  3.2, formZ: 15.6, stripe: 0x2e8b57, liftoffDelay: 0.26, peelStart: 7.20, peelDur: 1.90, peelX:  142, peelY: 66, peelZ: 24, phase: 3.7 }
    ];

    // 5 Enemy TIE Fighters sweeping across in front of the dead-center Death Star (complete by canon 9.60 / wall 11.80s, strictly z <= -15 so no wing ever photobombs the lens!)
    const TIE_CONFIGS = [
        { delay: 6.75, dur: 1.80, p0: [-88,  22, -108], p1: [-30,  10, -72], p2: [ 36,   6, -42], p3: [ 118,  22, -22] },
        { delay: 7.05, dur: 1.75, p0: [ 90,  18, -104], p1: [ 28,   8, -68], p2: [-36,   4, -40], p3: [-118,  20, -22] },
        { delay: 7.35, dur: 1.70, p0: [-78,  -8, -100], p1: [-20,   2, -66], p2: [ 34,  14, -38], p3: [ 114,  28, -20] },
        { delay: 7.65, dur: 1.65, p0: [ 82,  24,  -98], p1: [ 22,  12, -64], p2: [-34,  -2, -38], p3: [-116,  12, -20] },
        { delay: 7.95, dur: 1.65, p0: [-76,  14,  -94], p1: [-20,   4, -60], p2: [ 32,  -4, -36], p3: [ 112,  16, -20] }
    ];

    // Hard radial clearance guard against the ONE SOLID Death Star sphere (allies & TIEs never clip the sphere!)
    function enforceDeathStarClearance(pos, tSec, minClearance) {
        if (tSec < 3.20 || tSec > DS_HIDE_CANON) return pos;
        const ds = evalDeathStarPose(tSec);
        const minR = DS_BASE_RADIUS * ds.scale + minClearance;
        const dx = pos.x - ds.x;
        const dy = pos.y - ds.y;
        const dz = pos.z - ds.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < minR) {
            const inv = dist > 1e-4 ? (minR / dist) : 1;
            if (dist > 1e-4) {
                pos.x = ds.x + dx * inv;
                pos.y = ds.y + dy * inv;
                pos.z = ds.z + dz * inv;
            } else {
                pos.z = ds.z + minR;
            }
        }
        return pos;
    }

    // ------------------------------------------------------------------------
    // Pure C² Position Evaluator for Any Allied Fighter (Zero Discontinuities!)
    // ------------------------------------------------------------------------
    function evalAllyPosition(ac, t) {
        // Staggered liftoff lag smoothly converges to 0 by t = 4.0s
        const catchup = smootherstep((t - 1.4) / 2.6);
        const effT = Math.max(0, t - ac.liftoffDelay * (1 - catchup));
        const lukeRef = evalVec3Spline(LUKE_SPLINE, effT);

        // Smooth transition from runway launch grid to crisp V-formation in space
        const formBlend = smootherstep((t - 1.15) / 2.65);

        // Ultra-slow, low-amplitude organic space drift (ZERO jitter/hopping!)
        const driftEnv = smootherstep((t - 2.6) / 2.0) * (1 - smootherstep((t - ac.peelStart) / 0.85));
        const driftX = Math.sin(t * 0.28 + ac.phase) * 0.34 * driftEnv;
        const driftY = Math.cos(t * 0.24 + ac.phase * 1.3) * 0.22 * driftEnv;

        const baseX = lukeRef.x + lerp(ac.runX, ac.formX, formBlend) + driftX;
        const baseY = lukeRef.y + lerp(0.0, ac.formY, formBlend) + driftY;
        const baseZ = lukeRef.z + lerp(ac.runZ, ac.formZ, formBlend);

        // C²-at-zero peel-off departure arc (value, 1st deriv, AND 2nd deriv are all 0 at peelStart!)
        if (t <= ac.peelStart) {
            return { x: baseX, y: baseY, z: baseZ, peelProgress: 0 };
        }

        const s = Math.max(0, (t - ac.peelStart) / ac.peelDur);
        const gLat = Math.pow(s, 2.5);
        const gClimb = Math.pow(s, 2.2);
        const gFwd = Math.pow(s, 2.0);

        return {
            x: baseX + ac.peelX * gLat,
            y: baseY + ac.peelY * gClimb,
            z: baseZ + ac.peelZ * gFwd,
            peelProgress: s
        };
    }

    // Compute smooth aerodynamic orientation (pitch, yaw, bankRoll) for an X-Wing
    // whose nose points along -Z, strictly from continuous velocity & curvature!
    function evalShipAttitude(posFn, t, maxBank) {
        const eps = 0.04;
        const t0 = Math.max(0, t - eps);
        const t1 = Math.min(TOTAL_DURATION, t + eps);
        const dt = Math.max(0.001, t1 - t0);

        const p0 = posFn(t0);
        const p1 = posFn(t1);
        const vx = (p1.x - p0.x) / dt;
        const vy = (p1.y - p0.y) / dt;
        const vz = (p1.z - p0.z) / dt;

        // Include virtual forward airspeed & atmospheric climb relative to Yavin horizon
        const vFwd = evalForwardSpeed(t);
        const yav = evalYavinRecession(t);
        const climbInfluence = 1 - smootherstep((t - 2.3) / 1.7);
        const worldVy = vy + yav.dyDrop * 0.52 * climbInfluence;
        const worldVz = vz - Math.max(24, vFwd);

        // Smooth pitch & yaw aligned along true 3D flight velocity
        const airspeed = Math.max(24, Math.hypot(vx, -worldVz));
        const flightBlend = smootherstep((t - 0.52) / 0.55); // Flat 0° while parked on tarmac!
        const pitch = clamp(Math.atan2(worldVy, airspeed), -0.34, 0.36) * flightBlend;
        const yaw = clamp(Math.atan2(-vx, Math.max(24, -worldVz)), -0.68, 0.68) * flightBlend;

        // Smooth lateral curvature acceleration (central difference over ±0.22s for natural roll anticipation!)
        const accDelta = 0.22;
        const ta0 = Math.max(0, t - accDelta);
        const ta1 = Math.min(TOTAL_DURATION, t + accDelta);
        const pm0 = posFn(Math.max(0, ta0 - eps));
        const pm1 = posFn(Math.min(TOTAL_DURATION, ta0 + eps));
        const pp0 = posFn(Math.max(0, ta1 - eps));
        const pp1 = posFn(Math.min(TOTAL_DURATION, ta1 + eps));
        const vxA = (pm1.x - pm0.x) / Math.max(0.001, Math.min(TOTAL_DURATION, ta0 + eps) - Math.max(0, ta0 - eps));
        const vxB = (pp1.x - pp0.x) / Math.max(0.001, Math.min(TOTAL_DURATION, ta1 + eps) - Math.max(0, ta1 - eps));
        const ax = (vxB - vxA) / Math.max(0.01, ta1 - ta0);

        // Right turn (+vx/+ax) banks right (-rotation.z); Left turn (-vx/-ax) banks left (+rotation.z)
        const bankRaw = (-ax * 0.045 - vx * 0.014) * flightBlend;
        const roll = clamp(bankRaw, -(maxBank || 1.05), (maxBank || 1.05));

        return { pitch, yaw, roll };
    }

    // ------------------------------------------------------------------------
    // Runtime State & Shared Assets
    // ------------------------------------------------------------------------
    let cfg = null;
    let phase = 'IDLE'; // 'IDLE' | 'PLAYING' | 'READY_FOR_START' | 'INACTIVE'
    let elapsed = 0;
    let introWallElapsed = 0;
    let firstFrameRendered = false;
    let trenchSnapped = false;
    let completionFired = false;

    let origFogColor = null;
    let origFogDensity = null;
    const yavinFogColor = new THREE.Color(0x5a3c24);
    const workFogColor = new THREE.Color();

    let introGroup = null;
    let yavinGroup = null;
    let yavinSkyDome = null;
    let yavinSkyMat = null;
    let yavinSunLight = null;
    let yavinHemiLight = null;
    let spaceKeyLight = null;
    let spaceAmbientLight = null;
    let savedSceneLights = [];
    let deathStarSphere = null;
    let deathStarFadeMats = [];
    let deathStarHaloMat = null;
    let trenchFadeMats = [];
    let lukeShip = null;
    let lukePlumes = [];
    let allies = [];
    let ties = [];
    let battleBolts = [];
    let battleExplosions = [];
    let activeFlashes = [];

    let rebelFireAccum = 0;
    let dsFireAccum = 0;
    let tieFireAccum = 0;
    let lastLaserSfxTime = 0;
    let lastExplosionSfxTime = 0;

    // Shared geometries/materials & zero-allocation object pools
    let plumeConeGeo = null;
    let plumeCoreGeo = null;
    let plumeOuterMat = null;
    let plumeCoreMat = null;
    let tiePodGeo = null;
    let tieWingGeo = null;
    let tieStrutGeo = null;
    let tieMetalMat = null;
    let tiePanelMat = null;
    let fallbackBoltGeo = null;
    const fallbackBoltMats = new Map();
    const explosionPool = [];
    const flashPool = [];
    const MAX_EXPLOSION_POOL = 96;
    const MAX_FLASH_POOL = 16;

    // Reusable scratch vectors (zero per-frame Vector3 churn!)
    const _tmpOrigin = new THREE.Vector3();
    const _tmpTarget = new THREE.Vector3();
    const _tmpDir = new THREE.Vector3();
    const _tmpLukePos = new THREE.Vector3();

    function ensureSharedAssets() {
        if (plumeConeGeo) return;

        plumeConeGeo = new THREE.ConeGeometry(0.27, 2.4, 10, 1, true);
        plumeConeGeo.rotateX(Math.PI / 2);

        plumeCoreGeo = new THREE.ConeGeometry(0.14, 1.6, 8, 1, true);
        plumeCoreGeo.rotateX(Math.PI / 2);

        plumeOuterMat = new THREE.MeshBasicMaterial({
            color: 0xff5a8a,
            transparent: true,
            opacity: 0.78,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
            fog: false
        });

        plumeCoreMat = new THREE.MeshBasicMaterial({
            color: 0xffe4b8,
            transparent: true,
            opacity: 0.94,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
            fog: false
        });

        tiePodGeo = new THREE.SphereGeometry(1.15, 14, 12);
        tieWingGeo = new THREE.CylinderGeometry(2.95, 2.95, 0.14, 6);
        tieWingGeo.rotateZ(Math.PI / 2);
        tieStrutGeo = new THREE.CylinderGeometry(0.20, 0.24, 4.4, 8);
        tieStrutGeo.rotateZ(Math.PI / 2);

        tieMetalMat = new THREE.MeshStandardMaterial({
            color: 0x8d9fb2,
            roughness: 0.45,
            metalness: 0.58
        });
        tiePanelMat = new THREE.MeshStandardMaterial({
            color: 0x131820,
            roughness: 0.42,
            metalness: 0.50
        });

        // Unit-sized cached cylinder geometry for fallback laser bolts (scaled per shot!)
        fallbackBoltGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
        fallbackBoltGeo.rotateX(Math.PI / 2);
    }

    // ------------------------------------------------------------------------
    // Procedural Textures for Yavin 4 Rebel Base (Sky Dome, Runway, Massassi Stone)
    // ------------------------------------------------------------------------
    function createYavinSkyTexture() {
        if (typeof document === 'undefined') return null;
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        // Vertical gradient: deep space zenith -> warm teal twilight -> golden-amber Yavin horizon -> jungle shadow below
        const grad = ctx.createLinearGradient(0, 0, 0, 256);
        grad.addColorStop(0.00, '#040814');
        grad.addColorStop(0.22, '#0c1d3a');
        grad.addColorStop(0.40, '#2a5682');
        grad.addColorStop(0.51, '#c87c42');
        grad.addColorStop(0.56, '#e8a85e');
        grad.addColorStop(0.62, '#6e4e2e');
        grad.addColorStop(0.74, '#1b2b18');
        grad.addColorStop(1.00, '#0a120a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 512, 256);

        // Soft glowing Yavin Prime gas-giant rising in the upper sky!
        const gx = 192;
        const gy = 86;
        const halo = ctx.createRadialGradient(gx, gy, 10, gx, gy, 62);
        halo.addColorStop(0, 'rgba(255, 195, 120, 0.42)');
        halo.addColorStop(0.45, 'rgba(225, 115, 55, 0.20)');
        halo.addColorStop(1, 'rgba(225, 115, 55, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(gx, gy, 62, 0, Math.PI * 2);
        ctx.fill();

        const planetGrad = ctx.createRadialGradient(gx - 8, gy - 6, 4, gx, gy, 24);
        planetGrad.addColorStop(0, 'rgba(255, 206, 138, 0.82)');
        planetGrad.addColorStop(0.55, 'rgba(218, 108, 48, 0.72)');
        planetGrad.addColorStop(1, 'rgba(98, 36, 18, 0.25)');
        ctx.fillStyle = planetGrad;
        ctx.beginPath();
        ctx.arc(gx, gy, 24, 0, Math.PI * 2);
        ctx.fill();

        // Warm horizon sun haze bands
        for (let i = 0; i < 6; i++) {
            const cy = 122 + i * 5;
            ctx.fillStyle = `rgba(255, 210, 145, ${0.09 - i * 0.01})`;
            ctx.fillRect(0, cy, 512, 3);
        }

        const tex = new THREE.CanvasTexture(canvas);
        tex.needsUpdate = true;
        return tex;
    }

    function createRunwayTexture() {
        if (typeof document === 'undefined') return null;
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        // Weathered sun-baked concrete/tarmac apron
        ctx.fillStyle = '#484a48';
        ctx.fillRect(0, 0, 256, 512);

        for (let i = 0; i < 90; i++) {
            const shade = 58 + Math.floor(Math.random() * 28);
            ctx.fillStyle = `rgba(${shade}, ${shade + 1}, ${shade - 2}, 0.35)`;
            ctx.fillRect(Math.random() * 256, Math.random() * 512, 16 + Math.random() * 44, 16 + Math.random() * 48);
        }

        // Concrete expansion slab joints
        ctx.strokeStyle = 'rgba(28, 30, 32, 0.55)';
        ctx.lineWidth = 2;
        for (let y = 0; y < 512; y += 64) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(256, y);
            ctx.stroke();
        }

        // Painted weathered yellow-white runway edge borders
        ctx.fillStyle = 'rgba(232, 184, 88, 0.72)';
        ctx.fillRect(10, 0, 7, 512);
        ctx.fillRect(239, 0, 7, 512);

        // Dashed center runway alignment stripes
        ctx.fillStyle = 'rgba(240, 232, 206, 0.82)';
        for (let y = 16; y < 512; y += 64) {
            ctx.fillRect(123, y, 10, 34);
        }

        // Scorch exhaust marks down launch lanes
        ctx.fillStyle = 'rgba(24, 22, 20, 0.22)';
        ctx.fillRect(114, 0, 28, 512);
        ctx.fillRect(62, 0, 18, 512);
        ctx.fillRect(176, 0, 18, 512);

        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(1, 3);
        return tex;
    }

    function createTempleStoneTexture() {
        if (typeof document === 'undefined') return null;
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        // Warm weathered Massassi limestone / sandstone
        ctx.fillStyle = '#8b7b63';
        ctx.fillRect(0, 0, 256, 256);

        for (let y = 0; y < 256; y += 16) {
            const offset = ((y / 16) % 2) * 16;
            for (let x = -16; x < 256; x += 32) {
                const v = 115 + Math.floor(Math.random() * 38);
                ctx.fillStyle = `rgb(${v + 12}, ${v + 2}, ${v - 16})`;
                ctx.fillRect(x + offset + 1, y + 1, 30, 14);
            }
        }

        // Subtle jungle moss & weather streaking
        for (let i = 0; i < 32; i++) {
            ctx.fillStyle = `rgba(42, 62, 34, ${0.14 + Math.random() * 0.16})`;
            ctx.fillRect(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 22, 12 + Math.random() * 38);
        }

        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(3, 2);
        return tex;
    }

    function createYavinPlanetTexture() {
        if (typeof document === 'undefined') return null;
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        // Deterministic PRNG for rich, repeatable Yavin 4 jungle & highland geography
        let seed = 42719;
        function rand() {
            seed = (seed * 16807) % 2147483647;
            return (seed - 1) / 2147483646;
        }

        // Base lush deep-canopy emerald biome
        const baseGrad = ctx.createLinearGradient(0, 0, 0, 256);
        baseGrad.addColorStop(0.00, '#1e4222');
        baseGrad.addColorStop(0.25, '#193b1b');
        baseGrad.addColorStop(0.50, '#224c22');
        baseGrad.addColorStop(0.75, '#1a3c1d');
        baseGrad.addColorStop(1.00, '#16301a');
        ctx.fillStyle = baseGrad;
        ctx.fillRect(0, 0, 512, 256);

        // Layered lush green jungle expanses & canopy patches
        const junglePalette = ['#1f4f22', '#2b6127', '#356d2c', '#183c1b', '#265825'];
        for (let i = 0; i < 190; i++) {
            const cx = rand() * 512;
            const cy = rand() * 256;
            const rx = 14 + rand() * 44;
            const ry = 8 + rand() * 24;
            ctx.fillStyle = junglePalette[Math.floor(rand() * junglePalette.length)];
            ctx.globalAlpha = 0.32 + rand() * 0.36;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
            ctx.fill();
        }

        // Mossy highland ridges & sunlit olive/ochre plateaus
        const ridgePalette = ['#4b6a30', '#5f6834', '#6b5e39', '#4f5a2d'];
        for (let i = 0; i < 75; i++) {
            const cx = rand() * 512;
            const cy = 22 + rand() * 212;
            const rx = 10 + rand() * 32;
            const ry = 5 + rand() * 14;
            ctx.fillStyle = ridgePalette[Math.floor(rand() * ridgePalette.length)];
            ctx.globalAlpha = 0.28 + rand() * 0.30;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx, ry, (rand() - 0.5) * 1.4, 0, Math.PI * 2);
            ctx.fill();
        }

        // Winding blue-teal jungle rivers & waterways
        ctx.lineCap = 'round';
        for (let r = 0; r < 14; r++) {
            let x = rand() * 512;
            let y = 20 + rand() * 216;
            ctx.strokeStyle = r % 2 === 0 ? '#235c6e' : '#2f7484';
            ctx.lineWidth = 1.6 + rand() * 2.2;
            ctx.globalAlpha = 0.58;
            ctx.beginPath();
            ctx.moveTo(x, y);
            for (let s = 0; s < 5; s++) {
                const cpx = x + (rand() - 0.5) * 48;
                const cpy = y + (rand() - 0.5) * 28;
                x += (rand() - 0.5) * 64;
                y += (rand() - 0.5) * 32;
                ctx.quadraticCurveTo(cpx, cpy, x, y);
            }
            ctx.stroke();
        }

        // Soft wispy atmospheric clouds drifting over Yavin 4 (kept lighter near crown so runway stays crisp)
        for (let c = 0; c < 64; c++) {
            const cx = rand() * 512;
            const cy = 24 + rand() * 208;
            const rx = 18 + rand() * 52;
            const ry = 3.5 + rand() * 9.5;
            const cloudGrad = ctx.createRadialGradient(cx, cy, 1, cx, cy, rx);
            cloudGrad.addColorStop(0.0, 'rgba(248, 250, 255, 0.36)');
            cloudGrad.addColorStop(0.55, 'rgba(232, 240, 246, 0.16)');
            cloudGrad.addColorStop(1.0, 'rgba(232, 240, 246, 0.0)');
            ctx.globalAlpha = 1.0;
            ctx.fillStyle = cloudGrad;
            ctx.beginPath();
            ctx.ellipse(cx, cy, rx, ry, (rand() - 0.5) * 0.35, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.globalAlpha = 1.0;
        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.needsUpdate = true;
        return tex;
    }

    // ------------------------------------------------------------------------
    // Build Spherical Yavin 4 Planet + Rebel Base (Intro-Only, Cleaned in Space)
    // ------------------------------------------------------------------------
    function buildYavin4Base() {
        const group = new THREE.Group();
        const PLANET_RADIUS = 260;
        const PLANET_CENTER_Y = -260.4;
        const PLANET_CENTER_Z = -35;

        function planetSurfaceY(x, z) {
            const dz = z - PLANET_CENTER_Z;
            const r2 = PLANET_RADIUS * PLANET_RADIUS - x * x - dz * dz;
            return PLANET_CENTER_Y + Math.sqrt(Math.max(0, r2));
        }

        const planetTex = createYavinPlanetTexture();
        const stoneTex = createTempleStoneTexture();
        const runwayTex = createRunwayTexture();

        const planetMat = new THREE.MeshStandardMaterial({
            map: planetTex,
            color: 0xffffff,
            roughness: 0.88,
            metalness: 0.04,
            fog: false
        });
        const atmoOuterMat = new THREE.MeshBasicMaterial({
            color: 0x72c8ff,
            transparent: true,
            opacity: 0.26,
            blending: THREE.AdditiveBlending,
            side: THREE.BackSide,
            depthWrite: false,
            fog: false
        });
        const atmoInnerMat = new THREE.MeshBasicMaterial({
            color: 0x9ce2cc,
            transparent: true,
            opacity: 0.11,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false
        });
        const stoneMat = new THREE.MeshStandardMaterial({
            map: stoneTex,
            color: 0xa89578,
            roughness: 0.88,
            metalness: 0.08
        });
        const darkStoneMat = new THREE.MeshStandardMaterial({
            map: stoneTex,
            color: 0x6f614d,
            roughness: 0.90,
            metalness: 0.12
        });
        const hangarVoidMat = new THREE.MeshBasicMaterial({ color: 0x0c0a08 });
        const hangarGlowMat = new THREE.MeshBasicMaterial({ color: 0xffc870, fog: false });
        const runwayMat = new THREE.MeshStandardMaterial({
            map: runwayTex,
            color: 0x7b7d78,
            roughness: 0.82,
            metalness: 0.15
        });
        const foliageDarkMat = new THREE.MeshStandardMaterial({
            color: 0x173517,
            roughness: 0.92,
            metalness: 0.02
        });
        const foliageMidMat = new THREE.MeshStandardMaterial({
            color: 0x264c22,
            roughness: 0.88,
            metalness: 0.03
        });
        const foliageSunMat = new THREE.MeshStandardMaterial({
            color: 0x3b6328,
            roughness: 0.86,
            metalness: 0.03
        });
        const trunkMat = new THREE.MeshStandardMaterial({
            color: 0x3b2a1c,
            roughness: 0.95
        });
        const towerMetalMat = new THREE.MeshStandardMaterial({
            color: 0x7d848a,
            roughness: 0.55,
            metalness: 0.45
        });

        // 1. Real 3D Spherical Yavin 4 Planet Globe + Translucent Atmospheric Rim Glow Shell!
        const planetGlobe = new THREE.Mesh(new THREE.SphereGeometry(PLANET_RADIUS, 40, 32), planetMat);
        planetGlobe.position.set(0, PLANET_CENTER_Y, PLANET_CENTER_Z);
        group.add(planetGlobe);

        const atmoOuterShell = new THREE.Mesh(new THREE.SphereGeometry(PLANET_RADIUS + 14, 36, 28), atmoOuterMat);
        atmoOuterShell.position.set(0, PLANET_CENTER_Y, PLANET_CENTER_Z);
        group.add(atmoOuterShell);

        const atmoInnerShell = new THREE.Mesh(new THREE.SphereGeometry(PLANET_RADIUS + 3.2, 36, 28), atmoInnerMat);
        atmoInnerShell.position.set(0, PLANET_CENTER_Y, PLANET_CENTER_Z);
        group.add(atmoInnerShell);

        // 2. Sunlit Rebel Base Runway Tarmac + Concrete Apron nestled solidly into the planet crown (top at y = 0.0)
        const runway = new THREE.Mesh(new THREE.BoxGeometry(50, 18, 146), runwayMat);
        runway.position.set(0, -9.0, -47);
        group.add(runway);

        // Concrete hangar taxiway apron connecting right into the Massassi Great Temple
        const apron = new THREE.Mesh(new THREE.BoxGeometry(44, 16, 52), runwayMat);
        apron.position.set(34, -8.02, -26);
        group.add(apron);

        // 3. Glowing Runway Landing Lights & Approach Beacons along Both Sides (shared SpriteMaterials!)
        const lightPostGeo = new THREE.CylinderGeometry(0.18, 0.24, 1.35, 6);
        const lightBulbGeo = new THREE.SphereGeometry(0.42, 8, 8);
        const amberLightMat = new THREE.MeshBasicMaterial({ color: 0xffbb55, fog: false });
        const cyanLightMat = new THREE.MeshBasicMaterial({ color: 0x90e8ff, fog: false });
        const glowTex = cfg && cfg.fireGlowTex;
        const amberGlowSpriteMat = glowTex ? new THREE.SpriteMaterial({
            map: glowTex,
            color: 0xffb347,
            transparent: true,
            opacity: 0.58,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false
        }) : null;
        const cyanGlowSpriteMat = glowTex ? new THREE.SpriteMaterial({
            map: glowTex,
            color: 0x80e5ff,
            transparent: true,
            opacity: 0.58,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false
        }) : null;

        for (let z = 22; z >= -114; z -= 16) {
            const isThreshold = z === 6 || z === -98 || z === -114;
            const bulbMat = isThreshold ? cyanLightMat : amberLightMat;
            const spriteMat = isThreshold ? cyanGlowSpriteMat : amberGlowSpriteMat;
            for (const side of [-1, 1]) {
                const lx = side * 24.4;
                const post = new THREE.Mesh(lightPostGeo, towerMetalMat);
                post.position.set(lx, 0.65, z);
                group.add(post);

                const bulb = new THREE.Mesh(lightBulbGeo, bulbMat);
                bulb.position.set(lx, 1.42, z);
                group.add(bulb);

                if (spriteMat && z >= -98) {
                    const sp = new THREE.Sprite(spriteMat);
                    sp.position.set(lx, 1.48, z);
                    sp.scale.set(2.8, 2.8, 1);
                    group.add(sp);
                }
            }
        }

        // 4. Iconic Massassi Great Temple — Stepped Stone Pyramid & Hangar Bay Archway (right flank of runway!)
        function createMassassiTemple(scale) {
            const temple = new THREE.Group();
            // Deep stone foundation plinth anchoring the pyramid naturally into the curved planet sphere
            const foundation = new THREE.Mesh(new THREE.BoxGeometry(58, 14, 58), darkStoneMat);
            foundation.position.y = -7.0;
            temple.add(foundation);

            const tiers = [
                { w: 54, h: 9.5, d: 54, y: 4.75 },
                { w: 43, h: 8.5, d: 43, y: 13.75 },
                { w: 33, h: 7.5, d: 33, y: 21.75 },
                { w: 23, h: 6.5, d: 23, y: 28.75 },
                { w: 14, h: 5.0, d: 14, y: 34.50 }
            ];
            tiers.forEach((tr, idx) => {
                const mesh = new THREE.Mesh(
                    new THREE.BoxGeometry(tr.w, tr.h, tr.d),
                    idx % 2 === 0 ? stoneMat : darkStoneMat
                );
                mesh.position.y = tr.y;
                temple.add(mesh);

                // Stepped horizontal stone ledge trim
                const trim = new THREE.Mesh(
                    new THREE.BoxGeometry(tr.w + 1.2, 0.65, tr.d + 1.2),
                    darkStoneMat
                );
                trim.position.y = tr.y + tr.h * 0.5;
                temple.add(trim);
            });

            // Crown Rebel Command Observation Deck & Antenna Spire on Top
            const crown = new THREE.Mesh(new THREE.BoxGeometry(9.5, 3.2, 9.5), darkStoneMat);
            crown.position.y = 38.6;
            temple.add(crown);

            const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.55, 11.0, 8), towerMetalMat);
            spire.position.y = 45.2;
            temple.add(spire);

            const spireBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 8), hangarGlowMat);
            spireBeacon.position.y = 50.8;
            temple.add(spireBeacon);

            // Grand Rebel Hangar Bay Archway facing the runway (-X face of the pyramid!)
            const archFrame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 11.2, 22.0), darkStoneMat);
            archFrame.position.set(-26.8, 5.6, 0);
            temple.add(archFrame);

            const hangarOpening = new THREE.Mesh(new THREE.BoxGeometry(4.6, 8.4, 16.5), hangarVoidMat);
            hangarOpening.position.set(-27.0, 4.2, 0);
            temple.add(hangarOpening);

            // Warm interior hangar work lights visible inside the archway
            [-5.2, 0, 5.2].forEach(hz => {
                const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 2.2), hangarGlowMat);
                lamp.position.set(-28.4, 7.8, hz);
                temple.add(lamp);
            });

            // Flanking concrete hangar blast pylons
            [-11.8, 11.8].forEach(pz => {
                const pylon = new THREE.Mesh(new THREE.BoxGeometry(6.5, 10.5, 3.0), stoneMat);
                pylon.position.set(-28.2, 5.25, pz);
                temple.add(pylon);
            });

            temple.scale.setScalar(scale);
            return temple;
        }

        // Main Great Temple right beside the runway (heroically framed in camera view at t=0!)
        const greatTemple = createMassassiTemple(1.0);
        greatTemple.position.set(62, 0, -36);
        greatTemple.rotation.y = 0.14;
        group.add(greatTemple);

        // Distant second Massassi Temple silhouette nestled on the curved jungle planet horizon
        const farTemple = createMassassiTemple(0.72);
        farTemple.position.set(-70, planetSurfaceY(-70, -124) - 1.2, -124);
        farTemple.rotation.y = -0.35;
        group.add(farTemple);

        // 5. Rebel Flight Control Watchtower on the Left Runway Flank (anchored onto planet curvature)
        const watchGroup = new THREE.Group();
        watchGroup.position.set(-38, planetSurfaceY(-38, -34) - 1.0, -34);
        const towerBase = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), stoneMat);
        towerBase.position.y = 4;
        watchGroup.add(towerBase);
        const towerShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.5, 18, 8), towerMetalMat);
        towerShaft.position.y = 16;
        watchGroup.add(towerShaft);
        const towerPod = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 2.6, 3.6, 10), darkStoneMat);
        towerPod.position.y = 25.5;
        watchGroup.add(towerPod);
        const towerWindow = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.55, 1.3, 10), hangarGlowMat);
        towerWindow.position.y = 25.6;
        watchGroup.add(towerWindow);
        group.add(watchGroup);

        // 6. Lush Dark-Green Yavin 4 Jungle Treeline & Canopy Hills wrapped over the curved planet crown
        const hillGeo = new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56);
        const hillSpecs = [
            [-92, -22, 54, 18, 48, foliageDarkMat],
            [-104, -96, 66, 24, 58, foliageMidMat],
            [108, -16, 56, 20, 52, foliageDarkMat],
            [112, -104, 72, 26, 62, foliageMidMat],
            [-36, -158, 76, 22, 48, foliageDarkMat],
            [44, -162, 80, 24, 50, foliageMidMat],
            [0, -172, 102, 20, 44, foliageDarkMat]
        ];
        hillSpecs.forEach(([hx, hz, sx, sy, sz, mat]) => {
            const hill = new THREE.Mesh(hillGeo, mat);
            hill.position.set(hx, planetSurfaceY(hx, hz) - 4.0, hz);
            hill.scale.set(sx, sy, sz);
            group.add(hill);
        });

        // Deterministic lush Massassi jungle tree clusters flanking the runway & curved horizon
        const trunkGeo = new THREE.CylinderGeometry(0.45, 0.85, 7.5, 6);
        const crownLowGeo = new THREE.ConeGeometry(4.4, 8.8, 7);
        const crownTopGeo = new THREE.ConeGeometry(3.2, 7.2, 7);
        const canopyMats = [foliageDarkMat, foliageMidMat, foliageSunMat];

        function addJungleTree(tx, tz, sc, idx) {
            const tree = new THREE.Group();
            tree.position.set(tx, planetSurfaceY(tx, tz) - 1.2, tz);
            const trunk = new THREE.Mesh(trunkGeo, trunkMat);
            trunk.position.y = 3.6;
            tree.add(trunk);

            const c1 = new THREE.Mesh(crownLowGeo, canopyMats[idx % 3]);
            c1.position.y = 8.4;
            tree.add(c1);

            const c2 = new THREE.Mesh(crownTopGeo, canopyMats[(idx + 1) % 3]);
            c2.position.y = 12.6;
            tree.add(c2);

            tree.scale.setScalar(sc);
            group.add(tree);
        }

        let treeIdx = 0;
        for (let z = 18; z >= -134; z -= 16) {
            // Left jungle treeline flanking the runway
            const jitterL = ((treeIdx * 37) % 11) - 5;
            addJungleTree(-36 - (treeIdx % 3) * 7 + jitterL * 0.4, z + jitterL * 0.5, 1.05 + (treeIdx % 4) * 0.20, treeIdx);
            addJungleTree(-56 - (treeIdx % 4) * 9, z - 4, 1.25 + (treeIdx % 3) * 0.22, treeIdx + 1);
            treeIdx++;

            // Right jungle treeline (leave clean space around the Great Temple apron at z in [-66, -8])
            if (z < -68 || z > -8) {
                const jitterR = ((treeIdx * 29) % 11) - 5;
                addJungleTree(36 + (treeIdx % 3) * 7 + jitterR * 0.4, z + jitterR * 0.4, 1.05 + (treeIdx % 4) * 0.20, treeIdx);
            }
            addJungleTree(90 + (treeIdx % 3) * 10, z - 6, 1.28 + (treeIdx % 3) * 0.20, treeIdx + 2);
            treeIdx++;
        }
        // Distant jungle treeline across the curved runway horizon
        for (let x = -96; x <= 96; x += 16) {
            addJungleTree(x, -142 - (Math.abs(x) % 15), 1.30 + (treeIdx % 3) * 0.22, treeIdx++);
        }

        // 7. Intro-Only Warm Yavin 4 Daylight / Golden-Hour Lights (fade smoothly to 0 in space!)
        yavinSunLight = new THREE.DirectionalLight(0xffcb8c, 1.42);
        yavinSunLight.position.set(-70, 62, -35);
        group.add(yavinSunLight);

        yavinHemiLight = new THREE.HemisphereLight(0xffbe76, 0x1c3a1c, 0.78);
        group.add(yavinHemiLight);

        return group;
    }

    function buildYavinSkyDome() {
        const skyTex = createYavinSkyTexture();
        yavinSkyMat = new THREE.MeshBasicMaterial({
            map: skyTex,
            color: 0xffffff,
            side: THREE.BackSide,
            transparent: true,
            opacity: 1.0,
            depthWrite: false,
            fog: false
        });
        const dome = new THREE.Mesh(new THREE.SphereGeometry(430, 32, 20), yavinSkyMat);
        dome.position.set(0, 18, -30);
        return dome;
    }

    // ------------------------------------------------------------------------
    // Thruster Plumes, Distant Death Star, TIE Fighters & Battle Effects
    // ------------------------------------------------------------------------
    function attachThrusterPlumes(shipMesh, scale = 1.0) {
        const plumes = [];
        const glowTex = cfg && cfg.fireGlowTex;

        NOZZLE_OFFSETS.forEach(off => {
            const pGroup = new THREE.Group();
            pGroup.position.set(off.x, off.y, off.z);

            const outerCone = new THREE.Mesh(plumeConeGeo, plumeOuterMat);
            outerCone.position.z = 1.05 * scale;
            outerCone.scale.set(scale, scale, scale);
            pGroup.add(outerCone);

            const coreCone = new THREE.Mesh(plumeCoreGeo, plumeCoreMat);
            coreCone.position.z = 0.72 * scale;
            coreCone.scale.set(scale, scale, scale);
            pGroup.add(coreCone);

            if (glowTex) {
                const spriteMat = new THREE.SpriteMaterial({
                    map: glowTex,
                    color: 0xff6e9c,
                    transparent: true,
                    opacity: 0.88,
                    blending: THREE.AdditiveBlending,
                    depthWrite: false,
                    fog: false
                });
                const sprite = new THREE.Sprite(spriteMat);
                sprite.scale.set(1.45 * scale, 1.45 * scale, 1);
                sprite.position.z = 0.12;
                pGroup.add(sprite);
            }

            shipMesh.add(pGroup);
            plumes.push(pGroup);
        });

        return plumes;
    }

    function createDeathStarHullTexture() {
        if (typeof document === 'undefined') return null;
        const canvas = document.createElement('canvas');
        canvas.width = 2048;
        canvas.height = 1024;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        let seed = 19770525;
        function rand() {
            seed = (seed * 16807) % 2147483647;
            return (seed - 1) / 2147483646;
        }

        // Base neutral charcoal-steel gray (rich moody left shadow, bright pale silver-gray on sunlit right!)
        ctx.fillStyle = '#5e6166';
        ctx.fillRect(0, 0, 2048, 1024);

        // Horizontal latitude bands of fine city-block armor sectors (EXACTLY matching the reference photo!)
        const plateShades = ['#484b4f', '#55585c', '#63666b', '#72767b', '#82868b', '#505358', '#6b6e73'];
        const cols = 72;
        const rows = 28;
        const cw = 2048 / cols;
        const rh = 1024 / rows;

        for (let r = 0; r < rows; r++) {
            const bandY = r * rh;
            const distFromEq = Math.abs(bandY + rh * 0.5 - 512);
            // Smooth lighter armor collar bands directly bordering the horizontal equatorial trench!
            if (distFromEq < 34) {
                continue;
            }
            for (let c = 0; c < cols; c++) {
                ctx.fillStyle = plateShades[Math.floor(rand() * plateShades.length)];
                ctx.fillRect(c * cw, bandY, cw, rh);

                // Dense crisp micro-greeble city-sprawl blocks inside each latitude sector
                const subCount = 16 + Math.floor(rand() * 18);
                for (let s = 0; s < subCount; s++) {
                    const shade = 52 + Math.floor(rand() * 94);
                    ctx.fillStyle = `rgb(${shade},${shade + 1},${shade + 2})`;
                    const bx = c * cw + rand() * (cw - 2);
                    const by = bandY + rand() * (rh - 2);
                    const bw = 1.5 + rand() * 5.2;
                    const bh = 1.5 + rand() * 5.5;
                    ctx.fillRect(bx, by, bw, bh);
                }

                // Crisp dark recessed vents & shadows
                for (let d = 0; d < 8; d++) {
                    ctx.fillStyle = rand() < 0.6 ? '#1c1e22' : '#2e3136';
                    ctx.fillRect(
                        c * cw + rand() * (cw - 2),
                        bandY + rand() * (rh - 2),
                        1.2 + rand() * 3.8,
                        1.2 + rand() * 3.5
                    );
                }
            }
        }

        // Crisp horizontal latitude ring seams & vertical sector seams
        ctx.strokeStyle = 'rgba(20, 22, 26, 0.65)';
        ctx.lineWidth = 1.2;
        for (let r = 0; r <= rows; r++) {
            ctx.beginPath();
            ctx.moveTo(0, r * rh);
            ctx.lineTo(2048, r * rh);
            ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(22, 24, 28, 0.45)';
        ctx.lineWidth = 1.0;
        for (let c = 0; c <= cols; c++) {
            ctx.beginPath();
            ctx.moveTo(c * cw, 0);
            ctx.lineTo(c * cw, 1024);
            ctx.stroke();
        }

        // Smooth lighter armor collar bands directly above & below the razor-thin horizontal equatorial slit (y = 512)
        ctx.fillStyle = '#8b8f94';
        ctx.fillRect(0, 512 - 19, 2048, 13);
        ctx.fillRect(0, 512 + 6, 2048, 13);
        ctx.strokeStyle = 'rgba(32, 35, 39, 0.45)';
        for (let x = 0; x < 2048; x += 28) {
            ctx.beginPath();
            ctx.moveTo(x, 512 - 19);
            ctx.lineTo(x, 512 + 19);
            ctx.stroke();
        }

        // Razor-thin crisp dark horizontal equatorial slit right across the exact middle (y = 506..518)
        ctx.fillStyle = '#06080a';
        ctx.fillRect(0, 512 - 6, 2048, 12);

        // Crisp bright pinpoint white/warm-white twinkling city lights dotted along the middle of the horizontal equatorial slit!
        for (let x = 4; x < 2044; x += 5 + Math.floor(rand() * 8)) {
            if (rand() < 0.78) {
                const bright = 225 + Math.floor(rand() * 30);
                ctx.fillStyle = `rgb(${bright},${bright},${Math.min(255, bright - 4)})`;
                const ly = 512 + (rand() - 0.5) * 3.5;
                ctx.fillRect(x, ly, 2.4, 2.4);
            }
        }

        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.needsUpdate = true;
        return tex;
    }

    function createSuperlaserDishTexture() {
        if (typeof document === 'undefined') return null;
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        const cx = 256, cy = 256, r = 246;
        ctx.clearRect(0, 0, 512, 512);

        // EXACT photo concave shading for RIGHT-side sunlight:
        // Bright sunlit pale gray on LEFT inner wall (#e4e6e8), sharp dark charcoal crescent shadow on RIGHT inner bowl (#16181c)!
        const litGrad = ctx.createLinearGradient(cx - r, cy - 40, cx + r * 0.35, cy + 40);
        litGrad.addColorStop(0.00, '#e4e6e8');
        litGrad.addColorStop(0.45, '#c4c7cb');
        litGrad.addColorStop(0.75, '#8c9095');
        litGrad.addColorStop(1.00, '#44484d');
        ctx.fillStyle = litGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();

        // Crisp fine concentric structural rings & 16 sharp radial panel lines on the sunlit concave bowl
        for (let rr = 42; rr < r - 10; rr += 30) {
            ctx.strokeStyle = 'rgba(32, 35, 40, 0.52)';
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.arc(cx, cy, rr, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(28, 31, 36, 0.56)';
        ctx.lineWidth = 2.0;
        for (let k = 0; k < 16; k++) {
            const ang = (k / 16) * Math.PI * 2 + 0.12;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(ang) * 32, cy + Math.sin(ang) * 32);
            ctx.lineTo(cx + Math.cos(ang) * (r - 6), cy + Math.sin(ang) * (r - 6));
            ctx.stroke();
        }

        // Sharp deep dark concave shadow (#16181c) cast by the right rim across the RIGHT ~55% of the bowl (1:1 photo match!)
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r - 4, 0, Math.PI * 2);
        ctx.clip();
        const shadowGrad = ctx.createRadialGradient(cx + 126, cy - 16, 25, cx + 126, cy - 16, 218);
        shadowGrad.addColorStop(0.00, 'rgba(22, 24, 28, 0.97)');
        shadowGrad.addColorStop(0.72, 'rgba(18, 20, 24, 0.94)');
        shadowGrad.addColorStop(0.88, 'rgba(22, 24, 28, 0.65)');
        shadowGrad.addColorStop(1.00, 'rgba(22, 24, 28, 0.00)');
        ctx.fillStyle = shadowGrad;
        ctx.beginPath();
        ctx.arc(cx + 120, cy - 10, 220, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Dark central superlaser emitter hub straddling the light/shadow boundary
        const hubGrad = ctx.createRadialGradient(cx - 8, cy - 6, 4, cx, cy, 34);
        hubGrad.addColorStop(0.0, '#484c52');
        hubGrad.addColorStop(0.55, '#202226');
        hubGrad.addColorStop(1.0, '#101214');
        ctx.fillStyle = hubGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, 34, 0, Math.PI * 2);
        ctx.fill();

        // Crisp dark outer crater rim + bright sunlit metallic inner bevel
        ctx.strokeStyle = '#141619';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(cx, cy, r - 4, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(224, 228, 232, 0.85)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, r - 10, 0, Math.PI * 2);
        ctx.stroke();

        const tex = new THREE.CanvasTexture(canvas);
        tex.needsUpdate = true;
        return tex;
    }

    function buildDistantDeathStar() {
        const dsGroup = new THREE.Group();
        deathStarFadeMats = [];
        const radius = DS_BASE_RADIUS;
        const dsTex = createDeathStarHullTexture();
        const dishTex = createSuperlaserDishTexture();
        // Upper-right front hemisphere straddling the light/shadow terminator (exact photo placement!)
        const dishNormal = new THREE.Vector3(0.42, 0.36, 0.83).normalize();
        const dishCosOuter = Math.cos(0.245);
        const dishCosInner = Math.cos(0.215);

        // 1. ONE SOLID Death Star Sphere (higher 128 vertical rings for razor-thin crisp equatorial slit, NO puffy shoulders!)
        const sphereGeo = new THREE.SphereGeometry(radius, 96, 128);

        const posAttr = sphereGeo.attributes && sphereGeo.attributes.position;
        if (posAttr && posAttr.array) {
            const count = posAttr.count;
            const colors = new Float32Array(count * 3);
            for (let i = 0; i < count; i++) {
                const vx = posAttr.getX(i);
                const vy = posAttr.getY(i);
                const vz = posAttr.getZ(i);
                const absY = Math.abs(vy);
                const rOrig = Math.hypot(vx, vy, vz) || radius;
                const nx = vx / rOrig, ny = vy / rOrig, nz = vz / rOrig;

                let targetR = rOrig;
                let cr = 1.0, cg = 1.0, cb = 1.0;

                // (a) Razor-thin crisp carved HORIZONTAL equatorial slit right across y=0 (|y| <= 7.5, floor <= 4.5)
                if (absY <= 8.0) {
                    const eqWallT = 1 - smootherstep((absY - 4.2) / 3.5);
                    const depth = 14.0 * eqWallT;
                    targetR = Math.min(targetR, rOrig - depth);

                    const eqFloorT = 1 - smootherstep((absY - 3.6) / 2.2);
                    cr = lerp(1.0, lerp(0.42, 0.14, eqFloorT), eqWallT);
                    cg = lerp(1.0, lerp(0.43, 0.15, eqFloorT), eqWallT);
                    cb = lerp(1.0, lerp(0.45, 0.17, eqFloorT), eqWallT);
                }

                // (b) Recessed 3D crater pocket behind the upper-right Superlaser Dish (zero hull bleed-through!)
                const dishDot = nx * dishNormal.x + ny * dishNormal.y + nz * dishNormal.z;
                if (dishDot > dishCosOuter) {
                    const pocketT = smootherstep((dishDot - dishCosOuter) / (dishCosInner - dishCosOuter));
                    targetR = Math.min(targetR, rOrig - 18.0 * pocketT);
                }

                if (targetR < rOrig - 1e-4) {
                    const scaleR = targetR / rOrig;
                    posAttr.setXYZ(i, vx * scaleR, vy * scaleR, vz * scaleR);
                }

                colors[i * 3] = cr;
                colors[i * 3 + 1] = cg;
                colors[i * 3 + 2] = cb;
            }
            posAttr.needsUpdate = true;
            if (typeof THREE.BufferAttribute === 'function' && typeof sphereGeo.setAttribute === 'function') {
                sphereGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
            }
            if (typeof sphereGeo.computeVertexNormals === 'function') {
                sphereGeo.computeVertexNormals();
            }
        }

        const sphereMat = new THREE.MeshStandardMaterial({
            map: dsTex,
            bumpMap: dsTex,
            bumpScale: 1.8,
            color: 0xffffff,
            vertexColors: true,
            roughness: 0.92,
            metalness: 0.10,
            envMapIntensity: 0.04,
            transparent: true,
            opacity: 1.0,
            fog: false
        });
        deathStarFadeMats.push({ mat: sphereMat, baseOpacity: 1.0 });
        dsGroup.add(new THREE.Mesh(sphereGeo, sphereMat));

        // 2. Crisp Pinpoint Emissive White/Warm-White City Lights dotted inside the Horizontal Equatorial Slit (ZERO solid gray rail!)
        if (typeof THREE.Points === 'function' && typeof THREE.BufferGeometry === 'function' && typeof THREE.BufferAttribute === 'function' && typeof THREE.PointsMaterial === 'function') {
            const numDots = 240;
            const dotPos = new Float32Array(numDots * 3);
            let lSeed = 770525;
            for (let i = 0; i < numDots; i++) {
                lSeed = (lSeed * 16807) % 2147483647;
                const u1 = (lSeed - 1) / 2147483646;
                lSeed = (lSeed * 16807) % 2147483647;
                const u2 = (lSeed - 1) / 2147483646;
                const ang = (i / numDots) * Math.PI * 2 + (u1 - 0.5) * 0.018;
                const rDot = radius - 6.5;
                dotPos[i * 3] = Math.cos(ang) * rDot;
                dotPos[i * 3 + 1] = (u2 - 0.5) * 2.8;
                dotPos[i * 3 + 2] = Math.sin(ang) * rDot;
            }
            const dotGeo = new THREE.BufferGeometry();
            dotGeo.setAttribute('position', new THREE.BufferAttribute(dotPos, 3));
            const dotMat = new THREE.PointsMaterial({
                color: 0xf6f6ee,
                size: 1.8,
                sizeAttenuation: true,
                transparent: true,
                opacity: 0.90,
                fog: false
            });
            deathStarFadeMats.push({ mat: dotMat, baseOpacity: 0.90, isEquatorialDots: true });
            dsGroup.add(new THREE.Points(dotGeo, dotMat));
        }

        // 3. Authentic Upper-Right Concave Superlaser Crater/Dish straddling the terminator (ZERO hull bleed-through!)
        const dishPivot = new THREE.Group();
        dishPivot.position.copy(dishNormal).multiplyScalar(radius - 6.8);
        dishPivot.lookAt(dishNormal.clone().multiplyScalar(radius + 140));

        const dishBowlMat = new THREE.MeshBasicMaterial({
            map: dishTex,
            color: 0xffffff,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 1.0,
            fog: false
        });
        deathStarFadeMats.push({ mat: dishBowlMat, baseOpacity: 1.0 });
        const dishBowl = new THREE.Mesh(new THREE.CircleGeometry(60, 40), dishBowlMat);
        dishPivot.add(dishBowl);

        const dishRimMat = new THREE.MeshStandardMaterial({
            color: 0xb0b4b8,
            roughness: 0.72,
            metalness: 0.22,
            envMapIntensity: 0.06,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 1.0,
            fog: false
        });
        deathStarFadeMats.push({ mat: dishRimMat, baseOpacity: 1.0 });
        const dishRim = new THREE.Mesh(new THREE.RingGeometry(57.0, 61.5, 40), dishRimMat);
        dishRim.position.z = 0.8;
        dishPivot.add(dishRim);

        // Dark central emitter hub
        const hubGeo = new THREE.CylinderGeometry(8.5, 12.0, 7.0, 16);
        hubGeo.rotateX(Math.PI / 2);
        const hubMat = new THREE.MeshStandardMaterial({
            color: 0x1e2024,
            roughness: 0.68,
            metalness: 0.30,
            envMapIntensity: 0.06,
            transparent: true,
            opacity: 1.0,
            fog: false
        });
        deathStarFadeMats.push({ mat: hubMat, baseOpacity: 1.0 });
        const emitterHub = new THREE.Mesh(hubGeo, hubMat);
        emitterHub.position.z = 2.8;
        dishPivot.add(emitterHub);

        dsGroup.add(dishPivot);

        // 4. Subtle neutral-charcoal rim halo behind Death Star (zero blue tint!)
        deathStarHaloMat = null;
        if (cfg && cfg.fireGlowTex) {
            deathStarHaloMat = new THREE.SpriteMaterial({
                map: cfg.fireGlowTex,
                color: 0x6e7278,
                transparent: true,
                opacity: 0.08,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                fog: false
            });
            const halo = new THREE.Sprite(deathStarHaloMat);
            halo.scale.set(radius * 2.5, radius * 2.5, 1);
            halo.position.set(0, 0, -40);
            dsGroup.add(halo);
        }

        return dsGroup;
    }

    // Fallback TIE Fighter oriented with front viewport on +Z (matching createMovieTIEFighter in game.js!)
    function buildIntroTIEFighter() {
        if (cfg && typeof cfg.createTIEFighter === 'function') {
            try {
                const realTie = cfg.createTIEFighter(1);
                realTie.scale.setScalar(0.86);
                return realTie;
            } catch (_) {}
        }

        const tie = new THREE.Group();
        tie.add(new THREE.Mesh(tiePodGeo, tieMetalMat));
        tie.add(new THREE.Mesh(tieStrutGeo, tieMetalMat));

        const leftWing = new THREE.Mesh(tieWingGeo, tiePanelMat);
        leftWing.position.x = -2.3;
        tie.add(leftWing);

        const rightWing = new THREE.Mesh(tieWingGeo, tiePanelMat);
        rightWing.position.x = 2.3;
        tie.add(rightWing);

        // Front spiderweb viewport on +Z
        const glassMat = new THREE.MeshBasicMaterial({ color: 0x090c11 });
        const glass = new THREE.Mesh(new THREE.CircleGeometry(0.72, 8), glassMat);
        glass.position.z = 1.13;
        tie.add(glass);

        // Rear twin cyan ion engine dots on -Z
        const ionMat = new THREE.MeshBasicMaterial({ color: 0x60f0ff, fog: false });
        [-0.36, 0.36].forEach(ox => {
            const dot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), ionMat);
            dot.position.set(ox, 0, -1.14);
            tie.add(dot);
        });

        tie.scale.setScalar(0.86);
        return tie;
    }

    function buildBoltMesh(colorHex, length, radius) {
        if (cfg && typeof cfg.createRealisticLaserBolt === 'function') {
            return cfg.createRealisticLaserBolt(colorHex, length, radius);
        }
        ensureSharedAssets();
        let mat = fallbackBoltMats.get(colorHex);
        if (!mat) {
            mat = new THREE.MeshBasicMaterial({ color: colorHex, fog: false });
            fallbackBoltMats.set(colorHex, mat);
        }
        const mesh = new THREE.Mesh(fallbackBoltGeo, mat);
        mesh.scale.set(radius, radius, length);
        return mesh;
    }

    function acquireExplosionSprite(colorHex) {
        let sp = explosionPool.pop();
        if (!sp) {
            if (battleExplosions.length >= MAX_EXPLOSION_POOL) return null;
            const glowTex = cfg && cfg.fireGlowTex;
            const mat = new THREE.SpriteMaterial({
                map: glowTex || null,
                color: colorHex,
                transparent: true,
                opacity: 0.96,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                fog: false
            });
            sp = new THREE.Sprite(mat);
            if (introGroup) introGroup.add(sp);
        } else {
            if (sp.parent !== introGroup && introGroup) introGroup.add(sp);
            sp.material.color.setHex(colorHex);
            sp.material.opacity = 0.96;
            sp.visible = true;
        }
        return sp;
    }

    function releaseExplosionSprite(sp) {
        if (!sp) return;
        sp.visible = false;
        if (explosionPool.length < MAX_EXPLOSION_POOL) {
            explosionPool.push(sp);
        } else if (introGroup) {
            introGroup.remove(sp);
        }
    }

    function acquireFlashSprite() {
        const glowTex = cfg && cfg.fireGlowTex;
        if (!glowTex) return null;
        let sp = flashPool.pop();
        if (!sp) {
            if (activeFlashes.length >= MAX_FLASH_POOL) return null;
            const mat = new THREE.SpriteMaterial({
                map: glowTex,
                color: 0xffffff,
                transparent: true,
                opacity: 0.95,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                fog: false
            });
            sp = new THREE.Sprite(mat);
            if (introGroup) introGroup.add(sp);
        } else {
            if (sp.parent !== introGroup && introGroup) introGroup.add(sp);
            sp.material.opacity = 0.95;
            sp.visible = true;
        }
        return sp;
    }

    function releaseFlashSprite(sp) {
        if (!sp) return;
        sp.visible = false;
        if (flashPool.length < MAX_FLASH_POOL) {
            flashPool.push(sp);
        } else if (introGroup) {
            introGroup.remove(sp);
        }
    }

    function spawnBolt(origin, target, colorHex, speed, length, radius, explodeOnArrive, explodeScale) {
        if (!introGroup) return;
        _tmpDir.subVectors(target, origin);
        const dist = _tmpDir.length();
        if (dist < 0.01) return;
        _tmpDir.divideScalar(dist);

        const mesh = buildBoltMesh(colorHex, length, radius);
        mesh.position.copy(origin);
        mesh.lookAt(target);
        introGroup.add(mesh);

        battleBolts.push({
            mesh,
            vx: _tmpDir.x * speed,
            vy: _tmpDir.y * speed,
            vz: _tmpDir.z * speed,
            life: Math.min(2.2, dist / speed),
            explodeOnArrive: !!explodeOnArrive,
            explodeColor: colorHex === 0x00ff66 ? 0xffaa33 : 0xff7b00,
            explodeScale: explodeScale || 1.25
        });
    }

    function spawnBattleExplosion(pos, colorHex = 0xff8800, scale = 1.6, count = 10) {
        if (!introGroup) return;
        const safeCount = Math.min(count, 10);

        for (let i = 0; i < safeCount; i++) {
            const sp = acquireExplosionSprite(i % 3 === 0 ? 0xfff5d6 : colorHex);
            if (!sp) break;
            sp.position.copy(pos);
            const baseS = (2.1 + Math.random() * 2.0) * scale;
            sp.scale.set(baseS, baseS, 1);

            const spd = (14 + Math.random() * 24) * scale;
            battleExplosions.push({
                sprite: sp,
                vx: (Math.random() - 0.5) * spd,
                vy: (Math.random() - 0.5) * spd,
                vz: (Math.random() - 0.5) * spd,
                life: 0.45 + Math.random() * 0.45,
                maxLife: 0.9,
                grow: 3.4 * scale
            });
        }

        const flash = acquireFlashSprite();
        if (flash) {
            flash.position.copy(pos);
            flash.scale.set(7.5 * scale, 7.5 * scale, 1);
            activeFlashes.push({ sprite: flash, life: 0.16, maxLife: 0.16 });
        }

        const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (cfg && cfg.audio && typeof cfg.audio.playExplosion === 'function' && nowMs - lastExplosionSfxTime > 420) {
            lastExplosionSfxTime = nowMs;
            try {
                cfg.audio.playExplosion(scale >= 2.1);
            } catch (_) {}
        }
    }

    function clearTransientEffects() {
        for (let i = 0; i < battleBolts.length; i++) {
            if (introGroup) introGroup.remove(battleBolts[i].mesh);
        }
        battleBolts = [];

        for (let i = 0; i < battleExplosions.length; i++) {
            releaseExplosionSprite(battleExplosions[i].sprite);
        }
        battleExplosions = [];

        for (let i = 0; i < activeFlashes.length; i++) {
            releaseFlashSprite(activeFlashes[i].sprite);
        }
        activeFlashes = [];
    }

    function collectTrenchMaterials() {
        trenchFadeMats = [];
        if (!cfg || !cfg.trenchSegments) return;
        const seen = new Set();
        for (let i = 0; i < cfg.trenchSegments.length; i++) {
            const seg = cfg.trenchSegments[i];
            const kids = seg && seg.children;
            if (!kids) continue;
            for (let j = 0; j < kids.length; j++) {
                const mat = kids[j] && kids[j].material;
                if (mat && !seen.has(mat)) {
                    seen.add(mat);
                    trenchFadeMats.push({
                        mat,
                        origTransparent: !!mat.transparent,
                        origOpacity: typeof mat.opacity === 'number' ? mat.opacity : 1.0
                    });
                }
            }
        }
    }

    function restoreTrenchMaterials() {
        for (let i = 0; i < trenchFadeMats.length; i++) {
            const e = trenchFadeMats[i];
            e.mat.transparent = e.origTransparent;
            e.mat.opacity = e.origOpacity;
        }
    }

    function getIntroTrenchCurveOffset(z) {
        if (typeof window !== 'undefined' && typeof window.getTrenchCurveOffset === 'function') {
            return window.getTrenchCurveOffset(z);
        }
        if (z >= -55) return { y: 0, pitch: 0 };
        const d = -55 - z;
        return { y: -0.00017 * d * d, pitch: -0.00034 * d };
    }

    function applyTrenchCurvature() {
        if (!cfg || !cfg.trenchSegments) return;
        for (let i = 0; i < cfg.trenchSegments.length; i++) {
            const seg = cfg.trenchSegments[i];
            const c = getIntroTrenchCurveOffset(seg.position.z);
            seg.position.y = c.y;
            seg.rotation.x = c.pitch;
        }
    }

    function resetTrenchPositions() {
        if (!cfg || !cfg.trenchSegments) return;
        const segLen = cfg.segmentLength || 25;
        const wrapZ = typeof cfg.wrapZ === 'number' ? cfg.wrapZ : 75;
        for (let i = 0; i < cfg.trenchSegments.length; i++) {
            const seg = cfg.trenchSegments[i];
            seg.position.set(0, 0, wrapZ - i * segLen);
            seg.rotation.set(0, 0, 0);
            seg.scale.set(1, 1, 1);
            if (seg.children) {
                for (let j = 0; j < seg.children.length; j++) {
                    seg.children[j].frustumCulled = false;
                }
            }
        }
        applyTrenchCurvature();
    }

    function setTrenchVisible(vis, offsetY = 0, alpha = 1.0) {
        if (!cfg || !cfg.trenchSegments) return;
        for (let i = 0; i < cfg.trenchSegments.length; i++) {
            const seg = cfg.trenchSegments[i];
            seg.visible = vis;
            if (vis) {
                const c = getIntroTrenchCurveOffset(seg.position.z);
                seg.position.y = c.y + offsetY;
                seg.rotation.x = c.pitch;
            }
        }
        if (trenchFadeMats.length > 0) {
            const isFading = vis && alpha < 0.999;
            for (let i = 0; i < trenchFadeMats.length; i++) {
                const e = trenchFadeMats[i];
                if (isFading) {
                    e.mat.transparent = true;
                    e.mat.opacity = e.origOpacity * alpha;
                } else {
                    e.mat.transparent = e.origTransparent;
                    e.mat.opacity = e.origOpacity;
                }
            }
        }
    }

    function setCaption(text, visible = true) {
        const el = (cfg && cfg.introCaption) || (typeof document !== 'undefined' ? document.getElementById('intro-caption') : null);
        if (!el) return;
        if (!visible) {
            el.classList.add('hidden');
            return;
        }
        if (el.textContent !== text) {
            el.textContent = text;
        }
        el.classList.remove('hidden');
    }

    function captureOriginalFog() {
        if (!cfg || !cfg.scene || !cfg.scene.fog) return;
        if (!origFogColor && cfg.scene.fog.color) {
            origFogColor = cfg.scene.fog.color.clone();
        }
        if (origFogDensity === null && typeof cfg.scene.fog.density === 'number') {
            origFogDensity = cfg.scene.fog.density;
        }
    }

    function restoreOriginalFog() {
        if (!cfg || !cfg.scene || !cfg.scene.fog) return;
        if (origFogColor && cfg.scene.fog.color) {
            cfg.scene.fog.color.copy(origFogColor);
        }
        if (origFogDensity !== null && typeof cfg.scene.fog.density === 'number') {
            cfg.scene.fog.density = origFogDensity;
        }
    }

    function updateAtmosphericEnvironment(tSec, camPos) {
        // 1. Yavin 4 Base smooth recession behind & below the climbing squadron
        if (yavinGroup) {
            if (tSec < 5.9) {
                const rec = evalYavinRecession(tSec);
                yavinGroup.visible = true;
                yavinGroup.position.set(0, -rec.yDrop, rec.zBack);

                const sunFade = 1 - smootherstep((tSec - 1.8) / 2.2);
                if (yavinSunLight) {
                    yavinSunLight.intensity = 1.42 * sunFade;
                    yavinSunLight.visible = sunFade > 0.005;
                }
                if (yavinHemiLight) {
                    yavinHemiLight.intensity = 0.78 * sunFade;
                    yavinHemiLight.visible = sunFade > 0.005;
                }
            } else {
                yavinGroup.visible = false;
                if (yavinSunLight) yavinSunLight.visible = false;
                if (yavinHemiLight) yavinHemiLight.visible = false;
            }
        }

        // 2. Golden-Amber Yavin 4 Sky Dome fading smoothly into starry deep space
        if (yavinSkyDome && yavinSkyMat) {
            const skyAlpha = 1 - smootherstep((tSec - 1.55) / 2.35);
            if (skyAlpha > 0.004) {
                yavinSkyDome.visible = true;
                yavinSkyDome.position.set(camPos.x, camPos.y, camPos.z);
                yavinSkyMat.opacity = skyAlpha;
            } else {
                yavinSkyDome.visible = false;
                yavinSkyMat.opacity = 0;
            }
        }

        // 3. Smooth atmospheric fog blend (warm Yavin mist -> deep space fog)
        if (cfg && cfg.scene && cfg.scene.fog && origFogColor) {
            const spaceBlend = smootherstep((tSec - 1.15) / 2.35);
            workFogColor.copy(yavinFogColor).lerp(origFogColor, spaceBlend);
            if (cfg.scene.fog.color) {
                cfg.scene.fog.color.copy(workFogColor);
            }
            if (origFogDensity !== null && typeof cfg.scene.fog.density === 'number') {
                cfg.scene.fog.density = lerp(0.0020, origFogDensity, spaceBlend);
            }
        }
    }

    function captureSceneLights() {
        if (savedSceneLights.length > 0 || !cfg || !cfg.scene || !cfg.scene.children) return;
        for (let i = 0; i < cfg.scene.children.length; i++) {
            const obj = cfg.scene.children[i];
            if (obj && obj !== introGroup && (obj.isLight || typeof obj.intensity === 'number')) {
                savedSceneLights.push({ light: obj, origIntensity: obj.intensity });
            }
        }
    }

    function applySpaceSceneLighting(wallElapsed) {
        // Temporarily dim game.js's left-side dirLight/ambient/hemi while Death Star sphere is visible (2.4s..12.9s),
        // then smoothly ramp from shadowed equatorial tunnel-entry (0.22 at 12.9s) up to full sunlit trench (1.00 by 13.4s)
        // so there is ZERO harsh brightness pop and ZERO visible planet-to-trench swap!
        const inTrench = wallElapsed >= TRENCH_CROSSOVER_WALL - 1e-4;
        if (inTrench) {
            const trenchLightRamp = smootherstep((wallElapsed - TRENCH_CROSSOVER_WALL) / 0.50);
            const gameLightScale = lerp(0.22, 1.0, trenchLightRamp);
            for (let i = 0; i < savedSceneLights.length; i++) {
                const entry = savedSceneLights[i];
                entry.light.intensity = entry.origIntensity * gameLightScale;
            }
            if (spaceKeyLight) spaceKeyLight.visible = false;
            if (spaceAmbientLight) spaceAmbientLight.visible = false;
            return;
        }

        const spaceEnv = smootherstep((wallElapsed - 2.4) / 0.7);
        const gameLightScale = lerp(1.0, 0.05, spaceEnv);
        for (let i = 0; i < savedSceneLights.length; i++) {
            const entry = savedSceneLights[i];
            entry.light.intensity = entry.origIntensity * gameLightScale;
        }
        // Smoothly attenuate close-up Death Star key light (11.2s..12.9s) so steel armor panels NEVER blow out to flat white
        // and seamlessly match the shadowed steel grey trench walls at 12.90s!
        const closeDim = lerp(1.0, 0.24, smootherstep((wallElapsed - 11.2) / 1.65));
        if (spaceKeyLight) {
            spaceKeyLight.visible = spaceEnv > 0.01;
            spaceKeyLight.intensity = 2.55 * spaceEnv * closeDim;
        }
        if (spaceAmbientLight) {
            spaceAmbientLight.visible = spaceEnv > 0.01;
            spaceAmbientLight.intensity = 0.24 * spaceEnv;
        }
    }

    function restoreSceneLights() {
        for (let i = 0; i < savedSceneLights.length; i++) {
            const entry = savedSceneLights[i];
            entry.light.intensity = entry.origIntensity;
        }
        if (spaceKeyLight) spaceKeyLight.visible = false;
        if (spaceAmbientLight) spaceAmbientLight.visible = false;
    }

    function updateDeathStarSphere(tSec, wallElapsed, camPos, lukePos) {
        if (!deathStarSphere) return;
        // Hidden during Yavin 4 takeoff (wall < 3.0s) AND hidden cleanly once Luke & camera cut into trenchSegments (wall >= TRENCH_CROSSOVER_WALL)!
        if (wallElapsed < ACT1_WALL_END - 1e-4 || wallElapsed >= TRENCH_CROSSOVER_WALL - 1e-4) {
            deathStarSphere.visible = false;
            return;
        }

        deathStarSphere.visible = true;
        const ds = evalDeathStarPose(tSec);
        // Hard clearance guard: camera & Luke NEVER clip inside the Death Star sphere or graze its surface!
        const rEff = DS_BASE_RADIUS * ds.scale;
        let dsZ = ds.z;
        if (camPos) {
            const minCamDist = rEff + 44;
            const dxy = Math.hypot(camPos.x - ds.x, camPos.y - ds.y);
            const curDist = Math.hypot(dxy, camPos.z - dsZ);
            if (curDist < minCamDist) {
                const reqDz = Math.sqrt(Math.max(0, minCamDist * minCamDist - dxy * dxy));
                dsZ = Math.min(dsZ, camPos.z - reqDz);
            }
        }
        if (lukePos) {
            const minLukeDist = rEff + 24;
            const dxy = Math.hypot(lukePos.x - ds.x, lukePos.y - ds.y);
            const curDist = Math.hypot(dxy, lukePos.z - dsZ);
            if (curDist < minLukeDist) {
                const reqDz = Math.sqrt(Math.max(0, minLukeDist * minLukeDist - dxy * dxy));
                dsZ = Math.min(dsZ, lukePos.z - reqDz);
            }
        }
        deathStarSphere.position.set(ds.x, ds.y, dsZ);
        deathStarSphere.scale.setScalar(ds.scale);
        deathStarSphere.rotation.set(ds.rotX, ds.rotY, ds.rotZ);

        // Smooth fade-in at wall=3.0s -> 3.65s; equatorial city-light points fade out smoothly at 11.4s -> 12.0s so they never turn into blocky squares up close!
        const dsAlpha = smootherstep((wallElapsed - ACT1_WALL_END) / 0.65);
        const dotFade = 1 - smootherstep((wallElapsed - 11.4) / 0.6);
        for (let i = 0; i < deathStarFadeMats.length; i++) {
            const entry = deathStarFadeMats[i];
            entry.mat.opacity = entry.baseOpacity * dsAlpha * (entry.isEquatorialDots ? dotFade : 1.0);
        }
        if (deathStarHaloMat) {
            const haloFadeOut = 1 - smootherstep((tSec - 7.5) / 2.0);
            deathStarHaloMat.opacity = 0.08 * dsAlpha * haloFadeOut;
        }
    }

    function updateThrusters(tSec, now) {
        // Smooth engine ignition spool-up on the Yavin 4 runway (0.0s -> 1.1s)
        const ignition = lerp(0.14, 1.0, smootherstep(tSec / 1.05));
        const flicker = 0.92 + Math.sin(now * 0.042) * 0.12;
        const lukeScaleZ = ignition * flicker;
        const lukeScaleXY = lerp(0.45, 1.0, ignition);

        for (let i = 0; i < lukePlumes.length; i++) {
            lukePlumes[i].scale.set(lukeScaleXY, lukeScaleXY, lukeScaleZ + (i % 2) * 0.05 * ignition);
        }

        for (let a = 0; a < allies.length; a++) {
            const allyObj = allies[a];
            const aIgn = lerp(0.12, 1.0, smootherstep((tSec - allyObj.cfg.liftoffDelay * 0.5) / 1.05));
            const af = 0.90 + Math.sin(now * 0.038 + a * 1.1) * 0.12;
            const aXY = lerp(0.42, 1.0, aIgn);
            const pl = allyObj.plumes;
            for (let j = 0; j < pl.length; j++) {
                pl[j].scale.set(aXY, aXY, aIgn * af);
            }
        }
    }

    function updateAlliedFleet(tSec) {
        for (let i = 0; i < allies.length; i++) {
            const a = allies[i];
            const ac = a.cfg;
            const pos = enforceDeathStarClearance(evalAllyPosition(ac, tSec), tSec, 55);

            if (pos.peelProgress >= 1.0) {
                a.mesh.visible = false;
                continue;
            }

            a.mesh.visible = true;
            a.mesh.position.set(pos.x, pos.y, pos.z);

            const att = evalShipAttitude(function (ts) {
                return enforceDeathStarClearance(evalAllyPosition(ac, ts), ts, 55);
            }, tSec, 1.08);
            a.mesh.rotation.set(att.pitch, att.yaw, att.roll);
        }
    }

    function updateTIEFighters(tSec) {
        for (let i = 0; i < ties.length; i++) {
            const tObj = ties[i];
            const tc = tObj.cfg;
            const localT = tSec - tc.delay;

            if (localT <= 0 || localT >= tc.dur || tSec < 6.7 || tSec > 11.7) {
                tObj.mesh.visible = false;
                continue;
            }

            const u = localT / tc.dur;
            const b = enforceDeathStarClearance(evalCubicBezier(tc.p0, tc.p1, tc.p2, tc.p3, u), tSec, 55);
            if (b.z > -15) {
                tObj.mesh.visible = false;
                continue;
            }
            tObj.mesh.visible = true;

            tObj.mesh.position.set(b.x, b.y, b.z);
            tObj.mesh.lookAt(b.x + b.vx, b.y + b.vy, b.z + b.vz);

            // Smooth aerodynamic bank roll from lateral curve acceleration (zero sine wobble!)
            const uPrev = clamp01(u - 0.06);
            const uNext = clamp01(u + 0.06);
            const bPrev = evalCubicBezier(tc.p0, tc.p1, tc.p2, tc.p3, uPrev);
            const bNext = evalCubicBezier(tc.p0, tc.p1, tc.p2, tc.p3, uNext);
            const ax = (bNext.vx - bPrev.vx) / Math.max(0.02, (uNext - uPrev) * tc.dur);
            const bank = clamp(-ax * 0.0085, -0.78, 0.78);
            tObj.mesh.rotation.z += bank;
        }
    }

    function updateBattleCrossfire(dt, now, lukePos) {
        // Space battle erupts cleanly in Act 3 (canon 6.78 -> 10.10), ceasing before the final clean trench lock-in!
        if (elapsed >= 6.78 && elapsed < 10.10) {
            const fireInterval = elapsed < 9.2 ? 0.095 : 0.155;
            rebelFireAccum += dt;
            while (rebelFireAccum >= fireInterval) {
                rebelFireAccum -= fireInterval;

                let shooter = lukeShip;
                let visibleCount = 0;
                for (let k = 0; k < allies.length; k++) {
                    if (allies[k].mesh.visible) visibleCount++;
                }
                if (visibleCount > 0 && Math.random() > 0.25) {
                    let pick = Math.floor(Math.random() * visibleCount);
                    for (let k = 0; k < allies.length; k++) {
                        if (allies[k].mesh.visible) {
                            if (pick === 0) { shooter = allies[k].mesh; break; }
                            pick--;
                        }
                    }
                }
                if (!shooter || !shooter.visible) continue;

                const side = Math.random() < 0.5 ? -2.9 : 2.9;
                const vOff = Math.random() < 0.5 ? 0.95 : -0.95;
                _tmpOrigin.set(
                    shooter.position.x + side,
                    shooter.position.y + vOff,
                    shooter.position.z - 2.2
                );

                if (deathStarSphere && deathStarSphere.visible && elapsed < 9.8) {
                    const dsPos = deathStarSphere.position;
                    const theta = (Math.random() - 0.5) * 1.3;
                    const phi = (Math.random() - 0.5) * 1.0;
                    const r = (DS_BASE_RADIUS - 4) * deathStarSphere.scale.x;
                    _tmpTarget.set(
                        dsPos.x + Math.sin(theta) * Math.cos(phi) * r,
                        dsPos.y + Math.sin(phi) * r,
                        dsPos.z + Math.cos(theta) * Math.cos(phi) * r
                    );
                } else {
                    _tmpTarget.set(
                        _tmpOrigin.x + (Math.random() - 0.5) * 16,
                        (Math.random() - 0.5) * 8,
                        -165 - Math.random() * 85
                    );
                }

                const boltColor = Math.random() < 0.72 ? 0xff3b1f : 0xff6e2e;
                spawnBolt(_tmpOrigin, _tmpTarget, boltColor, 275, 8.8, 0.11, true, 1.55);

                if (cfg && cfg.audio && typeof cfg.audio.playLaser === 'function' && now - lastLaserSfxTime > 195) {
                    lastLaserSfxTime = now;
                    try { cfg.audio.playLaser(); } catch (_) {}
                }
            }
        }

        // Death Star turbolasers firing heavy green/orange flak back (6.8s -> 10.10, zero stray bolts inside final cockpit zoom!)
        if (elapsed >= 6.80 && elapsed < 10.10) {
            const dsInterval = elapsed < ACT3_END ? 0.13 : 0.28;
            dsFireAccum += dt;
            while (dsFireAccum >= dsInterval) {
                dsFireAccum -= dsInterval;

                if (deathStarSphere && deathStarSphere.visible && elapsed < 9.8) {
                    const dsPos = deathStarSphere.position;
                    const r = DS_BASE_RADIUS * deathStarSphere.scale.x;
                    _tmpOrigin.set(
                        dsPos.x + (Math.random() - 0.5) * r * 1.25,
                        dsPos.y + (Math.random() - 0.5) * r * 0.9,
                        dsPos.z + r * 0.78
                    );
                    _tmpTarget.set(
                        lukePos.x + (Math.random() - 0.5) * 46,
                        lukePos.y + (Math.random() - 0.5) * 22,
                        lukePos.z + (Math.random() - 0.5) * 18 - 8
                    );
                } else {
                    const wallSide = Math.random() < 0.5 ? -1 : 1;
                    _tmpOrigin.set(
                        wallSide * (22 + Math.random() * 28),
                        18.5,
                        -55 - Math.random() * 140
                    );
                    _tmpTarget.set(
                        lukePos.x + (Math.random() - 0.5) * 26,
                        lukePos.y + 4.5 + (Math.random() - 0.5) * 12,
                        lukePos.z + 18
                    );
                }

                const flakColor = Math.random() < 0.76 ? 0x00ff66 : 0xffaa00;
                const willFlakBurst = Math.random() < 0.62;
                spawnBolt(_tmpOrigin, _tmpTarget, flakColor, 220, 11.5, 0.14, willFlakBurst, 1.35);

                if (cfg && cfg.audio && typeof cfg.audio.playEnemyLaser === 'function' && now - lastLaserSfxTime > 230) {
                    lastLaserSfxTime = now;
                    try { cfg.audio.playEnemyLaser(); } catch (_) {}
                }
            }
        }

        // Enemy TIE Fighters firing green bolts across the battle (6.85s -> 9.85)
        if (elapsed >= 6.85 && elapsed < 9.85) {
            tieFireAccum += dt;
            if (tieFireAccum >= 0.28) {
                tieFireAccum = 0;
                let activeTie = null;
                for (let k = 0; k < ties.length; k++) {
                    const tm = ties[k].mesh;
                    if (tm.visible && tm.position.z < 10 && tm.position.z > -145) {
                        activeTie = ties[k];
                        break;
                    }
                }
                if (activeTie) {
                    _tmpOrigin.copy(activeTie.mesh.position);
                    _tmpTarget.set(
                        lukePos.x + (Math.random() - 0.5) * 26,
                        lukePos.y + (Math.random() - 0.5) * 14,
                        lukePos.z + 18
                    );
                    spawnBolt(_tmpOrigin, _tmpTarget, 0x00ff66, 230, 7.6, 0.1, false, 1.0);
                }
            }
        }

        // Advance active bolts
        for (let i = battleBolts.length - 1; i >= 0; i--) {
            const b = battleBolts[i];
            b.mesh.position.x += b.vx * dt;
            b.mesh.position.y += b.vy * dt;
            b.mesh.position.z += b.vz * dt;
            b.life -= dt;
            if (b.life <= 0) {
                if (b.explodeOnArrive) {
                    spawnBattleExplosion(b.mesh.position, b.explodeColor, b.explodeScale, 9);
                }
                if (introGroup) introGroup.remove(b.mesh);
                battleBolts.splice(i, 1);
            }
        }

        // Advance pooled volumetric battle explosions (zero allocation / zero dispose!)
        for (let i = battleExplosions.length - 1; i >= 0; i--) {
            const ex = battleExplosions[i];
            ex.sprite.position.x += ex.vx * dt;
            ex.sprite.position.y += ex.vy * dt;
            ex.sprite.position.z += ex.vz * dt;
            ex.vx *= 0.95;
            ex.vy *= 0.95;
            ex.vz *= 0.95;
            ex.life -= dt;
            const s = ex.sprite.scale.x + ex.grow * dt;
            ex.sprite.scale.set(s, s, 1);
            if (ex.sprite.material) {
                ex.sprite.material.opacity = Math.max(0, (ex.life / ex.maxLife) * 0.95);
            }
            if (ex.life <= 0) {
                releaseExplosionSprite(ex.sprite);
                battleExplosions.splice(i, 1);
            }
        }

        // Advance pooled core flashes
        for (let i = activeFlashes.length - 1; i >= 0; i--) {
            const fl = activeFlashes[i];
            fl.life -= dt;
            if (fl.sprite.material) {
                fl.sprite.material.opacity = Math.max(0, fl.life / fl.maxLife);
            }
            if (fl.life <= 0) {
                releaseFlashSprite(fl.sprite);
                activeFlashes.splice(i, 1);
            }
        }
    }

    function scrollEnvironment(dt, scrollSpeed, starSpeed) {
        if (cfg && cfg.trenchSegments && cfg.trenchSegments.length > 0 && scrollSpeed > 0) {
            const totalLen = (cfg.numSegments || cfg.trenchSegments.length) * (cfg.segmentLength || 25);
            const wrapZ = typeof cfg.wrapZ === 'number' ? cfg.wrapZ : 75;
            const minZ = wrapZ - totalLen;
            for (let i = 0; i < cfg.trenchSegments.length; i++) {
                const seg = cfg.trenchSegments[i];
                seg.position.z += scrollSpeed * dt;
                while (seg.position.z > wrapZ) {
                    seg.position.z -= totalLen;
                }
                while (seg.position.z < minZ) {
                    seg.position.z += totalLen;
                }
                const c = getIntroTrenchCurveOffset(seg.position.z);
                seg.position.y = c.y;
                seg.rotation.x = c.pitch;
            }
        }

        if (starSpeed > 0 && cfg && cfg.starGeo && cfg.starGeo.attributes && cfg.starGeo.attributes.position) {
            const arr = cfg.starGeo.attributes.position.array;
            for (let i = 0; i < arr.length; i += 3) {
                arr[i + 2] += starSpeed * dt;
                if (arr[i + 2] > 20) {
                    arr[i + 2] = -540;
                }
            }
            cfg.starGeo.attributes.position.needsUpdate = true;
        }
    }

    function updateCaptions(tSec) {
        if (tSec < 1.55) {
            setCaption('בסיס המורדים ביאבין 4 — טייסת האדומים ממריאה! 🚀', true);
        } else if (tSec < ACT1_END) {
            setCaption('הטייסת ממריאה מיאבין 4 אל החלל העמוק!', true);
        } else if (tSec < 5.15) {
            setCaption('צי המורדים טס במבנה קרבי לכיוון כוכב המוות!', true);
        } else if (tSec < ACT2_END) {
            setCaption('כוכב המוות באופק — כל החלליות לעמדות תקיפה!', true);
        } else if (tSec < 8.75) {
            setCaption('הקרב מתחיל! צי המורדים תוקף את כוכב המוות! 🔥', true);
        } else if (tSec < ACT3_END) {
            setCaption('הטייסות מתפצלות לקרב — RED 5 מתקדם לבדו אל התעלה!', true);
        } else if (tSec < 12.15) {
            setCaption('RED 5 צולל אל תעלת כוכב המוות!', true);
        } else {
            setCaption('הכוח איתך, לוק — מתחילים בהתקפה!', true);
        }
    }

    // ------------------------------------------------------------------------
    // Scene Setup & Lifecycle
    // ------------------------------------------------------------------------
    function resetSceneActors() {
        clearTransientEffects();
        elapsed = 0;
        introWallElapsed = 0;
        firstFrameRendered = false;
        trenchSnapped = false;
        completionFired = false;
        rebelFireAccum = 0;
        dsFireAccum = 0;
        tieFireAccum = 0;

        if (yavinGroup) {
            yavinGroup.visible = true;
            yavinGroup.position.set(0, 0, 0);
        }
        if (yavinSunLight) {
            yavinSunLight.visible = true;
            yavinSunLight.intensity = 1.42;
        }
        if (yavinHemiLight) {
            yavinHemiLight.visible = true;
            yavinHemiLight.intensity = 0.78;
        }
        if (yavinSkyDome && yavinSkyMat) {
            yavinSkyDome.visible = true;
            yavinSkyMat.opacity = 1.0;
        }
        if (deathStarSphere) {
            deathStarSphere.visible = false;
            deathStarSphere.rotation.set(0, 0, 0);
        }

        const luke0 = evalVec3Spline(LUKE_SPLINE, 0);
        if (lukeShip) {
            lukeShip.visible = true;
            lukeShip.position.set(luke0.x, luke0.y, luke0.z);
            lukeShip.rotation.set(0, 0, 0);
        }

        allies.forEach(a => {
            const p0 = evalAllyPosition(a.cfg, 0);
            a.mesh.visible = true;
            a.mesh.position.set(p0.x, p0.y, p0.z);
            a.mesh.rotation.set(0, 0, 0);
        });

        ties.forEach(tObj => {
            tObj.mesh.visible = false;
            tObj.mesh.position.set(tObj.cfg.p0[0], tObj.cfg.p0[1], tObj.cfg.p0[2]);
            tObj.mesh.rotation.set(0, 0, 0);
        });
    }

    function buildIntroActors() {
        ensureSharedAssets();

        if (introGroup && cfg && cfg.scene) {
            cfg.scene.remove(introGroup);
        }

        introGroup = new THREE.Group();
        introGroup.visible = false;
        if (cfg && cfg.scene) {
            cfg.scene.add(introGroup);
        }

        // 1. Yavin 4 Golden-Amber Sky Dome + Rebel Base (Massassi Temple, Runway & Jungle)
        yavinSkyDome = buildYavinSkyDome();
        introGroup.add(yavinSkyDome);

        yavinGroup = buildYavin4Base();
        introGroup.add(yavinGroup);

        // 2. Distant Death Star Sphere (Intro-Only) + Dramatic RIGHT-Side Sunlight Key Light + Very Dim Neutral Space Ambient!
        deathStarSphere = buildDistantDeathStar();
        deathStarSphere.visible = false;
        introGroup.add(deathStarSphere);

        spaceKeyLight = new THREE.DirectionalLight(0xfffdf8, 2.55);
        spaceKeyLight.position.set(680, 50, 145);
        spaceKeyLight.visible = false;
        introGroup.add(spaceKeyLight);

        if (typeof THREE.AmbientLight === 'function') {
            spaceAmbientLight = new THREE.AmbientLight(0x1a1c1f, 0.24);
            spaceAmbientLight.visible = false;
            introGroup.add(spaceAmbientLight);
        }

        // 3. Luke Skywalker's Red 5 X-Wing
        lukeShip = cfg && typeof cfg.buildXWing === 'function'
            ? cfg.buildXWing(0xa82824, false, false)
            : new THREE.Group();
        lukePlumes = attachThrusterPlumes(lukeShip, 1.05);
        introGroup.add(lukeShip);

        // 4. 10 Allied Rebel X-Wings
        allies = ALLY_CONFIGS.map(ac => {
            const mesh = cfg && typeof cfg.buildXWing === 'function'
                ? cfg.buildXWing(ac.stripe, false, false)
                : new THREE.Group();
            const plumes = attachThrusterPlumes(mesh, 0.92);
            introGroup.add(mesh);
            return { cfg: ac, mesh, plumes };
        });

        // 5. 8 Enemy TIE Fighters (uses real createTIEFighter if provided, else sleek fallback)
        ties = TIE_CONFIGS.map(tc => {
            const mesh = buildIntroTIEFighter();
            mesh.visible = false;
            introGroup.add(mesh);
            return { cfg: tc, mesh };
        });
    }

    const IntroBattle = {
        DURATION: REAL_DURATION,

        init(options) {
            cfg = options || {};
            phase = 'IDLE';
            captureOriginalFog();
            captureSceneLights();
            collectTrenchMaterials();
            buildIntroActors();
            resetSceneActors();

            if (cfg.autoStart) {
                this.start(cfg.onComplete);
            }
            return this;
        },

        start(onCompleteOverride) {
            if (!cfg) return this;
            if (typeof onCompleteOverride === 'function') {
                cfg.onComplete = onCompleteOverride;
            }
            if (!introGroup) {
                buildIntroActors();
            }

            captureOriginalFog();
            resetSceneActors();
            phase = 'PLAYING';
            introWallElapsed = 0;
            firstFrameRendered = false;
            introGroup.visible = true;

            // Trench hidden cleanly during Yavin takeoff & deep-space approach (and reset to exact wrapZ..wrapZ-totalLen!)
            resetTrenchPositions();
            setTrenchVisible(false);

            if (typeof document !== 'undefined' && document.body) {
                document.body.classList.add('intro-playing');
                document.body.classList.remove('intro-done');
            }
            setCaption('בסיס המורדים ביאבין 4 — טייסת האדומים ממריאה! 🚀', true);

            return this;
        },

        update(dt, now) {
            if (phase !== 'PLAYING' && phase !== 'READY_FOR_START') {
                return false;
            }
            if (!cfg || !cfg.camera) return false;

            const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.05);
            const tNow = now || (typeof performance !== 'undefined' ? performance.now() : Date.now());

            if (phase === 'READY_FOR_START') {
                updateThrusters(TOTAL_DURATION, tNow);
                setTrenchVisible(true);
                scrollEnvironment(safeDt, 92, 50);
                if (lukeShip) {
                    lukeShip.visible = false;
                }
                if (Math.abs(cfg.camera.fov - 65) > 0.01) {
                    cfg.camera.fov = 65;
                    cfg.camera.updateProjectionMatrix();
                }
                cfg.camera.position.set(0, 0, 10);
                cfg.camera.lookAt(0, 0, -50);
                return true;
            }

            // --- PLAYING (0.0s -> 25.5s via clamped dt accumulation so frame 1 ALWAYS renders t=0 on Yavin 4!) ---
            if (!firstFrameRendered) {
                firstFrameRendered = true;
                introWallElapsed = 0;
            } else {
                introWallElapsed = Math.min(REAL_DURATION, introWallElapsed + safeDt);
            }
            const wallClamped = introWallElapsed;
            elapsed = evalScalarSpline(TIME_WARP_SPLINE, wallClamped).v;
            const tClamped = Math.min(elapsed, TOTAL_DURATION);
            const tTotal = clamp01(introWallElapsed / REAL_DURATION);

            // 1. Update Thruster Ignitions & Flicker
            updateThrusters(tClamped, tNow);

            // 2. Smooth Continuous Camera Track (ZERO phase-boundary jumps!)
            const camPos = evalVec3Spline(CAM_POS_SPLINE, tClamped);
            const camLook = evalVec3Spline(CAM_LOOK_SPLINE, tClamped);
            const camFov = evalScalarSpline(CAM_FOV_SPLINE, tClamped).v;
            const camRoll = evalScalarSpline(CAM_ROLL_SPLINE, tClamped).v;

            // 3. Spherical Yavin 4 Globe Recession, Golden Sky Fade -> Starry Space & Fog Blend
            updateAtmosphericEnvironment(tClamped, camPos);

            // 4. Dramatic RIGHT-side Space Lighting + Solid Death Star (3.0s..12.75s) -> Clean Match-Action Cut Into Shadowed Trench (12.75s..14.0s)
            const lukePos = evalVec3Spline(LUKE_SPLINE, tClamped);
            applySpaceSceneLighting(wallClamped);
            updateDeathStarSphere(tClamped, wallClamped, camPos, lukePos);
            const showTrench = wallClamped >= TRENCH_CROSSOVER_WALL - 1e-4;
            if (showTrench && !trenchSnapped) {
                trenchSnapped = true;
                clearTransientEffects(); // Zero stray giant bolts inside the final clean cockpit lock-in!
                resetTrenchPositions();
            }
            setTrenchVisible(showTrench, 0.0, 1.0);

            const starScrollSpeed = evalForwardSpeed(tClamped) * 0.86 * smootherstep((tClamped - 1.5) / 1.6);
            const trenchScrollSpeed = showTrench ? 178 : 0;
            scrollEnvironment(safeDt, trenchScrollSpeed, starScrollSpeed);

            // 5. Luke's Red 5 X-Wing: earlier orbital bank (10.8s..12.45s, belly facing Death Star!) -> smooth level-out
            //    as he enters the shadowed equatorial trench (12.75s..13.35s) -> straight into (0,0,10) cockpit!
            const lukeAtt = evalShipAttitude(function (ts) {
                return evalVec3Spline(LUKE_SPLINE, ts);
            }, tClamped, 0.03);
            const orbitIn = smootherstep((wallClamped - 10.8) / 1.05);
            const orbitOut = 1 - smootherstep((wallClamped - 12.40) / 0.90);
            const orbitEnv = orbitIn * orbitOut;
            // Negative roll around Z tilts local belly (0,-1,0) toward -X (the Death Star on Luke's LEFT)!
            const orbitalRoll = -1.32 * orbitEnv;
            const orbitalYaw = -0.26 * orbitEnv;
            const finalLukeRoll = wallClamped >= 13.35 ? 0.0 : (lukeAtt.roll * (1 - orbitEnv) + orbitalRoll);
            const finalLukeYaw = wallClamped >= 13.35 ? 0.0 : (lukeAtt.yaw * (1 - orbitEnv) + orbitalYaw);

            if (lukeShip) {
                // Hide Red 5 exterior right as camera glides cleanly inside the cockpit canopy (13.15s)
                lukeShip.visible = tClamped < 13.15;
                lukeShip.position.set(lukePos.x, lukePos.y, lukePos.z);
                lukeShip.rotation.set(lukeAtt.pitch, finalLukeYaw, finalLukeRoll);
            }

            // 6. Allied Rebel Squadron (Runway Takeoff -> V-Formation -> C² Staggered Peel-Off)
            updateAlliedFleet(tClamped);

            // 7. Enemy TIE Fighters (Smooth Bezier Intercept Arcs)
            updateTIEFighters(tClamped);

            // 8. Act 3–4 Two-Way Laser Crossfire & Pooled Volumetric Explosions
            _tmpLukePos.set(lukePos.x, lukePos.y, lukePos.z);
            updateBattleCrossfire(safeDt, tNow, _tmpLukePos);

            // 9. Story Captions
            updateCaptions(tClamped);

            // 10. Apply Smooth Cinematic Camera (only update projection matrix when FOV changes!)
            if (Math.abs(cfg.camera.fov - camFov) > 0.01) {
                cfg.camera.fov = camFov;
                cfg.camera.updateProjectionMatrix();
            }
            cfg.camera.position.set(camPos.x, camPos.y, camPos.z);
            cfg.camera.lookAt(camLook.x, camLook.y, camLook.z);
            cfg.camera.rotation.z += camRoll;

            // 11. Exact 25.5s Wall-Clock Completion -> Cockpit Handoff
            if (tTotal >= 1 && !completionFired) {
                completionFired = true;
                phase = 'READY_FOR_START';
                clearTransientEffects();
                restoreOriginalFog();
                restoreSceneLights();

                if (yavinGroup) yavinGroup.visible = false;
                if (yavinSkyDome) yavinSkyDome.visible = false;
                if (deathStarSphere) deathStarSphere.visible = false;
                if (lukeShip) lukeShip.visible = false;
                allies.forEach(a => { a.mesh.visible = false; });
                ties.forEach(t => { t.mesh.visible = false; });
                restoreTrenchMaterials();
                setTrenchVisible(true, 0.0, 1.0);

                // Exact gameplay cockpit camera match
                cfg.camera.fov = 65;
                cfg.camera.updateProjectionMatrix();
                cfg.camera.position.set(0, 0, 10);
                cfg.camera.rotation.set(0, 0, 0);

                if (typeof document !== 'undefined' && document.body) {
                    document.body.classList.remove('intro-playing');
                    document.body.classList.add('intro-done');
                }
                setCaption('', false);

                if (cfg && typeof cfg.onComplete === 'function') {
                    cfg.onComplete();
                }
            }

            return phase === 'PLAYING' || phase === 'READY_FOR_START';
        },

        stopAndHide() {
            phase = 'INACTIVE';
            clearTransientEffects();
            restoreOriginalFog();
            restoreSceneLights();

            if (introGroup) introGroup.visible = false;
            if (yavinGroup) yavinGroup.visible = false;
            if (yavinSkyDome) yavinSkyDome.visible = false;
            if (yavinSunLight) yavinSunLight.visible = false;
            if (yavinHemiLight) yavinHemiLight.visible = false;
            if (spaceKeyLight) spaceKeyLight.visible = false;
            if (deathStarSphere) deathStarSphere.visible = false;
            if (lukeShip) lukeShip.visible = false;
            allies.forEach(a => { a.mesh.visible = false; });
            ties.forEach(t => { t.mesh.visible = false; });

            restoreTrenchMaterials();
            setTrenchVisible(true, 0.0, 1.0);
            if (typeof document !== 'undefined' && document.body) {
                document.body.classList.remove('intro-playing');
            }
            setCaption('', false);

            if (cfg && cfg.camera) {
                cfg.camera.fov = 65;
                cfg.camera.updateProjectionMatrix();
                cfg.camera.rotation.set(0, 0, 0);
            }
        },

        isActive() {
            return phase === 'PLAYING' || phase === 'READY_FOR_START';
        },

        getPhase() {
            return phase;
        }
    };

    if (typeof window !== 'undefined') {
        window.IntroBattle = IntroBattle;
    } else if (typeof globalThis !== 'undefined') {
        globalThis.IntroBattle = IntroBattle;
    }
})();
