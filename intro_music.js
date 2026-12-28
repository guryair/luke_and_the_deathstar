/* ==========================================================================
   IntroMusic — Heroic 4-Act Cinematic Star Wars Fanfare (Web Audio API)
   Pure procedural synthesis (zero external assets), synchronized to the
   16.0-second 4-act opening journey at a driving ~143 BPM (beat = 0.42s,
   8th = 0.21s — energetic from t = 0.0s, never stretched or slow):
     Act 1 (0.0s–3.0s):   Immediate Yavin 4 Takeoff Fanfare — crisp brass
                          pickup + punchy timpani & snare launch cadence
                          right at t = 0.02s as X-Wings lift off
     Act 2 (3.0s–9.0s):   Brisk 6s Rebel Armada March Through Space —
                          driving 8th-note low-string & horn ostinato,
                          heroic brass melody (Theme A -> rising modulated
                          Theme A') as the Death Star looms larger
     Act 3 (9.0s–12.7s):  Space Battle Climax — dramatic cymbal crash,
                          rapid war drums, bold battle brass stabs & soaring
                          upper strings as the fleet engages & separates
     Act 4 (12.7s–16.0s): Equatorial Trench Dive Finale — accelerating
                          crescendo resolving on a grand triumphant
                          Bb-Major brass chord at 14.7s & smooth fade out
                          by 16.0s

   Ultra-lightweight Web Audio architecture:
     - ZERO ConvolverNode / FFT convolution reverb (uses a lightweight
       single-delay hall echo with lowpass feedback)
     - Compact 0.6s mono cached noise buffer (looped for cymbals)
     - Chunked lookahead scheduler (schedules ~1.2s ahead every 250ms)
       so play() creates minimal nodes at t=0 with zero main-thread hitch

   Public API:
     window.IntroMusic.play(audioCtx, durationSec = 16.0)
     window.IntroMusic.stop()
   ========================================================================== */
