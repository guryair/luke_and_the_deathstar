/* ==========================================================================
   IntroMusic — Heroic 4-Act Cinematic Star Wars Fanfare (Web Audio API)
   Pure procedural synthesis (zero external assets), synchronized to the
   25.5-second 4-act opening journey at a driving ~143 BPM (beat = 0.42s,
   8th = 0.21s — energetic from t = 0.0s, never stretched or slow):
     Act 1 (0.0s–3.8s):   Immediate Yavin 4 Takeoff Fanfare — crisp brass
                          pickup + punchy timpani & snare launch cadence
                          right at t = 0.02s as X-Wings lift off
     Act 2 (3.8s–18.8s):  Soaring 15s Rebel Armada March Through Space —
                          driving 8th-note low-string & horn ostinato,
                          multi-phrase brass melody (Theme A -> Theme B
                          bridge -> modulated Theme A' rising in intensity)
                          and crisp military snare march patterns
     Act 3 (18.8s–22.5s): Space Battle Climax — dramatic cymbal crash,
                          rapid war drums, bold battle brass stabs & soaring
                          upper strings as the fleet engages & separates
     Act 4 (22.5s–25.5s): Trench Dive Finale — accelerating crescendo
                          resolving on a grand triumphant Bb-Major brass
                          chord at 24.2s & smooth fade out by 25.5s

   Public API:
     window.IntroMusic.play(audioCtx, durationSec = 25.5)
     window.IntroMusic.stop()
   ========================================================================== */
