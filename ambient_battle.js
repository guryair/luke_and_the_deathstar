// ============================================================================
// Ambient Distant Space Battle (Sky Above the Death Star Trench)
// Subtle distant dogfight silhouettes, soft laser streaks, distant flak puffs,
// and low-volume muffled battle audio strictly ABOVE the trench rim (y >= 30)
// so it enhances immersion without distracting from trench gameplay.
// Exposes global `window.AmbientBattle`.
// ============================================================================
(function (global) {
    'use strict';

    const SKY_MIN_Y = 30;
    const SKY_MAX_Y = 95;
    const SKY_MAX_X = 120;
    const SKY_MIN_Z = -320;
    const SKY_MAX_Z = -80;

    const MAX_BOLTS = 16;
    const MAX_BURSTS = 8;

    let _scene = null;
    let _fireGlowTex = null;
    let _ambientGroup = null;
    let _initialized = false;
    let _active = false;

    let _ships = [];
    let _bolts = [];
    let _bursts = [];

    // Shared geometries/materials for 60fps low overhead
    let _boltGeo = null;
    let _rebelBodyGeo = null;
    let _rebelWingGeo = null;
    let _tiePodGeo = null;
    let _tieWingGeo = null;
    let _shipDarkMat = null;
    let _shipLightMat = null;

    // Spawn timers (in seconds)
    let _nextLaserIn = 0.7;
    let _nextBurstIn = 2.6;
    let _nextAudioIn = 1.4;
    let _elapsed = 0;

    // Web Audio state (never closes external AudioContext)
    let _audioCtx = null;
    let _masterGain = null;
    let _noiseBuffer = null;
    let _activeAudioNodes = new Set();

    function randRange(min, max) {
        return min + Math.random() * (max - min);
    }

    function createFallbackGlowTexture() {
        if (typeof document === 'undefined') return null;
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.35, 'rgba(255,220,160,0.65)');
        grad.addColorStop(1, 'rgba(255,120,40,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 64, 64);
        const tex = new THREE.CanvasTexture(canvas);
        tex.needsUpdate = true;
        return tex;
    }

    function buildDistantShip(isRebel, index) {
        const root = new THREE.Group();

        if (isRebel) {
            // Tiny distant X-Wing cross-wing silhouette
            const body = new THREE.Mesh(_rebelBodyGeo, _shipLightMat);
            root.add(body);

            const wingA = new THREE.Mesh(_rebelWingGeo, _shipLightMat);
            wingA.rotation.z = 0.32;
            root.add(wingA);

            const wingB = new THREE.Mesh(_rebelWingGeo, _shipLightMat);
            wingB.rotation.z = -0.32;
            root.add(wingB);

            // Subtle pink-orange thruster glint
            const glintMat = new THREE.SpriteMaterial({
                map: _fireGlowTex,
                color: 0xff8a65,
                transparent: true,
                opacity: 0.46,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });
            const glint = new THREE.Sprite(glintMat);
            glint.scale.set(2.4, 2.4, 1);
            glint.position.set(0, 0, 1.3);
            root.add(glint);
        } else {
            // Tiny distant TIE Fighter H-silhouette
            const pod = new THREE.Mesh(_tiePodGeo, _shipDarkMat);
            root.add(pod);

            const leftWing = new THREE.Mesh(_tieWingGeo, _shipDarkMat);
            leftWing.position.x = -1.25;
            root.add(leftWing);

            const rightWing = new THREE.Mesh(_tieWingGeo, _shipDarkMat);
            rightWing.position.x = 1.25;
            root.add(rightWing);

            // Very faint pale-cyan engine dot
            const glintMat = new THREE.SpriteMaterial({
                map: _fireGlowTex,
                color: 0x80deea,
                transparent: true,
                opacity: 0.34,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });
            const glint = new THREE.Sprite(glintMat);
            glint.scale.set(1.7, 1.7, 1);
            glint.position.set(0, 0, 0.9);
            root.add(glint);
        }

        // Smooth upper-sky orbital/pursuit trajectory strictly within y: [36..88]
        const baseY = 40 + (index % 4) * 12 + randRange(-2, 4);
        const baseZ = -115 - (index % 4) * 48 + randRange(-15, 15);
        const centerX = ((index % 2 === 0 ? -1 : 1) * (22 + (index % 3) * 20));
        const radiusX = randRange(36, 68);
        const radiusY = randRange(4.5, 10.5);
        const radiusZ = randRange(22, 44);
        const speed = randRange(0.24, 0.42) * (index % 2 === 0 ? 1 : -1);
        const phase = index * 1.17 + randRange(0, 1.5);

        const shipData = {
            mesh: root,
            isRebel: isRebel,
            centerX: centerX,
            baseY: baseY,
            baseZ: baseZ,
            radiusX: radiusX,
            radiusY: radiusY,
            radiusZ: radiusZ,
            speed: speed,
            phase: phase,
            prevPos: new THREE.Vector3(centerX, baseY, baseZ)
        };

        updateShipTransform(shipData, 0);
        return shipData;
    }

    function updateShipTransform(ship, t) {
        const a = t * ship.speed + ship.phase;
        let x = ship.centerX + Math.sin(a) * ship.radiusX;
        let y = ship.baseY + Math.sin(a * 1.6 + 0.7) * ship.radiusY;
        let z = ship.baseZ + Math.cos(a * 0.85) * ship.radiusZ;

        // Hard clamp strictly into the upper sky box above the trench
        x = Math.max(-SKY_MAX_X, Math.min(SKY_MAX_X, x));
        y = Math.max(SKY_MIN_Y + 4, Math.min(SKY_MAX_Y - 4, y));
        z = Math.max(SKY_MIN_Z + 10, Math.min(SKY_MAX_Z - 10, z));

        const prev = ship.prevPos;
        const dx = x - prev.x;
        const dy = y - prev.y;
        const dz = z - prev.z;

        ship.mesh.position.set(x, y, z);

        if (dx * dx + dy * dy + dz * dz > 1e-6) {
            ship.mesh.lookAt(x + dx * 6, y + dy * 6, z + dz * 6);
            // Subtle natural banking roll
            ship.mesh.rotation.z += Math.max(-0.55, Math.min(0.55, -dx * 0.6));
        }

        prev.set(x, y, z);
    }

    function spawnDistantLaser() {
        if (!_ambientGroup || _bolts.length >= MAX_BOLTS) return;

        // 72% dogfight exchange between distant sky ships, 28% distant surface flak rising from outer rim
        const fromSurfaceRim = Math.random() < 0.28;
        const start = new THREE.Vector3();
        const target = new THREE.Vector3();
        let colorHex;

        if (fromSurfaceRim) {
            const side = Math.random() < 0.5 ? -1 : 1;
            start.set(
                side * randRange(34, 108),
                SKY_MIN_Y + randRange(0.5, 4.0),
                randRange(-285, -95)
            );
            target.set(
                start.x + randRange(-55, 55),
                randRange(62, SKY_MAX_Y - 2),
                start.z + randRange(-45, 35)
            );
            // Imperial turbolaser flak (soft green or warm orange)
            colorHex = Math.random() < 0.7 ? 0x69f0ae : 0xff9e40;
        } else {
            const shooters = _ships;
            const shooter = shooters[Math.floor(Math.random() * shooters.length)];
            if (!shooter) return;

            start.copy(shooter.mesh.position);
            // Aim loosely toward an opposing ship or across the upper sky
            const opponents = shooters.filter(s => s.isRebel !== shooter.isRebel);
            const opp = opponents.length ? opponents[Math.floor(Math.random() * opponents.length)] : null;
            if (opp) {
                target.copy(opp.mesh.position);
                target.x += randRange(-14, 14);
                target.y = Math.max(SKY_MIN_Y + 3, Math.min(SKY_MAX_Y - 3, target.y + randRange(-6, 8)));
                target.z += randRange(-14, 14);
            } else {
                target.set(
                    randRange(-SKY_MAX_X, SKY_MAX_X),
                    randRange(SKY_MIN_Y + 6, SKY_MAX_Y - 4),
                    randRange(SKY_MIN_Z, SKY_MAX_Z)
                );
            }

            if (shooter.isRebel) {
                // Friendly Rebel distant shots (soft red / warm crimson-green variety)
                colorHex = Math.random() < 0.72 ? 0xff5252 : 0x69f0ae;
            } else {
                // Enemy distant shots (soft green / orange-red)
                colorHex = Math.random() < 0.65 ? 0x69f0ae : 0xff7043;
            }
        }

        const dir = target.clone().sub(start);
        if (dir.lengthSq() < 16) return;
        dir.normalize();

        // Keep bolts moving horizontally or upward if near the lower sky boundary so they never dip into the trench
        if (start.y < SKY_MIN_Y + 8 && dir.y < 0) {
            dir.y = Math.abs(dir.y) * 0.4;
            dir.normalize();
        }

        const baseOpacity = randRange(0.45, 0.58);
        const mat = new THREE.MeshBasicMaterial({
            color: colorHex,
            transparent: true,
            opacity: baseOpacity,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        const mesh = new THREE.Mesh(_boltGeo, mat);
        mesh.position.copy(start);

        // CylinderGeometry is Y-aligned; orient its local +Y along travel dir
        const upAxis = new THREE.Vector3(0, 1, 0);
        mesh.quaternion.setFromUnitVectors(upAxis, dir);

        const lengthScale = randRange(0.85, 1.45);
        mesh.scale.set(1, lengthScale, 1);

        _ambientGroup.add(mesh);
        _bolts.push({
            mesh: mesh,
            mat: mat,
            vel: dir.multiplyScalar(randRange(115, 175)),
            age: 0,
            maxAge: randRange(0.65, 1.15),
            baseOpacity: baseOpacity
        });
    }

    function spawnDistantBurst() {
        if (!_ambientGroup || _bursts.length >= MAX_BURSTS) return;

        // Place near a random distant ship or open upper-sky sector
        let bx, by, bz;
        if (_ships.length && Math.random() < 0.65) {
            const ref = _ships[Math.floor(Math.random() * _ships.length)].mesh.position;
            bx = ref.x + randRange(-16, 16);
            by = ref.y + randRange(-4, 8);
            bz = ref.z + randRange(-16, 16);
        } else {
            bx = randRange(-105, 105);
            by = randRange(36, 86);
            bz = randRange(-295, -105);
        }

        // Strict sky clamp
        bx = Math.max(-SKY_MAX_X, Math.min(SKY_MAX_X, bx));
        by = Math.max(SKY_MIN_Y + 4, Math.min(SKY_MAX_Y - 4, by));
        bz = Math.max(SKY_MIN_Z + 10, Math.min(SKY_MAX_Z - 10, bz));

        const isWarm = Math.random() < 0.78;
        const baseOpacity = 0.42;
        const mat = new THREE.SpriteMaterial({
            map: _fireGlowTex,
            color: isWarm ? 0xffab40 : 0xffe082,
            transparent: true,
            opacity: baseOpacity,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        const sprite = new THREE.Sprite(mat);
        sprite.position.set(bx, by, bz);
        const startScale = randRange(3.2, 5.5);
        sprite.scale.set(startScale, startScale, 1);

        _ambientGroup.add(sprite);
        _bursts.push({
            sprite: sprite,
            mat: mat,
            age: 0,
            maxAge: randRange(0.45, 0.75),
            startScale: startScale,
            endScale: startScale * randRange(2.1, 2.9),
            baseOpacity: baseOpacity
        });
    }

    // --- Subtle Muffled Distant Battle Audio (Web Audio API) ---
    function ensureAudioChain(audioCtx) {
        if (!audioCtx) return false;
        if (_audioCtx !== audioCtx) {
            _audioCtx = audioCtx;
            _masterGain = null;
            _noiseBuffer = null;
        }
        if (!_masterGain) {
            _masterGain = _audioCtx.createGain();
            _masterGain.gain.value = 1.0;
            _masterGain.connect(_audioCtx.destination);
        }
        if (!_noiseBuffer) {
            const len = Math.floor(_audioCtx.sampleRate * 0.8);
            const buf = _audioCtx.createBuffer(1, len, _audioCtx.sampleRate);
            const ch = buf.getChannelData(0);
            for (let i = 0; i < len; i++) {
                ch[i] = Math.random() * 2 - 1;
            }
            _noiseBuffer = buf;
        }
        return _audioCtx.state === 'running';
    }

    function trackNode(node) {
        _activeAudioNodes.add(node);
        node.onended = function () {
            _activeAudioNodes.delete(node);
            try { node.disconnect(); } catch (_) {}
        };
    }

    function playDistantBattleCue() {
        if (!_active || !_audioCtx || _audioCtx.state !== 'running' || !_masterGain) return;

        const now = _audioCtx.currentTime;
        const isRumble = Math.random() < 0.3;

        // Optional gentle stereo placement so battle feels wide around the upper sky
        let outNode = _masterGain;
        let panner = null;
        if (typeof _audioCtx.createStereoPanner === 'function') {
            panner = _audioCtx.createStereoPanner();
            panner.pan.value = randRange(-0.75, 0.75);
            panner.connect(_masterGain);
            outNode = panner;
        }

        if (isRumble && _noiseBuffer) {
            // Very soft, muffled distant flak / hull explosion rumble
            const src = _audioCtx.createBufferSource();
            src.buffer = _noiseBuffer;

            const filter = _audioCtx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(randRange(480, 680), now);
            filter.frequency.exponentialRampToValueAtTime(110, now + 0.58);

            const gain = _audioCtx.createGain();
            const peak = randRange(0.024, 0.038);
            gain.gain.setValueAtTime(0.0005, now);
            gain.gain.linearRampToValueAtTime(peak, now + 0.045);
            gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.62);

            src.connect(filter);
            filter.connect(gain);
            gain.connect(outNode);

            trackNode(src);
            src.start(now);
            src.stop(now + 0.64);
        } else {
            // 1–2 very soft, muffled distant laser shots (550–850Hz low-pass, gain 0.02–0.038)
            const shots = Math.random() < 0.45 ? 2 : 1;
            for (let i = 0; i < shots; i++) {
                const t0 = now + i * randRange(0.11, 0.2);
                const dur = randRange(0.11, 0.17);
                const osc = _audioCtx.createOscillator();
                osc.type = Math.random() < 0.5 ? 'sawtooth' : 'triangle';

                const fStart = randRange(520, 820);
                const fEnd = randRange(150, 260);
                osc.frequency.setValueAtTime(fStart, t0);
                osc.frequency.exponentialRampToValueAtTime(fEnd, t0 + dur);

                const filter = _audioCtx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.value = randRange(550, 850);

                const gain = _audioCtx.createGain();
                const peak = randRange(0.02, 0.036);
                gain.gain.setValueAtTime(0.0005, t0);
                gain.gain.linearRampToValueAtTime(peak, t0 + 0.014);
                gain.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);

                osc.connect(filter);
                filter.connect(gain);
                gain.connect(outNode);

                trackNode(osc);
                osc.start(t0);
                osc.stop(t0 + dur + 0.01);
            }
        }
    }

    function clearTransientEffects() {
        if (_ambientGroup) {
            for (let i = 0; i < _bolts.length; i++) {
                _ambientGroup.remove(_bolts[i].mesh);
                _bolts[i].mat.dispose();
            }
            for (let i = 0; i < _bursts.length; i++) {
                _ambientGroup.remove(_bursts[i].sprite);
                _bursts[i].mat.dispose();
            }
        }
        _bolts.length = 0;
        _bursts.length = 0;
    }

    function stopAudioNodes() {
        _activeAudioNodes.forEach(node => {
            try { node.stop(); } catch (_) {}
            try { node.disconnect(); } catch (_) {}
        });
        _activeAudioNodes.clear();
    }

    /**
     * Initializes the ambient distant battle group high above the trench rim (initially hidden).
     */
    function init(opts) {
        const o = opts || {};
        if (!o.scene) return;

        // Clean up prior group if re-initialized
        if (_initialized && _ambientGroup && _scene) {
            stop();
            _scene.remove(_ambientGroup);
            _ships.length = 0;
        }

        _scene = o.scene;
        _fireGlowTex = o.fireGlowTex || createFallbackGlowTexture();

        // Shared lightweight geometries & materials
        if (!_boltGeo) {
            _boltGeo = new THREE.CylinderGeometry(0.18, 0.18, 10.5, 5);
            _rebelBodyGeo = new THREE.BoxGeometry(0.55, 0.45, 2.4);
            _rebelWingGeo = new THREE.BoxGeometry(2.9, 0.14, 0.65);
            _tiePodGeo = new THREE.SphereGeometry(0.55, 6, 6);
            _tieWingGeo = new THREE.BoxGeometry(0.14, 2.2, 1.8);
            _shipDarkMat = new THREE.MeshBasicMaterial({ color: 0x3b4d63 });
            _shipLightMat = new THREE.MeshBasicMaterial({ color: 0x6a7d94 });
        }

        _ambientGroup = new THREE.Group();
        _ambientGroup.name = 'ambientSkyBattle';
        _ambientGroup.visible = false;

        // 7 tiny distant dogfighting silhouettes (4 Rebel, 3 Imperial) strictly above y = 30
        _ships = [];
        for (let i = 0; i < 7; i++) {
            const isRebel = i < 4;
            const ship = buildDistantShip(isRebel, i);
            _ships.push(ship);
            _ambientGroup.add(ship.mesh);
        }

        _scene.add(_ambientGroup);
        _initialized = true;
        _active = false;
    }

    /**
     * Shows the upper-sky battle and starts subtle distant laser streaks & muffled battle audio.
     */
    function start(audioCtx) {
        if (!_initialized || !_ambientGroup) return;
        _active = true;
        _ambientGroup.visible = true;

        if (audioCtx) {
            ensureAudioChain(audioCtx);
        }
        if (_masterGain && _audioCtx) {
            _masterGain.gain.cancelScheduledValues(_audioCtx.currentTime);
            _masterGain.gain.setValueAtTime(1.0, _audioCtx.currentTime);
        }

        _nextLaserIn = randRange(0.45, 0.9);
        _nextBurstIn = randRange(1.8, 3.2);
        _nextAudioIn = randRange(0.9, 1.8);
    }

    /**
     * Advances distant sky silhouettes, laser streaks, flak puffs, and muffled audio cues.
     */
    function update(dt, now) {
        if (!_active || !_initialized || !_ambientGroup) return;

        const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
        _elapsed += safeDt;

        // 1. Glide distant ship silhouettes across the upper sky
        for (let i = 0; i < _ships.length; i++) {
            updateShipTransform(_ships[i], _elapsed);
        }

        // 2. Spawn subtle distant laser streaks (~0.6–1.3s)
        _nextLaserIn -= safeDt;
        if (_nextLaserIn <= 0) {
            spawnDistantLaser();
            _nextLaserIn = randRange(0.6, 1.3);
        }

        // 3. Spawn small distant flak/muzzle bursts (~2.5–4.5s)
        _nextBurstIn -= safeDt;
        if (_nextBurstIn <= 0) {
            spawnDistantBurst();
            _nextBurstIn = randRange(2.5, 4.5);
        }

        // 4. Play very soft muffled distant battle audio (~1.2–2.8s)
        _nextAudioIn -= safeDt;
        if (_nextAudioIn <= 0) {
            playDistantBattleCue();
            _nextAudioIn = randRange(1.2, 2.8);
        }

        // 5. Update active distant laser streaks
        for (let i = _bolts.length - 1; i >= 0; i--) {
            const b = _bolts[i];
            b.age += safeDt;
            b.mesh.position.addScaledVector(b.vel, safeDt);

            const lifeRatio = b.age / b.maxAge;
            const outOfSky = b.mesh.position.y < SKY_MIN_Y - 1 || b.mesh.position.y > SKY_MAX_Y + 25;
            if (lifeRatio >= 1 || outOfSky) {
                _ambientGroup.remove(b.mesh);
                b.mat.dispose();
                _bolts.splice(i, 1);
            } else if (lifeRatio > 0.65) {
                const fade = 1 - (lifeRatio - 0.65) / 0.35;
                b.mat.opacity = b.baseOpacity * fade;
            }
        }

        // 6. Update active distant flak bursts
        for (let i = _bursts.length - 1; i >= 0; i--) {
            const f = _bursts[i];
            f.age += safeDt;
            const t = f.age / f.maxAge;
            if (t >= 1) {
                _ambientGroup.remove(f.sprite);
                f.mat.dispose();
                _bursts.splice(i, 1);
            } else {
                const s = f.startScale + (f.endScale - f.startScale) * t;
                f.sprite.scale.set(s, s, 1);
                f.mat.opacity = f.baseOpacity * (1 - t);
            }
        }
    }

    /**
     * Hides ambient battle, cleans up active bolts/flashes, and stops distant audio cleanly.
     */
    function stop() {
        _active = false;
        if (_ambientGroup) {
            _ambientGroup.visible = false;
        }
        clearTransientEffects();
        stopAudioNodes();
    }

    global.AmbientBattle = {
        init: init,
        start: start,
        update: update,
        stop: stop,
        isActive: function () { return _active; }
    };
})(typeof window !== 'undefined' ? window : globalThis);