(function (global) {
    'use strict';

    const DEFAULT_DURATION = 16.0;
    const LOOKAHEAD_SEC = 1.2;
    const SCHEDULER_INTERVAL_MS = 250;

    // Pitch helper: MIDI note number -> Hz (A4 = 69 = 440 Hz)
    function midiToFreq(midi) {
        return 440 * Math.pow(2, (midi - 69) / 12);
    }

    // Named pitches (Bb Major / Eb Major / G Minor / C Minor heroic space-opera palette)
    const N = {
        F1: 29, G1: 31, Ab1: 32, Bb1: 34, C2: 36, D2: 38, Eb2: 39, F2: 41, G2: 43, Ab2: 44, A2: 45, Bb2: 46,
        C3: 48, D3: 50, Eb3: 51, F3: 53, G3: 55, Ab3: 56, A3: 57, Bb3: 58,
        C4: 60, D4: 62, Eb4: 63, F4: 65, G4: 67, Ab4: 68, A4: 69, Bb4: 70,
        C5: 72, D5: 74, Eb5: 75, F5: 77, G5: 79, Ab5: 80, A5: 81, Bb5: 82
    };

    let ownCtx = null;
    let activeSession = null;
    const cachedNoiseBuffers = new WeakMap();

    // Compact 0.6s mono noise buffer (8x smaller than 2.5s stereo, cached per AudioContext)
    function getNoiseBuffer(ctx) {
        let buf = cachedNoiseBuffers.get(ctx);
        if (buf) return buf;
        const length = Math.floor(ctx.sampleRate * 0.6);
        buf = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < length; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        cachedNoiseBuffers.set(ctx, buf);
        return buf;
    }

    function ensureContext(audioCtx) {
        if (audioCtx && typeof audioCtx.createGain === 'function') {
            return audioCtx;
        }
        if (!ownCtx) {
            const AudioCtx = global.AudioContext || global.webkitAudioContext;
            if (!AudioCtx) return null;
            ownCtx = new AudioCtx();
        }
        return ownCtx;
    }

    function safeStopAndDisconnect(session) {
        if (!session || session.cleaned) return;
        session.cleaned = true;
        if (session.schedulerTimer) {
            clearInterval(session.schedulerTimer);
            session.schedulerTimer = null;
        }
        if (session.cleanupTimer) {
            clearTimeout(session.cleanupTimer);
            session.cleanupTimer = null;
        }
        for (let i = 0; i < session.sources.length; i++) {
            try { session.sources[i].stop(); } catch (_) {}
            try { session.sources[i].disconnect(); } catch (_) {}
        }
        for (let i = 0; i < session.nodes.length; i++) {
            try { session.nodes[i].disconnect(); } catch (_) {}
        }
        session.sources.length = 0;
        session.nodes.length = 0;
    }

    function stop() {
        playGeneration++;
        const session = activeSession;
        if (!session) return;
        activeSession = null;

        if (session.schedulerTimer) {
            clearInterval(session.schedulerTimer);
            session.schedulerTimer = null;
        }

        try {
            const ctx = session.ctx;
            const now = ctx.currentTime;
            const g = session.masterGain.gain;
            g.cancelScheduledValues(now);
            g.setValueAtTime(Math.max(0.0001, g.value), now);
            g.exponentialRampToValueAtTime(0.0001, now + 0.14);
        } catch (_) {}

        if (session.cleanupTimer) {
            clearTimeout(session.cleanupTimer);
        }
        session.cleanupTimer = setTimeout(function () {
            safeStopAndDisconnect(session);
        }, 180);
    }

    // Pre-build the complete 16.0s event timeline once (sorted by start time)
    // Event format: [timeSec, kind, a, b, c, d]
    //   kind: 'B' brass, 'H' horn, 'S' string, 'O' ostinato, 'T' timpani, 'N' snare, 'C' cymbal
    function buildScoreEvents() {
        const ev = [];

        // --- ACT 1 (0.0s–3.0s): Immediate Yavin 4 Takeoff Fanfare (full heroic volume!) ---
        const act1Brass = [
            [0.02, N.F4,  0.11, 0.34, 1.24],
            [0.15, N.F4,  0.11, 0.35, 1.26],
            [0.28, N.F4,  0.11, 0.36, 1.28],
            [0.42, N.Bb4, 0.56, 0.38, 1.28], [0.42, N.D4,  0.56, 0.22, 1.00],
            [1.02, N.F5,  0.50, 0.38, 1.30], [1.02, N.Bb4, 0.50, 0.22, 1.02],
            [1.56, N.Eb5, 0.12, 0.33, 1.22],
            [1.69, N.D5,  0.12, 0.34, 1.24],
            [1.82, N.C5,  0.12, 0.35, 1.26],
            [1.96, N.Bb5, 0.48, 0.38, 1.30], [1.96, N.D5,  0.48, 0.22, 1.02],
            [2.48, N.F5,  0.22, 0.36, 1.26],
            [2.72, N.A5,  0.24, 0.37, 1.28]
        ];
        ev.push([0.02, 'H', N.Bb3, 0.36, 0.30]);
        ev.push([0.42, 'H', N.F3,  0.56, 0.30]);
        ev.push([1.02, 'H', N.Bb3, 0.50, 0.31]);
        ev.push([1.96, 'H', N.F4,  0.48, 0.31]);
        ev.push([2.48, 'H', N.C4,  0.48, 0.32]);
        ev.push([2.15, 'C', 0.85, 0.19, false]);

        // --- ACT 2 (3.0s–9.0s — 6.0s brisk flight!): Soaring Rebel Armada March ---
        ev.push([3.00, 'C', 1.15, 0.20, true]);
        const themeA = [
            [3.00, N.Bb4, 0.52, 0.37, 1.28], [3.00, N.D4,  0.52, 0.22, 1.00],
            [3.56, N.F5,  0.48, 0.38, 1.30], [3.56, N.Bb4, 0.48, 0.22, 1.02],
            [4.08, N.Eb5, 0.12, 0.33, 1.22], [4.21, N.D5,  0.12, 0.34, 1.24], [4.34, N.C5, 0.12, 0.35, 1.26],
            [4.48, N.Bb5, 0.52, 0.38, 1.32], [4.48, N.D5,  0.52, 0.22, 1.02],
            [5.04, N.F5,  0.34, 0.36, 1.26],
            [5.42, N.Eb5, 0.12, 0.34, 1.24], [5.55, N.D5,  0.12, 0.34, 1.24], [5.68, N.Eb5, 0.12, 0.35, 1.26],
            [5.82, N.C5,  0.34, 0.36, 1.28], [5.82, N.F4,  0.34, 0.22, 1.00]
        ];
        ev.push([3.56, 'H', N.D4,  0.60, 0.30]);
        ev.push([4.48, 'H', N.F4,  0.52, 0.31]);
        ev.push([5.42, 'H', N.Eb4, 0.72, 0.31]);

        // Rising modulated Theme A' (6.20s–9.00s) building toward the Death Star battle
        ev.push([6.20, 'C', 1.05, 0.20, true]);
        const themeAPrime = [
            [6.20, N.Eb5, 0.46, 0.38, 1.30], [6.20, N.G4,  0.46, 0.22, 1.02],
            [6.70, N.G5,  0.44, 0.38, 1.32], [6.70, N.C5,  0.44, 0.22, 1.02],
            [7.18, N.F5,  0.12, 0.34, 1.24], [7.31, N.Eb5, 0.12, 0.34, 1.24], [7.44, N.D5, 0.12, 0.35, 1.26],
            [7.58, N.G5,  0.36, 0.38, 1.30], [7.58, N.Bb4, 0.36, 0.22, 1.02],
            [7.98, N.Ab5, 0.32, 0.38, 1.32], [7.98, N.C5,  0.32, 0.22, 1.02],
            [8.34, N.A5,  0.28, 0.39, 1.34], [8.34, N.F5,  0.28, 0.23, 1.04],
            [8.66, N.F5,  0.14, 0.36, 1.28],
            [8.82, N.A5,  0.16, 0.38, 1.32]
        ];
        ev.push([6.70, 'H', N.G4,  0.60, 0.31]);
        ev.push([7.58, 'H', N.F4,  1.04, 0.32]);
        ev.push([8.05, 'C', 0.95, 0.20, false]);

        // --- ACT 3 (9.0s–12.7s): Space Battle Climax ---
        ev.push([9.00, 'C', 1.35, 0.21, true]);
        const act3Battle = [
            [9.00,  N.Bb5, 0.46, 0.38, 1.34], [9.00,  N.D5,  0.46, 0.23, 1.04],
            [9.50,  N.Ab5, 0.30, 0.37, 1.28], [9.50,  N.C5,  0.30, 0.21, 1.00],
            [9.84,  N.G5,  0.32, 0.37, 1.28], [9.84,  N.Bb4, 0.32, 0.21, 1.00],
            [10.20, N.F5,  0.38, 0.38, 1.30], [10.20, N.Ab4, 0.38, 0.21, 1.00],
            [10.62, N.Eb5, 0.28, 0.36, 1.26], [10.62, N.G4,  0.28, 0.20, 0.98],
            [10.94, N.D5,  0.28, 0.36, 1.26],
            [11.26, N.Eb5, 0.28, 0.37, 1.28],
            [11.58, N.F5,  0.34, 0.38, 1.30], [11.58, N.Bb4, 0.34, 0.22, 1.02],
            [11.96, N.G5,  0.32, 0.38, 1.32], [11.96, N.C5,  0.32, 0.22, 1.02],
            [12.32, N.Ab5, 0.34, 0.39, 1.34], [12.32, N.Eb5, 0.34, 0.23, 1.04]
        ];

        // --- ACT 4 (12.7s–16.0s): Equatorial Trench Dive Finale -> Triumphant Bb-Major Climax at 14.7s ---
        ev.push([12.70, 'C', 1.98, 0.22, false]);
        const act4Dive = [
            [12.70, N.F5,  0.22, 0.37, 1.28],
            [12.96, N.G5,  0.22, 0.38, 1.30],
            [13.22, N.A5,  0.22, 0.39, 1.32],
            [13.48, N.Bb5, 0.34, 0.39, 1.34], [13.48, N.D5,  0.34, 0.23, 1.04],
            [13.86, N.F5,  0.24, 0.37, 1.30],
            [14.14, N.G5,  0.24, 0.38, 1.32],
            [14.42, N.A5,  0.24, 0.39, 1.34],
            [14.70, N.Bb5, 1.18, 0.39, 1.34],
            [14.70, N.F5,  1.18, 0.28, 1.16],
            [14.70, N.D5,  1.18, 0.24, 1.04],
            [14.70, N.Bb4, 1.18, 0.22, 0.96],
            [14.70, N.F4,  1.18, 0.19, 0.90]
        ];

        const brassGroups = [act1Brass, themeA, themeAPrime, act3Battle, act4Dive];
        for (let g = 0; g < brassGroups.length; g++) {
            const grp = brassGroups[g];
            for (let i = 0; i < grp.length; i++) {
                const n = grp[i];
                ev.push([n[0], 'B', n[1], n[2], n[3], n[4]]);
            }
        }

        // Soaring high-string orchestral harmonic layer across all 4 acts
        const strings = [
            [0.04,  N.Bb4, 2.86, 0.10],
            [3.00,  N.F5,  3.05, 0.10],
            [6.20,  N.G5,  2.65, 0.11],
            [9.00,  N.Bb5, 1.90, 0.12],
            [11.00, N.Ab5, 1.60, 0.12],
            [12.70, N.F5,  1.90, 0.12],
            [14.70, N.Bb5, 1.16, 0.14]
        ];
        for (let i = 0; i < strings.length; i++) {
            const s = strings[i];
            ev.push([s[0], 'S', s[1], s[2], s[3]]);
        }

        // Driving 143 BPM 8th-note low-string & horn ostinato (0.02s -> 14.60s, strong from t=0.02s!)
        const ostAct1 = [N.Bb2, N.Bb2, N.F2, N.Bb2, N.Eb2, N.Eb2, N.F2, N.F2];
        const ostThemeA = [N.Bb2, N.Bb2, N.F2, N.Bb2, N.Eb2, N.Eb2, N.F2, N.G2, N.C2, N.C2, N.F2, N.F2];
        const ostThemeAPrime = [N.C2, N.C2, N.G2, N.C2, N.Eb2, N.Eb2, N.Bb2, N.Eb2, N.F2, N.F2, N.C2, N.F2];
        const ostBattle = [N.Bb2, N.F2, N.Ab2, N.Eb2, N.G2, N.D2, N.F2, N.C2];

        let stepIdx = 0;
        for (let t = 0.02; t < 14.60; t += 0.21) {
            let pattern;
            let energy;
            if (t < 3.00) {
                pattern = ostAct1;
                energy = 1.08;
            } else if (t < 6.20) {
                pattern = ostThemeA;
                energy = 1.10;
            } else if (t < 9.00) {
                pattern = ostThemeAPrime;
                energy = 1.14;
            } else {
                pattern = ostBattle;
                energy = 1.18;
            }
            const note = pattern[stepIdx % pattern.length];
            const accent = (stepIdx % 4 === 0) ? 0.25 : (stepIdx % 2 === 0 ? 0.20 : 0.16);
            ev.push([t, 'O', note, 0.145, accent * energy]);
            stepIdx++;
        }

        // Punchy timpani & crisp military snare march/battle cadence (0.02s -> 14.60s, prominent across ALL acts!)
        let beatIdx = 0;
        for (let t = 0.02; t < 14.60; t += 0.42) {
            const isBattle = t >= 9.00;
            const isIntense = t >= 6.20;
            const isAct1 = t < 3.00;

            if (beatIdx === 0 || beatIdx % 2 === 0 || isBattle || t >= 12.70) {
                const drumNote = (beatIdx % 4 === 0) ? N.Bb1 : (isIntense ? N.C2 : N.F2);
                const drumLvl = isBattle ? 0.46 : (isIntense ? 0.44 : (isAct1 ? 0.43 : 0.42));
                ev.push([t, 'T', drumNote, drumLvl]);
            }
            if (isBattle && (beatIdx % 2 === 1 || t >= 12.70)) {
                ev.push([t + 0.21, 'T', N.F2, 0.37]);
            }

            const snareLvl = isBattle ? 0.17 : (isIntense ? 0.155 : 0.15);
            ev.push([t, 'N', snareLvl]);
            if (isAct1 || isBattle || beatIdx % 2 === 1) {
                ev.push([t + 0.21, 'N', snareLvl * 0.86]);
            }
            if (beatIdx % 4 === 3 || t >= 12.70) {
                ev.push([t + 0.315, 'N', snareLvl * 0.80]);
            }
            beatIdx++;
        }

        // Grand finale impact at 14.70s
        ev.push([14.70, 'T', N.Bb1, 0.50]);
        ev.push([14.70, 'C', 1.22, 0.21, true]);

        ev.sort(function (a, b) { return a[0] - b[0]; });
        return ev;
    }

    const SCORE_EVENTS = buildScoreEvents();

    let playGeneration = 0;

    function play(audioCtx, durationSec) {
        stop();
        const myGen = ++playGeneration;

        const ctx = ensureContext(audioCtx);
        if (!ctx) return;

        const totalDur = (typeof durationSec === 'number' && isFinite(durationSec) && durationSec > 1.5)
            ? durationSec
            : DEFAULT_DURATION;

        // If AudioContext is suspended, resume it first so t=0 notes are NEVER dropped
        // while currentTime is frozen!
        if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
            try {
                const res = ctx.resume();
                if (res && typeof res.then === 'function') {
                    res.then(function () {
                        if (myGen === playGeneration) {
                            startPlayback(ctx, totalDur);
                        }
                    }).catch(function () {});
                    return;
                }
            } catch (_) {}
        }

        startPlayback(ctx, totalDur);
    }

    function startPlayback(ctx, totalDur) {
        const scale = totalDur / DEFAULT_DURATION;
        const S = function (t) { return t * scale; };

        const now = ctx.currentTime + 0.01;
        const sources = [];
        const nodes = [];

        function trackSource(src) { sources.push(src); return src; }
        function trackNode(node) { nodes.push(node); return node; }

        // --- Master Orchestral Bus: Warm LP -> Compressor -> Lightweight Hall Delay -> Master Gain ---
        // ZERO ConvolverNode / FFT convolution (zero CPU spike, zero IR allocation)
        const mixBus = trackNode(ctx.createGain());
        mixBus.gain.setValueAtTime(1.0, now);

        const warmthFilter = trackNode(ctx.createBiquadFilter());
        warmthFilter.type = 'lowpass';
        warmthFilter.frequency.setValueAtTime(7600, now);
        warmthFilter.Q.setValueAtTime(0.6, now);

        const compressor = trackNode(ctx.createDynamicsCompressor());
        compressor.threshold.setValueAtTime(-12, now);
        compressor.knee.setValueAtTime(14, now);
        compressor.ratio.setValueAtTime(4, now);
        compressor.attack.setValueAtTime(0.006, now);
        compressor.release.setValueAtTime(0.16, now);

        const dryGain = trackNode(ctx.createGain());
        dryGain.gain.setValueAtTime(0.90, now);

        // Full, clear, loud master level right from t=0.02s through 15.05s -> smooth fade by 16.0s
        const masterGain = trackNode(ctx.createGain());
        masterGain.gain.setValueAtTime(0.0001, now);
        masterGain.gain.linearRampToValueAtTime(0.52, now + S(0.025));
        masterGain.gain.setValueAtTime(0.52, now + S(15.05));
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + totalDur);

        mixBus.connect(warmthFilter);
        warmthFilter.connect(compressor);
        compressor.connect(dryGain);
        dryGain.connect(masterGain);

        if (typeof ctx.createDelay === 'function') {
            const hallDelay = trackNode(ctx.createDelay(0.5));
            hallDelay.delayTime.setValueAtTime(0.135, now);

            const hallLP = trackNode(ctx.createBiquadFilter());
            hallLP.type = 'lowpass';
            hallLP.frequency.setValueAtTime(2600, now);

            const hallFeedback = trackNode(ctx.createGain());
            hallFeedback.gain.setValueAtTime(0.22, now);

            const wetGain = trackNode(ctx.createGain());
            wetGain.gain.setValueAtTime(0.22, now);

            compressor.connect(hallDelay);
            hallDelay.connect(hallLP);
            hallLP.connect(hallFeedback);
            hallFeedback.connect(hallDelay);
            hallLP.connect(wetGain);
            wetGain.connect(masterGain);
        }

        masterGain.connect(ctx.destination);

        const noiseBuffer = getNoiseBuffer(ctx);

        // =====================================================================
        // Lightweight Orchestral Voice Synthesizers (minimal nodes per voice)
        // =====================================================================
        function playFrenchHorn(midi, startOffset, dur, level) {
            const t0 = now + S(startOffset);
            const d = Math.max(0.08, S(dur));
            const freq = midiToFreq(midi);
            const peak = level || 0.24;

            const filter = trackNode(ctx.createBiquadFilter());
            filter.type = 'lowpass';
            filter.Q.setValueAtTime(1.2, t0);
            filter.frequency.setValueAtTime(Math.max(420, freq * 1.4), t0);
            filter.frequency.exponentialRampToValueAtTime(Math.min(2600, freq * 3.4 + 450), t0 + Math.min(0.14, d * 0.35));
            filter.frequency.exponentialRampToValueAtTime(Math.max(460, freq * 2.0), t0 + d);

            const env = trackNode(ctx.createGain());
            const attack = Math.min(0.055, d * 0.24);
            env.gain.setValueAtTime(0.0001, t0);
            env.gain.linearRampToValueAtTime(peak, t0 + attack);
            env.gain.setValueAtTime(peak * 0.90, Math.max(t0 + attack, t0 + d * 0.72));
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.10);

            const saw = trackSource(ctx.createOscillator());
            saw.type = 'sawtooth';
            saw.frequency.setValueAtTime(freq, t0);
            saw.connect(filter);
            filter.connect(env);
            env.connect(mixBus);

            saw.start(t0);
            saw.stop(t0 + d + 0.13);
        }

        function playBrassNote(midi, startOffset, dur, level, bright) {
            const t0 = now + S(startOffset);
            const d = Math.max(0.06, S(dur));
            const freq = midiToFreq(midi);
            const peak = level || 0.25;
            const brightness = bright || 1.0;

            const filter = trackNode(ctx.createBiquadFilter());
            filter.type = 'lowpass';
            filter.Q.setValueAtTime(1.55, t0);
            const baseCut = Math.min(3400, freq * 1.5 + 320);
            const peakCut = Math.min(4800, (freq * 4.4 + 920) * brightness);
            filter.frequency.setValueAtTime(baseCut, t0);
            filter.frequency.exponentialRampToValueAtTime(peakCut, t0 + Math.min(0.085, d * 0.28));
            filter.frequency.exponentialRampToValueAtTime(Math.max(440, peakCut * 0.64), t0 + d);

            const env = trackNode(ctx.createGain());
            const attack = Math.min(0.032, d * 0.18);
            const release = Math.min(0.16, d * 0.32);
            env.gain.setValueAtTime(0.0001, t0);
            env.gain.linearRampToValueAtTime(peak, t0 + attack);
            env.gain.setValueAtTime(peak * 0.88, Math.max(t0 + attack, t0 + d - release));
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.08);

            const osc1 = trackSource(ctx.createOscillator());
            osc1.type = 'sawtooth';
            osc1.frequency.setValueAtTime(freq, t0);
            osc1.detune.setValueAtTime(-6, t0);
            osc1.connect(filter);
            osc1.start(t0);
            osc1.stop(t0 + d + 0.10);

            const osc2 = trackSource(ctx.createOscillator());
            osc2.type = 'sawtooth';
            osc2.frequency.setValueAtTime(freq, t0);
            osc2.detune.setValueAtTime(6, t0);
            osc2.connect(filter);
            osc2.start(t0);
            osc2.stop(t0 + d + 0.10);

            filter.connect(env);
            env.connect(mixBus);
        }

        function playOstinatoNote(midi, startOffset, dur, level) {
            const t0 = now + S(startOffset);
            const d = Math.max(0.05, S(dur));
            const freq = midiToFreq(midi);
            const peak = level || 0.20;

            const filter = trackNode(ctx.createBiquadFilter());
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1260, t0);
            filter.frequency.exponentialRampToValueAtTime(440, t0 + d);
            filter.Q.setValueAtTime(1.1, t0);

            const env = trackNode(ctx.createGain());
            env.gain.setValueAtTime(0.0001, t0);
            env.gain.linearRampToValueAtTime(peak, t0 + 0.012);
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.04);

            const saw = trackSource(ctx.createOscillator());
            saw.type = 'sawtooth';
            saw.frequency.setValueAtTime(freq, t0);
            saw.connect(filter);
            filter.connect(env);
            env.connect(mixBus);

            saw.start(t0);
            saw.stop(t0 + d + 0.055);
        }

        function playStringSwell(midi, startOffset, dur, level) {
            const t0 = now + S(startOffset);
            const d = Math.max(0.16, S(dur));
            const freq = midiToFreq(midi);
            const peak = level || 0.11;

            const filter = trackNode(ctx.createBiquadFilter());
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1550, t0);
            filter.frequency.linearRampToValueAtTime(3000, t0 + d * 0.55);
            filter.frequency.linearRampToValueAtTime(1450, t0 + d);

            const env = trackNode(ctx.createGain());
            env.gain.setValueAtTime(0.0001, t0);
            env.gain.linearRampToValueAtTime(peak, t0 + Math.min(0.28, d * 0.30));
            env.gain.setValueAtTime(peak * 0.9, t0 + d * 0.72);
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.12);

            const osc1 = trackSource(ctx.createOscillator());
            osc1.type = 'sawtooth';
            osc1.frequency.setValueAtTime(freq, t0);
            osc1.detune.setValueAtTime(-8, t0);
            osc1.connect(filter);
            osc1.start(t0);
            osc1.stop(t0 + d + 0.14);

            const osc2 = trackSource(ctx.createOscillator());
            osc2.type = 'sawtooth';
            osc2.frequency.setValueAtTime(freq, t0);
            osc2.detune.setValueAtTime(8, t0);
            osc2.connect(filter);
            osc2.start(t0);
            osc2.stop(t0 + d + 0.14);

            filter.connect(env);
            env.connect(mixBus);
        }

        function playTimpani(midi, startOffset, level) {
            const t0 = now + S(startOffset);
            const freq = midiToFreq(midi);
            const peak = level || 0.42;

            const osc = trackSource(ctx.createOscillator());
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq * 1.55, t0);
            osc.frequency.exponentialRampToValueAtTime(freq, t0 + 0.05);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.96, t0 + 0.44);

            const env = trackNode(ctx.createGain());
            env.gain.setValueAtTime(0.0001, t0);
            env.gain.linearRampToValueAtTime(peak, t0 + 0.007);
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.48);

            osc.connect(env);
            env.connect(mixBus);
            osc.start(t0);
            osc.stop(t0 + 0.50);

            const thump = trackSource(ctx.createBufferSource());
            thump.buffer = noiseBuffer;
            const lp = trackNode(ctx.createBiquadFilter());
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(380, t0);
            const tEnv = trackNode(ctx.createGain());
            tEnv.gain.setValueAtTime(peak * 0.34, t0);
            tEnv.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.045);
            thump.connect(lp);
            lp.connect(tEnv);
            tEnv.connect(mixBus);
            thump.start(t0);
            thump.stop(t0 + 0.055);
        }

        function playSnareHit(startOffset, level) {
            const t0 = now + S(startOffset);
            const peak = level || 0.14;

            const src = trackSource(ctx.createBufferSource());
            src.buffer = noiseBuffer;

            const bp = trackNode(ctx.createBiquadFilter());
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(1950, t0);
            bp.Q.setValueAtTime(1.25, t0);

            const env = trackNode(ctx.createGain());
            env.gain.setValueAtTime(0.0001, t0);
            env.gain.linearRampToValueAtTime(peak, t0 + 0.003);
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.095);

            src.connect(bp);
            bp.connect(env);
            env.connect(mixBus);
            src.start(t0);
            src.stop(t0 + 0.11);
        }

        function playCymbalSwell(startOffset, dur, peakLevel, isCrash) {
            const t0 = now + S(startOffset);
            const d = Math.max(0.24, S(dur));
            const peak = peakLevel || 0.16;

            const src = trackSource(ctx.createBufferSource());
            src.buffer = noiseBuffer;
            src.loop = true;

            const hp = trackNode(ctx.createBiquadFilter());
            hp.type = 'highpass';
            hp.frequency.setValueAtTime(isCrash ? 3200 : 2300, t0);
            hp.frequency.exponentialRampToValueAtTime(isCrash ? 1750 : 5600, t0 + d);

            const env = trackNode(ctx.createGain());
            if (isCrash) {
                env.gain.setValueAtTime(0.0001, t0);
                env.gain.linearRampToValueAtTime(peak, t0 + 0.012);
                env.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
            } else {
                env.gain.setValueAtTime(0.0001, t0);
                env.gain.exponentialRampToValueAtTime(peak, t0 + d * 0.88);
                env.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
            }

            src.connect(hp);
            hp.connect(env);
            env.connect(mixBus);
            src.start(t0);
            src.stop(t0 + d + 0.04);
        }

        // =====================================================================
        // Chunked Lookahead Scheduler (zero burst hitch at t = 0!)
        // =====================================================================
        let nextIdx = 0;

        function dispatchEvent(e) {
            switch (e[1]) {
                case 'B': playBrassNote(e[2], e[0], e[3], e[4], e[5]); break;
                case 'H': playFrenchHorn(e[2], e[0], e[3], e[4]); break;
                case 'S': playStringSwell(e[2], e[0], e[3], e[4]); break;
                case 'O': playOstinatoNote(e[2], e[0], e[3], e[4]); break;
                case 'T': playTimpani(e[2], e[0], e[3]); break;
                case 'N': playSnareHit(e[0], e[2]); break;
                case 'C': playCymbalSwell(e[0], e[2], e[3], e[4]); break;
            }
        }

        const session = {
            ctx: ctx,
            masterGain: masterGain,
            sources: sources,
            nodes: nodes,
            cleaned: false,
            schedulerTimer: null,
            cleanupTimer: null
        };
        activeSession = session;

        function scheduleChunk() {
            if (session.cleaned || activeSession !== session) return;
            const elapsedSec = Math.max(0, ctx.currentTime - now);
            const horizonScoreTime = (elapsedSec + LOOKAHEAD_SEC) / scale;
            const minScoreTime = (elapsedSec - 0.15) / scale;
            while (nextIdx < SCORE_EVENTS.length && SCORE_EVENTS[nextIdx][0] <= horizonScoreTime) {
                if (SCORE_EVENTS[nextIdx][0] >= minScoreTime) {
                    dispatchEvent(SCORE_EVENTS[nextIdx]);
                }
                nextIdx++;
            }
            if (nextIdx >= SCORE_EVENTS.length && session.schedulerTimer) {
                clearInterval(session.schedulerTimer);
                session.schedulerTimer = null;
            }
        }

        // Schedule the first ~0.65s immediately so t = 0.02s fires with zero latency
        scheduleChunk();
        if (nextIdx < SCORE_EVENTS.length && typeof setInterval === 'function') {
            session.schedulerTimer = setInterval(scheduleChunk, SCHEDULER_INTERVAL_MS);
        }

        session.cleanupTimer = setTimeout(function () {
            if (activeSession === session) {
                activeSession = null;
            }
            safeStopAndDisconnect(session);
        }, Math.ceil((totalDur + 0.5) * 1000));
    }

    global.IntroMusic = {
        play: play,
        stop: stop
    };
})(typeof window !== 'undefined' ? window : globalThis);
