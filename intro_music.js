/* ==========================================================================
   IntroMusic — Heroic Cinematic Space-Battle Intro Fanfare (Web Audio API)
   Pure procedural synthesis (zero external assets), synchronized to the
   9.5-second 3-act opening space battle & staggered trench-dive sequence:
     Act 1 (0.0s–3.6s): Grand Rebel fleet approach fanfare + driving war drums & ostinato
     Act 2 (3.6s–7.0s): Sweeping modulated development & brass swells as fleet splits off
     Act 3 (7.0s–9.5s): Thrilling trench-dive crescendo -> triumphant chord at 8.3s & smooth fade-out

   Public API:
     window.IntroMusic.play(audioCtx, durationSec = 9.5)
     window.IntroMusic.stop()
   ========================================================================== */
(function (global) {
    'use strict';

    const DEFAULT_DURATION = 9.5;

    // Pitch helper: MIDI note number -> Hz (A4 = 69 = 440 Hz)
    function midiToFreq(midi) {
        return 440 * Math.pow(2, (midi - 69) / 12);
    }

    // Named pitches (Bb Major / G Minor / Eb Major heroic space-opera palette)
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
        const duration = 1.85;
        const length = Math.floor(ctx.sampleRate * duration);
        ir = ctx.createBuffer(2, length, ctx.sampleRate);
        for (let ch = 0; ch < 2; ch++) {
            const data = ir.getChannelData(ch);
            let lp = 0;
            for (let i = 0; i < length; i++) {
                const t = i / length;
                const env = Math.pow(1 - t, 2.65);
                const white = (Math.random() * 2 - 1) * env;
                lp = lp * 0.72 + white * 0.28;
                data[i] = lp * 0.66;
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
            g.exponentialRampToValueAtTime(0.0001, now + 0.12);
        } catch (_) {}

        if (session.cleanupTimer) {
            clearTimeout(session.cleanupTimer);
        }
        session.cleanupTimer = setTimeout(function () {
            safeStopAndDisconnect(session);
        }, 160);
    }

    function play(audioCtx, durationSec) {
        // Stop any prior fanfare cleanly before launching a new one
        stop();

        const ctx = ensureContext(audioCtx);
        if (!ctx) return;

        if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
            try { ctx.resume(); } catch (_) {}
        }

        const totalDur = (typeof durationSec === 'number' && isFinite(durationSec) && durationSec > 1.5)
            ? durationSec
            : DEFAULT_DURATION;
        const scale = totalDur / DEFAULT_DURATION; // proportional scaling if caller overrides duration
        const S = function (t) { return t * scale; };

        const now = ctx.currentTime + 0.02;
        const sources = [];
        const nodes = [];

        function trackSource(src) { sources.push(src); return src; }
        function trackNode(node) { nodes.push(node); return node; }

        // --- Master orchestral bus: Warm LP -> Compressor -> Dry/Wet Hall Reverb -> Master Gain ---
        const mixBus = trackNode(ctx.createGain());
        mixBus.gain.setValueAtTime(1.0, now);

        const warmthFilter = trackNode(ctx.createBiquadFilter());
        warmthFilter.type = 'lowpass';
        warmthFilter.frequency.setValueAtTime(7200, now);
        warmthFilter.Q.setValueAtTime(0.6, now);

        const compressor = trackNode(ctx.createDynamicsCompressor());
        compressor.threshold.setValueAtTime(-14, now);
        compressor.knee.setValueAtTime(14, now);
        compressor.ratio.setValueAtTime(4, now);
        compressor.attack.setValueAtTime(0.008, now);
        compressor.release.setValueAtTime(0.18, now);

        const dryGain = trackNode(ctx.createGain());
        dryGain.gain.setValueAtTime(0.82, now);

        const wetGain = trackNode(ctx.createGain());
        wetGain.gain.setValueAtTime(0.32, now);

        const convolver = trackNode(ctx.createConvolver());
        convolver.buffer = getReverbImpulse(ctx);

        const masterGain = trackNode(ctx.createGain());
        // Balanced level (~0.35) so battle lasers & explosions punch through cleanly
        masterGain.gain.setValueAtTime(0.0001, now);
        masterGain.gain.linearRampToValueAtTime(0.35, now + S(0.08));
        masterGain.gain.setValueAtTime(0.35, now + S(8.38));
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
        // Instrument 1: Heroic Brass Section (Detuned Saw + Sub Triangle + Swell Filter)
        // =====================================================================
        function playBrassNote(midi, startOffset, dur, level, bright) {
            const t0 = now + S(startOffset);
            const d = Math.max(0.06, S(dur));
            const freq = midiToFreq(midi);
            const peak = level || 0.24;
            const brightness = bright || 1.0;

            const filter = trackNode(ctx.createBiquadFilter());
            filter.type = 'lowpass';
            filter.Q.setValueAtTime(1.7, t0);
            const baseCut = Math.min(3400, freq * 1.4 + 280);
            const peakCut = Math.min(4800, (freq * 4.4 + 900) * brightness);
            filter.frequency.setValueAtTime(baseCut, t0);
            filter.frequency.exponentialRampToValueAtTime(peakCut, t0 + Math.min(0.12, d * 0.32));
            filter.frequency.exponentialRampToValueAtTime(Math.max(420, peakCut * 0.62), t0 + d);

            const env = trackNode(ctx.createGain());
            const attack = Math.min(0.06, d * 0.22);
            const release = Math.min(0.20, d * 0.35);
            env.gain.setValueAtTime(0.0001, t0);
            env.gain.linearRampToValueAtTime(peak, t0 + attack);
            env.gain.setValueAtTime(peak * 0.88, Math.max(t0 + attack, t0 + d - release));
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.09);

            const detunes = [-7, 6];
            for (let i = 0; i < detunes.length; i++) {
                const osc = trackSource(ctx.createOscillator());
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(freq, t0);
                osc.detune.setValueAtTime(detunes[i], t0);
                osc.connect(filter);
                osc.start(t0);
                osc.stop(t0 + d + 0.13);

                // Subtle delayed vibrato on sustained hero notes
                if (d >= 0.45 && i === 0) {
                    const lfo = trackSource(ctx.createOscillator());
                    const lfoGain = trackNode(ctx.createGain());
                    lfo.frequency.setValueAtTime(5.3, t0);
                    lfoGain.gain.setValueAtTime(0.001, t0);
                    lfoGain.gain.linearRampToValueAtTime(5.5, t0 + 0.30);
                    lfo.connect(lfoGain);
                    lfoGain.connect(osc.detune);
                    lfo.start(t0);
                    lfo.stop(t0 + d + 0.13);
                }
            }

            // Warm fundamental triangle reinforcement
            const sub = trackSource(ctx.createOscillator());
            sub.type = 'triangle';
            sub.frequency.setValueAtTime(freq * 0.5, t0);
            const subGain = trackNode(ctx.createGain());
            subGain.gain.setValueAtTime(0.45, t0);
            sub.connect(subGain);
            subGain.connect(filter);
            sub.start(t0);
            sub.stop(t0 + d + 0.13);

            filter.connect(env);
            env.connect(mixBus);
        }

        // =====================================================================
        // Instrument 2: Driving Low Strings & French Horn Ostinato
        // =====================================================================
        function playOstinatoNote(midi, startOffset, dur, level) {
            const t0 = now + S(startOffset);
            const d = Math.max(0.05, S(dur));
            const freq = midiToFreq(midi);
            const peak = level || 0.2;

            const filter = trackNode(ctx.createBiquadFilter());
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1180, t0);
            filter.frequency.exponentialRampToValueAtTime(420, t0 + d);
            filter.Q.setValueAtTime(1.1, t0);

            const env = trackNode(ctx.createGain());
            env.gain.setValueAtTime(0.0001, t0);
            env.gain.linearRampToValueAtTime(peak, t0 + 0.016);
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.045);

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
            saw.stop(t0 + d + 0.065);
            tri.stop(t0 + d + 0.065);
        }

        // =====================================================================
        // Instrument 3: Cinematic High Strings Swell / Counterline
        // =====================================================================
        function playStringSwell(midi, startOffset, dur, level) {
            const t0 = now + S(startOffset);
            const d = Math.max(0.18, S(dur));
            const freq = midiToFreq(midi);
            const peak = level || 0.11;

            const filter = trackNode(ctx.createBiquadFilter());
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1550, t0);
            filter.frequency.linearRampToValueAtTime(2850, t0 + d * 0.58);
            filter.frequency.linearRampToValueAtTime(1400, t0 + d);

            const env = trackNode(ctx.createGain());
            env.gain.setValueAtTime(0.0001, t0);
            env.gain.linearRampToValueAtTime(peak, t0 + d * 0.34);
            env.gain.setValueAtTime(peak * 0.9, t0 + d * 0.72);
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.14);

            const detunes = [-9, 9];
            for (let i = 0; i < detunes.length; i++) {
                const osc = trackSource(ctx.createOscillator());
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(freq, t0);
                osc.detune.setValueAtTime(detunes[i], t0);
                osc.connect(filter);
                osc.start(t0);
                osc.stop(t0 + d + 0.18);
            }

            filter.connect(env);
            env.connect(mixBus);
        }

        // =====================================================================
        // Instrument 4: Timpani War Drums & Sub-Bass Impact
        // =====================================================================
        function playTimpani(midi, startOffset, level) {
            const t0 = now + S(startOffset);
            const freq = midiToFreq(midi);
            const peak = level || 0.42;

            const osc = trackSource(ctx.createOscillator());
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq * 1.55, t0);
            osc.frequency.exponentialRampToValueAtTime(freq, t0 + 0.055);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.96, t0 + 0.48);

            const harmonic = trackSource(ctx.createOscillator());
            harmonic.type = 'triangle';
            harmonic.frequency.setValueAtTime(freq * 1.5, t0);
            const hGain = trackNode(ctx.createGain());
            hGain.gain.setValueAtTime(0.24, t0);
            hGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.19);

            const env = trackNode(ctx.createGain());
            env.gain.setValueAtTime(0.0001, t0);
            env.gain.linearRampToValueAtTime(peak, t0 + 0.008);
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.54);

            osc.connect(env);
            harmonic.connect(hGain);
            hGain.connect(env);
            env.connect(mixBus);

            osc.start(t0);
            harmonic.start(t0);
            osc.stop(t0 + 0.58);
            harmonic.stop(t0 + 0.23);

            // Felt mallet transient thump
            const thump = trackSource(ctx.createBufferSource());
            thump.buffer = noiseBuffer;
            const lp = trackNode(ctx.createBiquadFilter());
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(380, t0);
            const tEnv = trackNode(ctx.createGain());
            tEnv.gain.setValueAtTime(peak * 0.35, t0);
            tEnv.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05);
            thump.connect(lp);
            lp.connect(tEnv);
            tEnv.connect(mixBus);
            thump.start(t0);
            thump.stop(t0 + 0.06);
        }

        // =====================================================================
        // Instrument 5: Military Snare Accents & Cinematic Cymbal Swell/Crash
        // =====================================================================
        function playSnareHit(startOffset, level) {
            const t0 = now + S(startOffset);
            const peak = level || 0.14;

            const src = trackSource(ctx.createBufferSource());
            src.buffer = noiseBuffer;

            const bp = trackNode(ctx.createBiquadFilter());
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(1900, t0);
            bp.Q.setValueAtTime(1.2, t0);

            const env = trackNode(ctx.createGain());
            env.gain.setValueAtTime(0.0001, t0);
            env.gain.linearRampToValueAtTime(peak, t0 + 0.004);
            env.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);

            src.connect(bp);
            bp.connect(env);
            env.connect(mixBus);
            src.start(t0);
            src.stop(t0 + 0.13);
        }

        function playCymbalSwell(startOffset, dur, peakLevel, isCrash) {
            const t0 = now + S(startOffset);
            const d = Math.max(0.25, S(dur));
            const peak = peakLevel || 0.15;

            const src = trackSource(ctx.createBufferSource());
            src.buffer = noiseBuffer;

            const hp = trackNode(ctx.createBiquadFilter());
            hp.type = 'highpass';
            hp.frequency.setValueAtTime(isCrash ? 3200 : 2300, t0);
            hp.frequency.exponentialRampToValueAtTime(isCrash ? 1750 : 5500, t0 + d);

            const env = trackNode(ctx.createGain());
            if (isCrash) {
                env.gain.setValueAtTime(0.0001, t0);
                env.gain.linearRampToValueAtTime(peak, t0 + 0.015);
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
        // SCORE: 3-ACT HEROIC SPACE-BATTLE FANFARE (0.0s -> 9.5s)
        // =====================================================================

        // --- LAYER 1: Heroic Brass Fanfare Lead & French Horn Harmony ---
        // Act 1 (0.0s–3.6s): Grand Rebel Fleet Approach Fanfare
        // Opening triplet pickup -> Soaring 5th (Bb4 -> F5)
        playBrassNote(N.F4,  0.04, 0.12, 0.21, 0.95);
        playBrassNote(N.F4,  0.17, 0.12, 0.22, 1.00);
        playBrassNote(N.F4,  0.30, 0.12, 0.24, 1.05);
        playBrassNote(N.Bb4, 0.44, 0.78, 0.30, 1.15); // Heroic tonic arrival
        playBrassNote(N.D4,  0.44, 0.78, 0.16, 0.85);
        playBrassNote(N.F5,  1.24, 0.68, 0.31, 1.25); // Soaring 5th
        playBrassNote(N.Bb4, 1.24, 0.68, 0.17, 0.90);
        // Triplet answer (Eb5-D5-C5) -> soaring Bb5 -> F5
        playBrassNote(N.Eb5, 1.94, 0.16, 0.25, 1.10);
        playBrassNote(N.D5,  2.12, 0.16, 0.26, 1.10);
        playBrassNote(N.C5,  2.30, 0.18, 0.27, 1.15);
        playBrassNote(N.Bb5, 2.50, 0.56, 0.28, 1.25);
        playBrassNote(N.D5,  2.50, 0.56, 0.17, 0.95);
        playBrassNote(N.F5,  3.10, 0.44, 0.28, 1.18);
        playBrassNote(N.C5,  3.10, 0.44, 0.16, 0.90);

        // Act 2 (3.6s–7.0s): Sweeping Modulated Development & Staggered Fleet Break-Off
        // Phrase B1 (3.6s–5.3s): Eb Major -> G Minor -> C Minor heroic sweep
        playBrassNote(N.Eb5, 3.60, 0.56, 0.29, 1.20); // Dramatic lift as wingmen start peeling off
        playBrassNote(N.G4,  3.60, 0.56, 0.18, 0.95);
        playBrassNote(N.G5,  4.20, 0.46, 0.28, 1.22);
        playBrassNote(N.Bb4, 4.20, 0.46, 0.17, 0.95);
        playBrassNote(N.F5,  4.70, 0.28, 0.26, 1.15);
        playBrassNote(N.D5,  5.00, 0.28, 0.26, 1.10);

        // Phrase B2 (5.3s–7.0s): Cm -> Ab -> Fsus4 -> F7 as Luke breaks free & banks for trench
        playBrassNote(N.Eb5, 5.32, 0.52, 0.28, 1.18);
        playBrassNote(N.C4,  5.32, 0.52, 0.18, 0.90);
        playBrassNote(N.D5,  5.88, 0.24, 0.27, 1.15);
        playBrassNote(N.C5,  6.14, 0.24, 0.28, 1.15);
        playBrassNote(N.F5,  6.40, 0.54, 0.30, 1.25); // Dominant tension horn swell
        playBrassNote(N.A4,  6.40, 0.54, 0.18, 0.95);
        playBrassNote(N.C5,  6.40, 0.54, 0.16, 0.95);

        // Act 3 (7.0s–9.5s): Thrilling Trench-Dive Crescendo -> Triumphant Chord at 8.3s & Smooth Decay
        playBrassNote(N.D5,  7.00, 0.24, 0.28, 1.20);
        playBrassNote(N.Eb5, 7.26, 0.24, 0.30, 1.24);
        playBrassNote(N.F5,  7.52, 0.24, 0.31, 1.28);
        playBrassNote(N.G5,  7.78, 0.24, 0.33, 1.32);
        playBrassNote(N.A5,  8.04, 0.24, 0.33, 1.35);
        // Triumphant Trench-Entry Resolution Chord at 8.30s (Bb Major open heroic voicing)
        playBrassNote(N.Bb5, 8.30, 1.08, 0.29, 1.30);
        playBrassNote(N.F5,  8.30, 1.08, 0.25, 1.15);
        playBrassNote(N.D5,  8.30, 1.08, 0.21, 1.00);
        playBrassNote(N.Bb3, 8.30, 1.12, 0.27, 0.85);

        // --- LAYER 2: Driving Low Strings & French Horn 8th-Note Battle Ostinato ---
        const ostinatoPattern = [
            // Act 1 (0.44s -> 3.55s): Urgent Bb Major battle pulse
            [0.44, N.Bb2, 0.18, 0.24], [0.64, N.Bb2, 0.15, 0.18], [0.84, N.F2,  0.17, 0.21], [1.04, N.Bb2, 0.15, 0.19],
            [1.24, N.Bb2, 0.18, 0.25], [1.44, N.C3,  0.15, 0.20], [1.64, N.D3,  0.17, 0.22], [1.84, N.Bb2, 0.15, 0.19],
            [2.04, N.Ab2, 0.17, 0.23], [2.24, N.Ab2, 0.15, 0.19], [2.44, N.G2,  0.18, 0.24], [2.66, N.G2,  0.15, 0.19],
            [2.86, N.D2,  0.17, 0.21], [3.06, N.F2,  0.18, 0.24], [3.26, N.F2,  0.15, 0.20], [3.44, N.G2,  0.14, 0.22],
            // Act 2 (3.60s -> 6.94s): Sweeping Eb -> Gm -> Cm -> Ab -> F driving pulse
            [3.60, N.Eb2, 0.18, 0.26], [3.80, N.Eb2, 0.15, 0.20], [4.00, N.Bb2, 0.17, 0.22], [4.20, N.Eb2, 0.18, 0.24],
            [4.40, N.G2,  0.16, 0.21], [4.60, N.G2,  0.16, 0.21], [4.80, N.D2,  0.16, 0.22], [5.00, N.G2,  0.16, 0.23],
            [5.20, N.D2,  0.12, 0.20], [5.32, N.C2,  0.18, 0.26], [5.52, N.C2,  0.15, 0.20], [5.72, N.G2,  0.16, 0.22],
            [5.92, N.Ab2, 0.18, 0.24], [6.12, N.Ab2, 0.15, 0.21], [6.32, N.F2,  0.18, 0.26], [6.54, N.F2,  0.16, 0.22],
            [6.74, N.C3,  0.18, 0.25],
            // Act 3 (7.00s -> 8.26s): Accelerating climb into trench entry
            [7.00, N.G2,  0.18, 0.25], [7.20, N.G2,  0.16, 0.22], [7.40, N.A2,  0.18, 0.26], [7.60, N.Bb2, 0.18, 0.27],
            [7.80, N.C3,  0.18, 0.28], [8.00, N.F2,  0.22, 0.30],
            // Deep cello/bass resolution pedal (8.30s -> 9.40s)
            [8.30, N.Bb1, 1.08, 0.31]
        ];
        for (let i = 0; i < ostinatoPattern.length; i++) {
            const p = ostinatoPattern[i];
            playOstinatoNote(p[1], p[0], p[2], p[3]);
        }

        // --- LAYER 3: Soaring Orchestral Strings Swells ---
        playStringSwell(N.Bb4, 0.44, 2.00, 0.10);
        playStringSwell(N.F5,  1.24, 1.80, 0.09);
        playStringSwell(N.D5,  2.50, 1.05, 0.10);
        playStringSwell(N.G5,  3.60, 1.70, 0.11);
        playStringSwell(N.Eb5, 3.60, 1.70, 0.09);
        playStringSwell(N.G5,  5.32, 1.60, 0.11);
        playStringSwell(N.C5,  5.32, 1.60, 0.09);
        playStringSwell(N.F5,  7.00, 1.25, 0.13);
        playStringSwell(N.Bb5, 8.28, 1.12, 0.12);

        // --- LAYER 4: Timpani War Drums & Military Snare / Cymbal Accents ---
        // Act 1 thunderous pulse
        playTimpani(N.Bb1, 0.02, 0.44);
        playTimpani(N.Bb1, 0.44, 0.46);
        playTimpani(N.F2,  1.24, 0.38);
        playTimpani(N.Bb1, 1.94, 0.34);
        playTimpani(N.Bb1, 2.50, 0.42);
        playTimpani(N.F2,  3.10, 0.38);
        playTimpani(N.F2,  3.36, 0.40);

        // Act 2 break-off cymbal crash + war drums
        playTimpani(N.Eb2, 3.60, 0.48);
        playCymbalSwell(3.60, 1.40, 0.15, true); // Dramatic crash as fleet starts separating
        playTimpani(N.Bb1, 4.20, 0.36);
        playTimpani(N.G1,  4.70, 0.36);
        playTimpani(N.C2,  5.32, 0.44);
        playTimpani(N.Ab1, 5.92, 0.38);
        playTimpani(N.F2,  6.40, 0.44);
        playTimpani(N.F2,  6.72, 0.42);

        // Act 3 rolling timpani crescendo into trench entry!
        const rollTimes = [7.00, 7.20, 7.38, 7.55, 7.71, 7.86, 7.99, 8.10, 8.20];
        for (let r = 0; r < rollTimes.length; r++) {
            const amp = 0.24 + (r / rollTimes.length) * 0.24;
            playTimpani(r % 2 === 0 ? N.F2 : N.Bb1, rollTimes[r], amp);
        }
        // Final heroic timpani + cymbal climax at 8.30s
        playTimpani(N.Bb1, 8.30, 0.52);
        playCymbalSwell(7.05, 1.28, 0.16, false); // Rising swell into 8.30s
        playCymbalSwell(8.30, 1.15, 0.17, true);  // Climax crash fading cleanly by 9.5s

        // Crisp military snare accents driving the Rebel attack
        const snareHits = [
            [0.04, 0.11], [0.17, 0.12], [0.30, 0.14], [0.44, 0.16],
            [1.04, 0.10], [1.24, 0.14], [1.94, 0.11], [2.12, 0.12], [2.30, 0.14], [2.50, 0.16],
            [3.10, 0.13], [3.36, 0.15], [3.60, 0.16], [4.20, 0.12], [4.70, 0.12], [5.00, 0.13],
            [5.32, 0.15], [5.88, 0.12], [6.14, 0.13], [6.40, 0.16], [6.72, 0.15],
            [7.26, 0.13], [7.52, 0.15], [7.78, 0.16], [8.04, 0.17], [8.30, 0.18]
        ];
        for (let s = 0; s < snareHits.length; s++) {
            playSnareHit(snareHits[s][0], snareHits[s][1]);
        }

        const session = {
            ctx: ctx,
            masterGain: masterGain,
            sources: sources,
            nodes: nodes,
            cleaned: false,
            cleanupTimer: null
        };
        activeSession = session;

        // Auto-cleanup after fanfare + reverb tail finishes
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