(function (global) {
    'use strict';

    const DEFAULT_DURATION = 25.5;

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
    const cachedReverbBuffers = new WeakMap();

    function getNoiseBuffer(ctx) {
        let buf = cachedNoiseBuffers.get(ctx);
        if (buf) return buf;
        const length = Math.floor(ctx.sampleRate * 2.5);
        buf = ctx.createBuffer(2, length, ctx.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
            const data = buf.getChannelData(ch);
            for (let i = 0; i < length; i++) {
                data[i] = Math.random() * 2 - 1;
            }
        }
        cachedNoiseBuffers.set(ctx, buf);
        return buf;
    }

    // Warm orchestral concert-hall impulse response (synthetic stereo decay)
    function getReverbImpulse(ctx) {
        let ir = cachedReverbBuffers.get(ctx);
        if (ir) return ir;
        const duration = 1.8;
        const length = Math.floor(ctx.sampleRate * duration);
        ir = ctx.createBuffer(2, length, ctx.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
            const data = ir.getChannelData(ch);
            let lp = 0;
            for (let i = 0; i < length; i++) {
                const t = i / length;
                const env = Math.pow(1 - t, 2.7);
                const white = (Math.random() * 2 - 1) * env;
                lp = lp * 0.72 + white * 0.28;
                data[i] = lp * 0.64;
            }
        }
        cachedReverbBuffers.set(ctx, ir);
        return ir;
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
        const session = activeSession;
        if (!session) return;
        activeSession = null;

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

    function play(audioCtx, durationSec) {
        stop();

        const ctx = ensureContext(audioCtx);
        if (!ctx) return;

        if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
            try { ctx.resume(); } catch (_) {}
        }

        const totalDur = (typeof durationSec === 'number' && isFinite(durationSec) && durationSec > 1.5)
            ? durationSec
            : DEFAULT_DURATION;
        const scale = totalDur / DEFAULT_DURATION;
        const S = function (t) { return t * scale; };

        const now = ctx.currentTime + 0.01;
        const sources = [];
        const nodes = [];

        function trackSource(src) { sources.push(src); return src; }
        function trackNode(node) { nodes.push(node); return node; }

        // --- Master Orchestral Bus: Warm LP -> Compressor -> Dry/Wet Hall Reverb -> Master Gain ---
        const mixBus = trackNode(ctx.createGain());
        mixBus.gain.setValueAtTime(1.0, now);

        const warmthFilter = trackNode(ctx.createBiquadFilter());
        warmthFilter.type = 'lowpass';
        warmthFilter.frequency.setValueAtTime(7400, now);
        warmthFilter.Q.setValueAtTime(0.6, now);

        const compressor = trackNode(ctx.createDynamicsCompressor());
        compressor.threshold.setValueAtTime(-14, now);
        compressor.knee.setValueAtTime(14, now);
        compressor.ratio.setValueAtTime(4, now);
        compressor.attack.setValueAtTime(0.006, now);
        compressor.release.setValueAtTime(0.16, now);

        const dryGain = trackNode(ctx.createGain());
        dryGain.gain.setValueAtTime(0.84, now);

        const wetGain = trackNode(ctx.createGain());
        wetGain.gain.setValueAtTime(0.32, now);

        const convolver = trackNode(ctx.createConvolver());
        convolver.buffer = getReverbImpulse(ctx);

        // Immediate crisp onset at t=0.0s (no sluggish fade-in) & smooth fade-out by 25.5s
        const masterGain = trackNode(ctx.createGain());
        masterGain.gain.setValueAtTime(0.0001, now);
        masterGain.gain.linearRampToValueAtTime(0.36, now + S(0.025));
        masterGain.gain.setValueAtTime(0.36, now + S(24.55));
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + totalDur);

        mixBus.connect(warmthFilter);
        warmthFilter.connect(compressor);
        compressor.connect(dryGain);
        compressor.connect(convolver);
        convolver.connect(wetGain);
        dryGain.connect(masterGain);
        wetGain.connect(masterGain);
        masterGain.connect(ctx.destination);

        const noiseBuffer = getNoiseBuffer(ctx);

        // =====================================================================
        // Instrument 1: Noble French Horn (Warm, Punchy Mid-Brass)
        // =====================================================================
        function playFrenchHorn(midi, startOffset, dur, level) {
            const t0 = now + S(startOffset);
            const d = Math.max(0.08, S(dur));
            const freq = midiToFreq(midi);
            const peak = level || 0.24;

            const filter = trackNode(ctx.createBiquadFilter());
            filter.type = 'lowpass';
            filter.Q.setValueAtTime(1.3, t0);
            filter.frequency.setValueAtTime(Math.max(420, freq * 1.4), t0);
            filter.frequency.exponentialRampToValueAtTime(Math.min(2800, freq * 3.6 + 480), t0 + Math.min(0.14, d * 0.35));
            filter.frequency.exponentialRampToValueAtTime(Math.max(460, freq * 2.1), t0 + d);

            const env = trackNode(ctx.createGain());
            const attack = Math.min(0.06, d * 0.24);
            env.gain.setValueAtTime(0.0001, t0);
            env.gain.linearRampToValueAtTime(peak, t0 + attack);
            env.gain.setValueAtTime(peak * 0.90, Math.max(t0 + attack, t0 + d * 0.72));
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.11);

            const saw = trackSource(ctx.createOscillator());
            saw.type = 'sawtooth';
            saw.frequency.setValueAtTime(freq, t0);
            saw.detune.setValueAtTime(-4, t0);

            const tri = trackSource(ctx.createOscillator());
            tri.type = 'triangle';
            tri.frequency.setValueAtTime(freq, t0);
            tri.detune.setValueAtTime(4, t0);

            saw.connect(filter);
            tri.connect(filter);
            filter.connect(env);
            env.connect(mixBus);

            saw.start(t0);
            tri.start(t0);
            saw.stop(t0 + d + 0.14);
            tri.stop(t0 + d + 0.14);
        }

        // =====================================================================
        // Instrument 2: Heroic Brass Section (Detuned Saw + Sub Triangle + Swell Filter)
        // =====================================================================
        function playBrassNote(midi, startOffset, dur, level, bright) {
            const t0 = now + S(startOffset);
            const d = Math.max(0.06, S(dur));
            const freq = midiToFreq(midi);
            const peak = level || 0.25;
            const brightness = bright || 1.0;

            const filter = trackNode(ctx.createBiquadFilter());
            filter.type = 'lowpass';
            filter.Q.setValueAtTime(1.65, t0);
            const baseCut = Math.min(3400, freq * 1.5 + 320);
            const peakCut = Math.min(4900, (freq * 4.5 + 950) * brightness);
            filter.frequency.setValueAtTime(baseCut, t0);
            filter.frequency.exponentialRampToValueAtTime(peakCut, t0 + Math.min(0.09, d * 0.28));
            filter.frequency.exponentialRampToValueAtTime(Math.max(440, peakCut * 0.64), t0 + d);

            const env = trackNode(ctx.createGain());
            const attack = Math.min(0.035, d * 0.18);
            const release = Math.min(0.18, d * 0.32);
            env.gain.setValueAtTime(0.0001, t0);
            env.gain.linearRampToValueAtTime(peak, t0 + attack);
            env.gain.setValueAtTime(peak * 0.88, Math.max(t0 + attack, t0 + d - release));
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.08);

            const detunes = [-7, 6];
            for (let i = 0; i < detunes.length; i++) {
                const osc = trackSource(ctx.createOscillator());
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(freq, t0);
                osc.detune.setValueAtTime(detunes[i], t0);
                osc.connect(filter);
                osc.start(t0);
                osc.stop(t0 + d + 0.11);

                if (d >= 0.45 && i === 0) {
                    const lfo = trackSource(ctx.createOscillator());
                    const lfoGain = trackNode(ctx.createGain());
                    lfo.frequency.setValueAtTime(5.4, t0);
                    lfoGain.gain.setValueAtTime(0.001, t0);
                    lfoGain.gain.linearRampToValueAtTime(5.2, t0 + 0.28);
                    lfo.connect(lfoGain);
                    lfoGain.connect(osc.detune);
                    lfo.start(t0);
                    lfo.stop(t0 + d + 0.11);
                }
            }

            const sub = trackSource(ctx.createOscillator());
            sub.type = 'triangle';
            sub.frequency.setValueAtTime(freq * 0.5, t0);
            const subGain = trackNode(ctx.createGain());
            subGain.gain.setValueAtTime(0.42, t0);
            sub.connect(subGain);
            subGain.connect(filter);
            sub.start(t0);
            sub.stop(t0 + d + 0.11);

            filter.connect(env);
            env.connect(mixBus);
        }

        // =====================================================================
        // Instrument 3: Driving Low Strings & Horn Ostinato
        // =====================================================================
        function playOstinatoNote(midi, startOffset, dur, level) {
            const t0 = now + S(startOffset);
            const d = Math.max(0.05, S(dur));
            const freq = midiToFreq(midi);
            const peak = level || 0.20;

            const filter = trackNode(ctx.createBiquadFilter());
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1240, t0);
            filter.frequency.exponentialRampToValueAtTime(440, t0 + d);
            filter.Q.setValueAtTime(1.1, t0);

            const env = trackNode(ctx.createGain());
            env.gain.setValueAtTime(0.0001, t0);
            env.gain.linearRampToValueAtTime(peak, t0 + 0.012);
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.04);

            const saw = trackSource(ctx.createOscillator());
            saw.type = 'sawtooth';
            saw.frequency.setValueAtTime(freq, t0);
            saw.detune.setValueAtTime(-4, t0);

            const tri = trackSource(ctx.createOscillator());
            tri.type = 'triangle';
            tri.frequency.setValueAtTime(freq, t0);
            tri.detune.setValueAtTime(4, t0);

            saw.connect(filter);
            tri.connect(filter);
            filter.connect(env);
            env.connect(mixBus);

            saw.start(t0);
            tri.start(t0);
            saw.stop(t0 + d + 0.06);
            tri.stop(t0 + d + 0.06);
        }

        // =====================================================================
        // Instrument 4: Cinematic High Strings Swell / Pad
        // =====================================================================
        function playStringSwell(midi, startOffset, dur, level) {
            const t0 = now + S(startOffset);
            const d = Math.max(0.16, S(dur));
            const freq = midiToFreq(midi);
            const peak = level || 0.11;

            const filter = trackNode(ctx.createBiquadFilter());
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1550, t0);
            filter.frequency.linearRampToValueAtTime(3100, t0 + d * 0.55);
            filter.frequency.linearRampToValueAtTime(1450, t0 + d);

            const env = trackNode(ctx.createGain());
            env.gain.setValueAtTime(0.0001, t0);
            env.gain.linearRampToValueAtTime(peak, t0 + Math.min(0.28, d * 0.30));
            env.gain.setValueAtTime(peak * 0.9, t0 + d * 0.72);
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.12);

            const detunes = [-8, 8];
            for (let i = 0; i < detunes.length; i++) {
                const osc = trackSource(ctx.createOscillator());
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(freq, t0);
                osc.detune.setValueAtTime(detunes[i], t0);
                osc.connect(filter);
                osc.start(t0);
                osc.stop(t0 + d + 0.15);
            }

            filter.connect(env);
            env.connect(mixBus);
        }

        // =====================================================================
        // Instrument 5: Timpani War Drums & Sub-Bass Impact
        // =====================================================================
        function playTimpani(midi, startOffset, level) {
            const t0 = now + S(startOffset);
            const freq = midiToFreq(midi);
            const peak = level || 0.42;

            const osc = trackSource(ctx.createOscillator());
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq * 1.55, t0);
            osc.frequency.exponentialRampToValueAtTime(freq, t0 + 0.05);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.96, t0 + 0.44);

            const harmonic = trackSource(ctx.createOscillator());
            harmonic.type = 'triangle';
            harmonic.frequency.setValueAtTime(freq * 1.5, t0);
            const hGain = trackNode(ctx.createGain());
            hGain.gain.setValueAtTime(0.24, t0);
            hGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);

            const env = trackNode(ctx.createGain());
            env.gain.setValueAtTime(0.0001, t0);
            env.gain.linearRampToValueAtTime(peak, t0 + 0.007);
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.48);

            osc.connect(env);
            harmonic.connect(hGain);
            hGain.connect(env);
            env.connect(mixBus);

            osc.start(t0);
            harmonic.start(t0);
            osc.stop(t0 + 0.52);
            harmonic.stop(t0 + 0.21);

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

        // =====================================================================
        // Instrument 6: Military Snare & Orchestral Cymbal Swell/Crash
        // =====================================================================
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
            src.stop(t0 + d + 0.05);
        }

        // =====================================================================
        // SCORE: DRIVING 143 BPM 4-ACT HEROIC SPACE-BATTLE FANFARE (0.0s -> 25.5s)
        // Quarter note = 0.42s, 8th note = 0.21s — upbeat & continuous from t=0.02s!
        // =====================================================================

        // --- ACT 1 (0.0s–3.8s): Immediate Yavin 4 Takeoff Fanfare ---
        // Crisp brass fanfare pickup + punchy timpani/snare launch cadence right at t=0.02s!
        const act1Brass = [
            // Heroic triplet launch pickup right at t=0.02s!
            [0.02, N.F4,  0.11, 0.27, 1.15],
            [0.15, N.F4,  0.11, 0.28, 1.18],
            [0.28, N.F4,  0.11, 0.29, 1.20],
            // Lift-off heroic statement
            [0.42, N.Bb4, 0.62, 0.31, 1.22], [0.42, N.D4,  0.62, 0.17, 0.92],
            [1.08, N.F5,  0.54, 0.31, 1.24], [1.08, N.Bb4, 0.54, 0.17, 0.94],
            [1.66, N.Eb5, 0.13, 0.26, 1.14],
            [1.80, N.D5,  0.13, 0.27, 1.15],
            [1.94, N.C5,  0.13, 0.28, 1.18],
            [2.08, N.Bb5, 0.54, 0.31, 1.26], [2.08, N.D5,  0.54, 0.17, 0.96],
            [2.66, N.F5,  0.42, 0.29, 1.20],
            // Climbing launch cadence into deep space
            [3.12, N.G5,  0.20, 0.28, 1.20],
            [3.34, N.A5,  0.20, 0.30, 1.24],
            [3.56, N.F5,  0.20, 0.29, 1.22]
        ];
        playFrenchHorn(N.Bb3, 0.02, 0.36, 0.24);
        playFrenchHorn(N.F3,  0.42, 0.62, 0.24);
        playFrenchHorn(N.Bb3, 1.08, 0.54, 0.25);
        playFrenchHorn(N.F4,  2.08, 0.54, 0.25);
        playFrenchHorn(N.C4,  3.12, 0.62, 0.26);
        playCymbalSwell(2.85, 0.95, 0.17, false);

        // --- ACT 2 (3.8s–18.8s — 15 full seconds!): Soaring Rebel Armada March Through Space ---
        // Phrase 2A (3.80s–8.90s): Theme A — Bold Heroic March in Bb Major
        playCymbalSwell(3.80, 1.15, 0.17, true);
        const themeA = [
            [3.80, N.Bb4, 0.56, 0.31, 1.22], [3.80, N.D4,  0.56, 0.17, 0.92],
            [4.40, N.F5,  0.52, 0.32, 1.25], [4.40, N.Bb4, 0.52, 0.17, 0.94],
            [4.96, N.Eb5, 0.13, 0.26, 1.14], [5.10, N.D5,  0.13, 0.27, 1.15], [5.24, N.C5, 0.13, 0.28, 1.18],
            [5.38, N.Bb5, 0.58, 0.32, 1.28], [5.38, N.D5,  0.58, 0.17, 0.96],
            [6.00, N.F5,  0.46, 0.29, 1.20],
            [6.50, N.Eb5, 0.13, 0.26, 1.15], [6.64, N.D5,  0.13, 0.27, 1.16], [6.78, N.C5, 0.13, 0.28, 1.18],
            [6.92, N.Bb5, 0.56, 0.32, 1.28], [6.92, N.Eb5, 0.56, 0.17, 0.96],
            [7.52, N.F5,  0.42, 0.29, 1.20],
            [7.98, N.Eb5, 0.13, 0.27, 1.16], [8.12, N.D5,  0.13, 0.27, 1.16], [8.26, N.Eb5, 0.13, 0.28, 1.18],
            [8.40, N.C5,  0.56, 0.30, 1.22], [8.40, N.F4,  0.56, 0.17, 0.94]
        ];

        // Phrase 2B (9.04s–13.76s): Theme B Bridge — Noble Modulating Space Horizon (G Minor -> Eb -> F7)
        const themeB = [
            [9.04,  N.G4,  0.36, 0.28, 1.12],
            [9.44,  N.Bb4, 0.36, 0.29, 1.15],
            [9.84,  N.D5,  0.54, 0.31, 1.22], [9.84,  N.G4,  0.54, 0.17, 0.92],
            [10.42, N.C5,  0.19, 0.27, 1.14],
            [10.63, N.Bb4, 0.19, 0.27, 1.14],
            [10.84, N.A4,  0.34, 0.28, 1.15],
            [11.22, N.G4,  0.38, 0.28, 1.14],
            [11.64, N.Eb5, 0.54, 0.32, 1.25], [11.64, N.G4,  0.54, 0.17, 0.94],
            [12.22, N.D5,  0.19, 0.28, 1.16],
            [12.43, N.C5,  0.19, 0.28, 1.18],
            [12.64, N.Bb4, 0.36, 0.29, 1.18],
            [13.04, N.C5,  0.32, 0.30, 1.20],
            [13.40, N.D5,  0.34, 0.31, 1.24]
        ];
        // French horn counter-line underneath Theme B
        playFrenchHorn(N.D4,  9.04, 0.72, 0.24);
        playFrenchHorn(N.F4,  9.84, 0.54, 0.25);
        playFrenchHorn(N.Eb4, 10.84, 0.72, 0.24);
        playFrenchHorn(N.G4,  11.64, 0.54, 0.25);
        playFrenchHorn(N.F4,  12.64, 1.04, 0.26);
        playCymbalSwell(12.80, 1.00, 0.16, false);

        // Phrase 2A' (13.80s–18.78s): Modulated Theme A' Rising in Intensity (Death Star Looms Huge!)
        playCymbalSwell(13.80, 1.20, 0.18, true);
        const themeAPrime = [
            [13.80, N.Eb5, 0.56, 0.32, 1.26], [13.80, N.G4,  0.56, 0.18, 0.96],
            [14.40, N.G5,  0.52, 0.33, 1.28], [14.40, N.C5,  0.52, 0.18, 0.96],
            [14.96, N.F5,  0.13, 0.28, 1.18], [15.10, N.Eb5, 0.13, 0.28, 1.18], [15.24, N.D5, 0.13, 0.29, 1.20],
            [15.38, N.C5,  0.50, 0.31, 1.24], [15.38, N.Eb4, 0.50, 0.18, 0.94],
            [15.92, N.G5,  0.44, 0.32, 1.26], [15.92, N.Bb4, 0.44, 0.18, 0.96],
            [16.40, N.F5,  0.36, 0.31, 1.25],
            [16.80, N.G5,  0.36, 0.32, 1.28],
            [17.20, N.Ab5, 0.38, 0.33, 1.30], [17.20, N.C5,  0.38, 0.18, 0.96],
            [17.62, N.G5,  0.36, 0.32, 1.28],
            [18.02, N.A5,  0.36, 0.34, 1.32], [18.02, N.F5,  0.36, 0.20, 1.00],
            [18.42, N.F5,  0.16, 0.31, 1.26],
            [18.60, N.A5,  0.18, 0.33, 1.30]
        ];
        playCymbalSwell(17.75, 1.05, 0.19, false);

        // --- ACT 3 (18.8s–22.5s): Space Battle Climax ---
        playCymbalSwell(18.80, 1.35, 0.20, true);
        const act3Battle = [
            [18.80, N.Bb5, 0.46, 0.34, 1.32], [18.80, N.D5,  0.46, 0.20, 1.00],
            [19.30, N.Ab5, 0.30, 0.32, 1.26], [19.30, N.C5,  0.30, 0.18, 0.96],
            [19.64, N.G5,  0.32, 0.32, 1.26], [19.64, N.Bb4, 0.32, 0.18, 0.96],
            [20.00, N.F5,  0.38, 0.33, 1.28], [20.00, N.Ab4, 0.38, 0.18, 0.96],
            [20.42, N.Eb5, 0.28, 0.31, 1.24], [20.42, N.G4,  0.28, 0.17, 0.94],
            [20.74, N.D5,  0.28, 0.31, 1.24],
            [21.06, N.Eb5, 0.28, 0.32, 1.26],
            [21.38, N.F5,  0.34, 0.33, 1.28], [21.38, N.Bb4, 0.34, 0.19, 0.98],
            [21.76, N.G5,  0.32, 0.34, 1.30], [21.76, N.C5,  0.32, 0.19, 0.98],
            [22.12, N.Ab5, 0.34, 0.34, 1.32], [22.12, N.Eb5, 0.34, 0.20, 1.00]
        ];

        // --- ACT 4 (22.5s–25.5s): Trench Dive Finale -> Triumphant Bb-Major Climax at 24.2s ---
        playCymbalSwell(22.50, 1.70, 0.21, false);
        const act4Dive = [
            // Accelerating heroic trench-dive ascent
            [22.50, N.F5,  0.20, 0.32, 1.26],
            [22.74, N.G5,  0.20, 0.33, 1.28],
            [22.98, N.A5,  0.20, 0.34, 1.30],
            [23.22, N.Bb5, 0.28, 0.35, 1.32], [23.22, N.D5,  0.28, 0.20, 1.00],
            [23.54, N.F5,  0.17, 0.33, 1.28],
            [23.74, N.G5,  0.17, 0.34, 1.30],
            [23.94, N.A5,  0.20, 0.35, 1.32],
            // Grand triumphant Bb-Major climax chord at 24.20s (smoothly fades out by 25.5s)
            [24.20, N.Bb5, 1.22, 0.35, 1.34],
            [24.20, N.F5,  1.22, 0.25, 1.14],
            [24.20, N.D5,  1.22, 0.21, 1.02],
            [24.20, N.Bb4, 1.22, 0.19, 0.94],
            [24.20, N.F4,  1.22, 0.16, 0.88]
        ];

        [act1Brass, themeA, themeB, themeAPrime, act3Battle, act4Dive].forEach(function (group) {
            for (let i = 0; i < group.length; i++) {
                const n = group[i];
                playBrassNote(n[1], n[0], n[2], n[3], n[4]);
            }
        });

        // Soaring high-string orchestral harmonic layer across all 4 acts
        playStringSwell(N.Bb4,  0.04, 3.65, 0.10);
        playStringSwell(N.F5,   3.80, 2.60, 0.10);
        playStringSwell(N.Eb5,  6.50, 2.45, 0.10);
        playStringSwell(N.D5,   9.04, 2.50, 0.10);
        playStringSwell(N.Eb5, 11.64, 2.10, 0.11);
        playStringSwell(N.G5,  13.80, 2.50, 0.11);
        playStringSwell(N.F5,  16.40, 2.35, 0.12);
        playStringSwell(N.Bb5, 18.80, 1.90, 0.12);
        playStringSwell(N.Ab5, 20.80, 1.65, 0.12);
        playStringSwell(N.F5,  22.50, 1.65, 0.12);
        playStringSwell(N.Bb5, 24.20, 1.22, 0.14);

        // Driving 143 BPM 8th-note low-string & horn ostinato (every 0.21s from t=0.02s -> 24.10s!)
        const ostAct1 = [N.Bb2, N.Bb2, N.F2, N.Bb2, N.Eb2, N.Eb2, N.F2, N.F2];
        const ostThemeA = [N.Bb2, N.Bb2, N.F2, N.Bb2, N.Eb2, N.Eb2, N.F2, N.G2, N.C2, N.C2, N.F2, N.F2];
        const ostThemeB = [N.G2, N.G2, N.D2, N.G2, N.Eb2, N.Eb2, N.Bb2, N.Eb2, N.C2, N.C2, N.F2, N.F2];
        const ostThemeAPrime = [N.C2, N.C2, N.G2, N.C2, N.Eb2, N.Eb2, N.Bb2, N.Eb2, N.F2, N.F2, N.C2, N.F2];
        const ostBattle = [N.Bb2, N.F2, N.Ab2, N.Eb2, N.G2, N.D2, N.F2, N.C2];

        let stepIdx = 0;
        for (let t = 0.02; t < 24.10; t += 0.21) {
            let pattern;
            let energy;
            if (t < 3.80) {
                pattern = ostAct1;
                energy = 0.90;
            } else if (t < 9.04) {
                pattern = ostThemeA;
                energy = 1.00;
            } else if (t < 13.80) {
                pattern = ostThemeB;
                energy = 0.96;
            } else if (t < 18.80) {
                pattern = ostThemeAPrime;
                energy = 1.08;
            } else {
                pattern = ostBattle;
                energy = 1.16;
            }
            const note = pattern[stepIdx % pattern.length];
            const accent = (stepIdx % 4 === 0) ? 0.22 : (stepIdx % 2 === 0 ? 0.17 : 0.13);
            playOstinatoNote(note, t, 0.145, accent * energy);
            stepIdx++;
        }

        // Punchy timpani & crisp military snare march/battle cadence from t=0.02s -> 24.20s!
        let beatIdx = 0;
        for (let t = 0.02; t < 24.10; t += 0.42) {
            const isBattle = t >= 18.80;
            const isIntense = t >= 13.80;
            const isAct1 = t < 3.80;

            // Timpani: punchy launch hit at t=0.02s, driving downbeats in march, every beat in battle
            if (beatIdx === 0 || beatIdx % 2 === 0 || isBattle || t >= 22.50) {
                const drumNote = (beatIdx % 4 === 0) ? N.Bb1 : (isIntense ? N.C2 : N.F2);
                const drumLvl = isBattle ? 0.45 : (isIntense ? 0.39 : (isAct1 ? 0.36 : 0.34));
                playTimpani(drumNote, t, drumLvl);
            }
            // Extra syncopated war-drum hit in Act 3 & Act 4 crescendo
            if (isBattle && (beatIdx % 2 === 1 || t >= 22.50)) {
                playTimpani(N.F2, t + 0.21, 0.35);
            }

            // Military snare march pattern right from t=0.02s!
            const snareLvl = isBattle ? 0.155 : (isIntense ? 0.13 : 0.115);
            playSnareHit(t, snareLvl);
            if (isAct1 || isBattle || beatIdx % 2 === 1) {
                playSnareHit(t + 0.21, snareLvl * 0.84);
            }
            // Crisp military 16th-note double-tap on every 4th beat (classic space-opera march feel)
            if (beatIdx % 4 === 3 || t >= 22.50) {
                playSnareHit(t + 0.315, snareLvl * 0.78);
            }
            beatIdx++;
        }

        // Grand finale impact at 24.20s
        playTimpani(N.Bb1, 24.20, 0.50);
        playCymbalSwell(24.20, 1.25, 0.21, true);

        const session = {
            ctx: ctx,
            masterGain: masterGain,
            sources: sources,
            nodes: nodes,
            cleaned: false,
            cleanupTimer: null
        };
        activeSession = session;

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
