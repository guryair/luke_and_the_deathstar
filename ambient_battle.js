// ============================================================================
// Ambient Distant Space Battle (Sky Above the Death Star Trench)
// Real 3D Rebel X-Wing starfighters & Imperial TIE Fighters dogfighting along
// smooth banked curving arcs strictly ABOVE the trench rim (y = +30 to +82),
// with distant red/green laser exchanges, soft flak puffs, and subtle muffled
// battle audio. Exposes global `window.AmbientBattle`.
// ============================================================================
(function (global) {
    'use strict';

    const SKY_MIN_Y = 30;
    const SKY_MAX_Y = 82;
    const SKY_MAX_X = 95;
    const SKY_MIN_Z = -260;
    const SKY_MAX_Z = -75;

    const MAX_BOLTS = 18;
    const MAX_BURSTS = 8;

    // Rebel Squadron markings (Red, Gold, Blue, Crimson)
    const REBEL_STRIPES = [0xb82824, 0xd4a024, 0x2a6fb8, 0xc83a24];

    // Exact local exhaust nozzle offsets matching buildSingleXWingMesh() in game.js
    const XWING_NOZZLE_OFFSETS = [
        { x: -1.35, y:  0.23, z: 2.66 },
        { x:  1.35, y:  0.23, z: 2.66 },
        { x: -1.35, y: -0.23, z: 2.66 },
        { x:  1.35, y: -0.23, z: 2.66 }
    ];

    // Twin rear ion thruster offsets for createMovieTIEFighter(1) (front is +Z, rear is -Z)
    const TIE_ENGINE_OFFSETS = [
        { x: -0.32, y: 0.02, z: -1.38 },
        { x:  0.32, y: 0.02, z: -1.38 }
    ];

    // 4 smooth, bounded dogfight routes (2 real Rebel X-Wings + 2 real Imperial TIE Fighters for silky 60fps!)
    const DOGFIGHT_ROUTES = [
        // --- 2 Rebel X-Wings ---
        {
            isRebel: true,
            stripeHex: REBEL_STRIPES[0], // Red Squadron — foreground-mid trench sweep (evading TIE #2)
            scale: 0.92,
            cx: 0, cy: 43, cz: -120,
            rx: 64, rx2: 10, phiX: 0.4,
            ry: 8.5, freqY: 1.5, phiY: 0.3,
            rz: 34, freqZ: 1, phiZ: 0,
            speed: 0.44, phase: 0.55,
            bankGain: 0.075, maxBank: 1.05
        },
        {
            isRebel: true,
            stripeHex: REBEL_STRIPES[1], // Gold Squadron — sweeping figure-8 chasing TIE #3
            scale: 0.88,
            cx: -2, cy: 54.5, cz: -161,
            rx: 72, rx2: 0, phiX: 0,
            ry: 10.0, freqY: 1, phiY: 0.65,
            rz: 33, freqZ: 2, phiZ: -Math.PI / 2,
            speed: -0.38, phase: 2.48,
            bankGain: 0.070, maxBank: 1.08
        },

        // --- 2 Imperial TIE Fighters ---
        {
            isRebel: false, // TIE #2 — tight pursuit behind Red X-Wing #0
            scale: 0.90,
            cx: 2, cy: 44.5, cz: -123,
            rx: 62, rx2: 9, phiX: 0.55,
            ry: 8.0, freqY: 1.5, phiY: 0.15,
            rz: 33, freqZ: 1, phiZ: 0,
            speed: 0.44, phase: 0.12,
            bankGain: 0.080, maxBank: 1.10
        },
        {
            isRebel: false, // TIE #3 — evasive figure-8 hunted by Gold X-Wing #1
            scale: 0.86,
            cx: -4, cy: 56, cz: -158,
            rx: 74, rx2: 0, phiX: 0,
            ry: 10.5, freqY: 1, phiY: 0.8,
            rz: 34, freqZ: 2, phiZ: -Math.PI / 2,
            speed: -0.38, phase: 2.1,
            bankGain: 0.074, maxBank: 1.10
        }
    ];

    let _scene = null;
    let _fireGlowTex = null;
    let _buildXWing = null;
    let _createTIEFighter = null;
    let _ambientGroup = null;
    let _initialized = false;
    let _active = false;

    let _ships = [];
    let _bolts = [];
    let _bursts = [];

    // Shared geometries/materials for 60fps low overhead
    let _boltGeo = null;
    let _upAxis = null;
    let _worldUp = null;
    let _tmpPos = null;
    let _tmpVel = null;
    let _tmpAcc = null;
    let _tmpFwd = null;
    let _tmpRight = null;
    let _tmpUp0 = null;
    let _tmpBankUp = null;
    let _tmpTarget = null;
    let _tmpToOpp = null;
    let _tmpMuzzle = null;

    // Fallback shared assets (only allocated if buildXWing / createTIEFighter omitted)
    let _fbAssets = null;

    // Spawn timers (in seconds)
    let _nextLaserIn = 0.65;
    let _nextBurstIn = 2.4;
    let _nextAudioIn = 1.3;
    let _elapsed = 0;

    // Web Audio state (never closes external AudioContext)
    let _audioCtx = null;
    let _masterGain = null;
    let _noiseBuffer = null;
    let _activeAudioNodes = new Set();

    function randRange(min, max) {
        return min + Math.random() * (max - min);
    }

    function clamp(v, lo, hi) {
        return v < lo ? lo : (v > hi ? hi : v);
    }

    function ensureScratchVectors() {
        if (_upAxis) return;
        _upAxis = new THREE.Vector3(0, 1, 0);
        _worldUp = new THREE.Vector3(0, 1, 0);
        _tmpPos = new THREE.Vector3();
        _tmpVel = new THREE.Vector3();
        _tmpAcc = new THREE.Vector3();
        _tmpFwd = new THREE.Vector3();
        _tmpRight = new THREE.Vector3();
        _tmpUp0 = new THREE.Vector3();
        _tmpBankUp = new THREE.Vector3();
        _tmpTarget = new THREE.Vector3();
        _tmpToOpp = new THREE.Vector3();
        _tmpMuzzle = new THREE.Vector3();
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

    function ensureFallbackAssets() {
        if (_fbAssets) return _fbAssets;
        const noseGeo = new THREE.CylinderGeometry(0.24, 0.72, 6.8, 6);
        noseGeo.rotateX(Math.PI / 2);
        const engineGeo = new THREE.CylinderGeometry(0.42, 0.38, 2.2, 10);
        engineGeo.rotateX(Math.PI / 2);
        const cannonGeo = new THREE.CylinderGeometry(0.06, 0.09, 3.6, 8);
        cannonGeo.rotateX(Math.PI / 2);
        const tieWingGeo = new THREE.CylinderGeometry(3.1, 3.1, 0.16, 6);
        tieWingGeo.rotateZ(Math.PI / 2);
        const tieStrutGeo = new THREE.CylinderGeometry(0.24, 0.26, 5.2, 8);
        tieStrutGeo.rotateZ(Math.PI / 2);

        _fbAssets = {
            xHullMat: new THREE.MeshStandardMaterial({ color: 0xe2e0d8, roughness: 0.6, metalness: 0.32 }),
            xDarkMat: new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.55, metalness: 0.65 }),
            xCanopyMat: new THREE.MeshStandardMaterial({ color: 0x101824, roughness: 0.18, metalness: 0.82 }),
            xRearGeo: new THREE.BoxGeometry(1.4, 0.94, 2.6),
            xNoseGeo: noseGeo,
            xWingGeo: new THREE.BoxGeometry(3.5, 0.11, 1.6),
            xMarkGeo: new THREE.BoxGeometry(1.1, 0.13, 0.5),
            xEngineGeo: engineGeo,
            xCannonGeo: cannonGeo,
            tieHullMat: new THREE.MeshStandardMaterial({ color: 0x90a4b8, roughness: 0.45, metalness: 0.48 }),
            tiePanelMat: new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.7, metalness: 0.35 }),
            tieGlassMat: new THREE.MeshBasicMaterial({ color: 0x090c11 }),
            tiePodGeo: new THREE.SphereGeometry(1.3, 14, 12),
            tieGlassGeo: new THREE.CircleGeometry(0.78, 8),
            tieWingGeo: tieWingGeo,
            tieStrutGeo: tieStrutGeo
        };
        return _fbAssets;
    }

    // Fallback X-Wing oriented identically to buildSingleXWingMesh (nose along -Z)
    function buildFallbackXWing(stripeHex) {
        const a = ensureFallbackAssets();
        const grp = new THREE.Group();
        const stripeMat = new THREE.MeshStandardMaterial({ color: stripeHex || 0xb82824, roughness: 0.58, metalness: 0.2 });

        const rear = new THREE.Mesh(a.xRearGeo, a.xHullMat);
        rear.position.set(0, -0.05, 0.8);
        grp.add(rear);

        const nose = new THREE.Mesh(a.xNoseGeo, a.xHullMat);
        nose.position.set(0, -0.1, -3.7);
        grp.add(nose);

        const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 2.0), a.xCanopyMat);
        canopy.position.set(0, 0.42, -0.45);
        grp.add(canopy);

        const wings = [
            { side: -1, vSign:  1, angle:  0.28 },
            { side:  1, vSign:  1, angle: -0.28 },
            { side: -1, vSign: -1, angle: -0.28 },
            { side:  1, vSign: -1, angle:  0.28 }
        ];
        for (let i = 0; i < wings.length; i++) {
            const w = wings[i];
            const pivot = new THREE.Group();
            pivot.position.set(w.side * 0.58, w.vSign * 0.2, 0.75);
            pivot.rotation.z = w.angle;

            const blade = new THREE.Mesh(a.xWingGeo, a.xHullMat);
            blade.position.set(w.side * 1.75, 0, 0);
            pivot.add(blade);

            const mark = new THREE.Mesh(a.xMarkGeo, stripeMat);
            mark.position.set(w.side * 2.25, 0, 0.2);
            pivot.add(mark);

            const eng = new THREE.Mesh(a.xEngineGeo, a.xDarkMat);
            eng.position.set(w.side * 0.74, w.vSign * 0.24, 0.1);
            pivot.add(eng);

            const gun = new THREE.Mesh(a.xCannonGeo, a.xDarkMat);
            gun.position.set(w.side * 3.5, 0, -2.4);
            pivot.add(gun);

            grp.add(pivot);
        }
        return grp;
    }

    // Fallback TIE Fighter oriented identically to createMovieTIEFighter (front along +Z)
    function buildFallbackTIEFighter() {
        const a = ensureFallbackAssets();
        const grp = new THREE.Group();

        const pod = new THREE.Mesh(a.tiePodGeo, a.tieHullMat);
        grp.add(pod);

        const glass = new THREE.Mesh(a.tieGlassGeo, a.tieGlassMat);
        glass.position.set(0, 0, 1.32);
        grp.add(glass);

        const strut = new THREE.Mesh(a.tieStrutGeo, a.tieHullMat);
        grp.add(strut);

        const leftWing = new THREE.Mesh(a.tieWingGeo, a.tiePanelMat);
        leftWing.position.x = -2.65;
        grp.add(leftWing);

        const rightWing = new THREE.Mesh(a.tieWingGeo, a.tiePanelMat);
        rightWing.position.x = 2.65;
        grp.add(rightWing);

        return grp;
    }

    function attachThrusterGlints(model, offsets, colorHex, baseScale, baseOpacity) {
        const thrusters = [];
        for (let i = 0; i < offsets.length; i++) {
            const off = offsets[i];
            const mat = new THREE.SpriteMaterial({
                map: _fireGlowTex,
                color: colorHex,
                transparent: true,
                opacity: baseOpacity,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });
            const sprite = new THREE.Sprite(mat);
            sprite.position.set(off.x, off.y, off.z);
            sprite.scale.set(baseScale, baseScale, 1);
            model.add(sprite);
            thrusters.push({
                sprite: sprite,
                mat: mat,
                baseScale: baseScale,
                baseOpacity: baseOpacity,
                phase: Math.random() * Math.PI * 2
            });
        }
        return thrusters;
    }

    function buildRealBackgroundShip(route, index) {
        const root = new THREE.Group();
        let model = null;
        let thrusters = [];

        if (route.isRebel) {
            if (_buildXWing) {
                try {
                    model = _buildXWing(route.stripeHex, false, false);
                } catch (_) {
                    model = null;
                }
            }
            if (!model) {
                model = buildFallbackXWing(route.stripeHex);
            }
            // Attach 4 glowing engine thruster glints in X-Wing local space before rotating
            thrusters = attachThrusterGlints(model, XWING_NOZZLE_OFFSETS, 0xff6e96, 1.55, 0.78);
            // buildSingleXWingMesh faces -Z; rotate 180 deg so nose points along root's +Z for lookAt()
            model.rotation.y = Math.PI;
        } else {
            if (_createTIEFighter) {
                try {
                    model = _createTIEFighter(1);
                } catch (_) {
                    model = null;
                }
            }
            if (!model) {
                model = buildFallbackTIEFighter();
            }
            // Subtle twin rear ion engine glow glints on TIE rear (-Z)
            thrusters = attachThrusterGlints(model, TIE_ENGINE_OFFSETS, 0x9be7ff, 0.85, 0.42);
            // createMovieTIEFighter(1) already faces +Z (front octagonal viewport & chin cannons at +Z)
            model.rotation.y = 0;
        }

        const scale = route.scale || 0.85;
        model.scale.setScalar(scale);
        root.add(model);

        const shipData = {
            mesh: root,
            model: model,
            thrusters: thrusters,
            isRebel: route.isRebel,
            scale: scale,
            route: route,
            index: index,
            currentBank: 0,
            bankInitialized: false,
            cannonToggle: index % 4,
            forward: new THREE.Vector3(0, 0, 1)
        };

        updateShipTransform(shipData, 0, 0);
        return shipData;
    }

    // Evaluates smooth C-infinity dogfight position, velocity & acceleration,
    // orients ship along velocity vector, and applies natural aerodynamic bank roll.
    function updateShipTransform(ship, t, dt) {
        const r = ship.route;
        const theta = t * r.speed + r.phase;
        const s = r.speed;
        const s2 = s * s;

        // Analytic position P(t)
        let x = r.cx + r.rx * Math.sin(theta) + r.rx2 * Math.sin(2 * theta + r.phiX);
        let y = r.cy + r.ry * Math.sin(r.freqY * theta + r.phiY);
        let z = r.cz + r.rz * Math.cos(r.freqZ * theta + r.phiZ);

        // Safety clamp (routes already stay strictly inside the upper sky envelope)
        x = clamp(x, -SKY_MAX_X + 2, SKY_MAX_X - 2);
        y = clamp(y, SKY_MIN_Y + 2, SKY_MAX_Y - 2);
        z = clamp(z, SKY_MIN_Z + 4, SKY_MAX_Z - 4);

        // Analytic velocity V(t) = dP/dt
        const vx = s * (r.rx * Math.cos(theta) + 2 * r.rx2 * Math.cos(2 * theta + r.phiX));
        const vy = s * (r.ry * r.freqY * Math.cos(r.freqY * theta + r.phiY));
        const vz = s * (-r.rz * r.freqZ * Math.sin(r.freqZ * theta + r.phiZ));

        // Analytic acceleration A(t) = d^2P/dt^2
        const ax = s2 * (-r.rx * Math.sin(theta) - 4 * r.rx2 * Math.sin(2 * theta + r.phiX));
        const ay = s2 * (-r.ry * r.freqY * r.freqY * Math.sin(r.freqY * theta + r.phiY));
        const az = s2 * (-r.rz * r.freqZ * r.freqZ * Math.cos(r.freqZ * theta + r.phiZ));

        _tmpPos.set(x, y, z);
        _tmpVel.set(vx, vy, vz);
        _tmpAcc.set(ax, ay, az);

        ship.mesh.position.copy(_tmpPos);

        const speedSq = _tmpVel.lengthSq();
        if (speedSq > 1e-6) {
            _tmpFwd.copy(_tmpVel).normalize();
            ship.forward.copy(_tmpFwd);

            // Orthonormal unbanked frame: right0 = normalize(worldUp x fwd), up0 = fwd x right0
            _tmpRight.crossVectors(_worldUp, _tmpFwd);
            if (_tmpRight.lengthSq() < 1e-6) {
                _tmpRight.set(1, 0, 0);
            } else {
                _tmpRight.normalize();
            }
            _tmpUp0.crossVectors(_tmpFwd, _tmpRight).normalize();

            // Lateral centripetal acceleration along local right0 determines true aerodynamic bank angle
            const latAcc = _tmpAcc.dot(_tmpRight);
            const targetBank = clamp(latAcc * r.bankGain, -r.maxBank, r.maxBank);

            if (!ship.bankInitialized || dt <= 0) {
                ship.currentBank = targetBank;
                ship.bankInitialized = true;
            } else {
                const alpha = 1 - Math.exp(-7.5 * dt);
                ship.currentBank += (targetBank - ship.currentBank) * alpha;
            }

            // Tilt lift vector (up) into the turn: bankedUp = up0 * cos(bank) + right0 * sin(bank)
            const c = Math.cos(ship.currentBank);
            const sn = Math.sin(ship.currentBank);
            _tmpBankUp.set(
                _tmpUp0.x * c + _tmpRight.x * sn,
                _tmpUp0.y * c + _tmpRight.y * sn,
                _tmpUp0.z * c + _tmpRight.z * sn
            ).normalize();

            ship.mesh.up.copy(_tmpBankUp);
            ship.mesh.lookAt(
                x + _tmpFwd.x * 10,
                y + _tmpFwd.y * 10,
                z + _tmpFwd.z * 10
            );
        }

        // Subtle organic engine glow flicker on thruster sprites
        const thrusters = ship.thrusters;
        for (let i = 0; i < thrusters.length; i++) {
            const th = thrusters[i];
            const pulse = 0.90 + 0.14 * Math.sin(t * 14.0 + th.phase + i * 0.9);
            const sc = th.baseScale * pulse;
            th.sprite.scale.set(sc, sc, 1);
            th.mat.opacity = clamp(th.baseOpacity * pulse, 0.25, 0.92);
        }
    }

    function computeShipMuzzleWorldPos(ship, outVec) {
        const s = ship.scale;
        if (ship.isRebel) {
            // Alternating 4 wingtip laser cannons in ship root space (nose points +Z)
            const idx = ship.cannonToggle % 4;
            ship.cannonToggle = (ship.cannonToggle + 1) % 4;
            const sx = (idx % 2 === 0 ? -1 : 1) * 3.85 * s;
            const sy = (idx < 2 ? 1 : -1) * 1.12 * s;
            const sz = 4.25 * s;
            outVec.set(sx, sy, sz);
        } else {
            // Alternating twin lower chin cannons on TIE Fighter (front points +Z)
            const idx = ship.cannonToggle % 2;
            ship.cannonToggle = (ship.cannonToggle + 1) % 2;
            outVec.set((idx === 0 ? -0.42 : 0.42) * s, -0.82 * s, 1.65 * s);
        }
        if (typeof ship.mesh.updateMatrixWorld === 'function') {
            ship.mesh.updateMatrixWorld();
        }
        ship.mesh.localToWorld(outVec);
        return outVec;
    }

    function spawnBoltMesh(startPos, dir, colorHex, speed, lengthScale) {
        if (!_ambientGroup || _bolts.length >= MAX_BOLTS) return;

        // Keep bolts moving horizontally or upward near the lower sky boundary so none ever dip into the trench
        if (startPos.y < SKY_MIN_Y + 8 && dir.y < 0) {
            dir.y = Math.abs(dir.y) * 0.35;
            dir.normalize();
        }

        const baseOpacity = randRange(0.46, 0.62);
        const mat = new THREE.MeshBasicMaterial({
            color: colorHex,
            transparent: true,
            opacity: baseOpacity,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        const mesh = new THREE.Mesh(_boltGeo, mat);
        mesh.position.copy(startPos);
        mesh.quaternion.setFromUnitVectors(_upAxis, dir);
        mesh.scale.set(1, lengthScale, 1);

        _ambientGroup.add(mesh);
        _bolts.push({
            mesh: mesh,
            mat: mat,
            vel: dir.clone().multiplyScalar(speed),
            age: 0,
            maxAge: randRange(0.62, 1.12),
            baseOpacity: baseOpacity
        });
    }

    function spawnDistantLaser() {
        if (!_ambientGroup || _bolts.length >= MAX_BOLTS) return;

        // 80% dogfight exchange between real X-Wings & TIEs, 20% distant surface turbolaser flak rising from outer rim
        const fromSurfaceRim = _ships.length === 0 || Math.random() < 0.20;

        if (fromSurfaceRim) {
            const side = Math.random() < 0.5 ? -1 : 1;
            _tmpMuzzle.set(
                side * randRange(36, SKY_MAX_X - 4),
                SKY_MIN_Y + randRange(0.8, 3.8),
                randRange(SKY_MIN_Z + 12, SKY_MAX_Z - 12)
            );
            _tmpTarget.set(
                _tmpMuzzle.x + randRange(-48, 48),
                randRange(58, SKY_MAX_Y - 2),
                _tmpMuzzle.z + randRange(-40, 32)
            );
            const dir = _tmpTarget.clone().sub(_tmpMuzzle);
            if (dir.lengthSq() < 16) return;
            dir.normalize();
            const colorHex = Math.random() < 0.72 ? 0x69f0ae : 0xff9e40;
            spawnBoltMesh(_tmpMuzzle, dir, colorHex, randRange(130, 185), randRange(0.9, 1.45));
            return;
        }

        // Prefer a shooter that currently has an opposing ship in its forward firing cone!
        let chosenShooter = null;
        let chosenOpp = null;
        let bestDot = -1;

        // Pick a random starting index so every ship gets a fair turn firing
        const startIdx = Math.floor(Math.random() * _ships.length);
        for (let step = 0; step < _ships.length; step++) {
            const shooter = _ships[(startIdx + step) % _ships.length];
            for (let j = 0; j < _ships.length; j++) {
                const opp = _ships[j];
                if (opp.isRebel === shooter.isRebel) continue;
                _tmpToOpp.subVectors(opp.mesh.position, shooter.mesh.position);
                const distSq = _tmpToOpp.lengthSq();
                if (distSq < 64 || distSq > 26000) continue;
                _tmpToOpp.normalize();
                const dot = _tmpToOpp.dot(shooter.forward);
                if (dot > 0.35 && dot > bestDot) {
                    bestDot = dot;
                    chosenShooter = shooter;
                    chosenOpp = opp;
                }
            }
            if (chosenShooter && bestDot > 0.65) break;
        }

        if (!chosenShooter) {
            chosenShooter = _ships[startIdx];
        }

        // Fire from actual wingtip cannon (X-Wing) or chin cannon (TIE)
        computeShipMuzzleWorldPos(chosenShooter, _tmpMuzzle);
        // Clamp muzzle Y safely inside sky
        _tmpMuzzle.y = clamp(_tmpMuzzle.y, SKY_MIN_Y + 1.5, SKY_MAX_Y + 4);

        if (chosenOpp) {
            _tmpTarget.copy(chosenOpp.mesh.position);
            // Slight realistic lead + natural dogfight scatter
            _tmpTarget.x += randRange(-7, 7);
            _tmpTarget.y = clamp(_tmpTarget.y + randRange(-4, 5), SKY_MIN_Y + 3, SKY_MAX_Y - 2);
            _tmpTarget.z += randRange(-7, 7);
        } else {
            // Fire cleanly ahead along the ship's forward vector
            _tmpTarget.copy(_tmpMuzzle).addScaledVector(chosenShooter.forward, 85);
            _tmpTarget.x += randRange(-10, 10);
            _tmpTarget.y = clamp(_tmpTarget.y + randRange(-4, 6), SKY_MIN_Y + 4, SKY_MAX_Y - 2);
            _tmpTarget.z += randRange(-10, 10);
        }

        const dir = _tmpTarget.clone().sub(_tmpMuzzle);
        if (dir.lengthSq() < 16) return;
        dir.normalize();

        // Movie-accurate colors: Rebel X-Wings fire crisp red; Imperial TIE Fighters fire classic green!
        const colorHex = chosenShooter.isRebel ? 0xff4c4c : 0x56ff8c;
        const speed = randRange(135, 190);
        const lenScale = randRange(0.95, 1.45);
        spawnBoltMesh(_tmpMuzzle, dir, colorHex, speed, lenScale);

        // 45% chance for a quick paired twin-cannon bolt from the opposite cannon
        if (_bolts.length < MAX_BOLTS && Math.random() < 0.45) {
            computeShipMuzzleWorldPos(chosenShooter, _tmpMuzzle);
            _tmpMuzzle.y = clamp(_tmpMuzzle.y, SKY_MIN_Y + 1.5, SKY_MAX_Y + 4);
            spawnBoltMesh(_tmpMuzzle, dir.clone(), colorHex, speed, lenScale * 0.95);
        }
    }

    function spawnDistantBurst() {
        if (!_ambientGroup || _bursts.length >= MAX_BURSTS) return;

        // Place near a random distant ship or open upper-sky sector
        let bx, by, bz;
        if (_ships.length && Math.random() < 0.65) {
            const ref = _ships[Math.floor(Math.random() * _ships.length)].mesh.position;
            bx = ref.x + randRange(-16, 16);
            by = ref.y + randRange(-4, 7);
            bz = ref.z + randRange(-16, 16);
        } else {
            bx = randRange(-86, 86);
            by = randRange(36, 78);
            bz = randRange(SKY_MIN_Z + 12, SKY_MAX_Z - 14);
        }

        // Strict sky clamp
        bx = clamp(bx, -SKY_MAX_X + 3, SKY_MAX_X - 3);
        by = clamp(by, SKY_MIN_Y + 4, SKY_MAX_Y - 3);
        bz = clamp(bz, SKY_MIN_Z + 8, SKY_MAX_Z - 8);

        const isWarm = Math.random() < 0.78;
        const baseOpacity = 0.40;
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
        const startScale = randRange(3.2, 5.2);
        sprite.scale.set(startScale, startScale, 1);

        _ambientGroup.add(sprite);
        _bursts.push({
            sprite: sprite,
            mat: mat,
            age: 0,
            maxAge: randRange(0.45, 0.75),
            startScale: startScale,
            endScale: startScale * randRange(2.0, 2.8),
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

        // Gentle stereo placement so the overhead dogfight feels wide across the sky
        let outNode = _masterGain;
        if (typeof _audioCtx.createStereoPanner === 'function') {
            const panner = _audioCtx.createStereoPanner();
            panner.pan.value = randRange(-0.75, 0.75);
            panner.connect(_masterGain);
            outNode = panner;
        }

        if (isRumble && _noiseBuffer) {
            // Very soft, muffled distant flak rumble (gain 0.022–0.034)
            const src = _audioCtx.createBufferSource();
            src.buffer = _noiseBuffer;

            const filter = _audioCtx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(randRange(460, 650), now);
            filter.frequency.exponentialRampToValueAtTime(110, now + 0.56);

            const gain = _audioCtx.createGain();
            const peak = randRange(0.022, 0.034);
            gain.gain.setValueAtTime(0.0005, now);
            gain.gain.linearRampToValueAtTime(peak, now + 0.045);
            gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.60);

            src.connect(filter);
            filter.connect(gain);
            gain.connect(outNode);

            trackNode(src);
            src.start(now);
            src.stop(now + 0.62);
        } else {
            // 1–2 very soft, muffled distant laser shots (540–820Hz low-pass, gain 0.020–0.035)
            const shots = Math.random() < 0.45 ? 2 : 1;
            for (let i = 0; i < shots; i++) {
                const t0 = now + i * randRange(0.11, 0.2);
                const dur = randRange(0.11, 0.17);
                const osc = _audioCtx.createOscillator();
                osc.type = Math.random() < 0.5 ? 'sawtooth' : 'triangle';

                const fStart = randRange(520, 800);
                const fEnd = randRange(150, 260);
                osc.frequency.setValueAtTime(fStart, t0);
                osc.frequency.exponentialRampToValueAtTime(fEnd, t0 + dur);

                const filter = _audioCtx.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.value = randRange(540, 820);

                const gain = _audioCtx.createGain();
                const peak = randRange(0.020, 0.035);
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
     * Accepts `{ scene, fireGlowTex, buildXWing, createTIEFighter }`.
     */
    function init(opts) {
        const o = opts || {};
        if (!o.scene) return;

        ensureScratchVectors();

        // Clean up prior group if re-initialized
        if (_initialized && _ambientGroup && _scene) {
            stop();
            for (let i = 0; i < _ships.length; i++) {
                const ths = _ships[i].thrusters || [];
                for (let j = 0; j < ths.length; j++) {
                    if (ths[j].mat && typeof ths[j].mat.dispose === 'function') {
                        ths[j].mat.dispose();
                    }
                }
            }
            _scene.remove(_ambientGroup);
            _ships.length = 0;
        }

        _scene = o.scene;
        _fireGlowTex = o.fireGlowTex || createFallbackGlowTexture();
        _buildXWing = typeof o.buildXWing === 'function' ? o.buildXWing : null;
        _createTIEFighter = typeof o.createTIEFighter === 'function' ? o.createTIEFighter : null;

        if (!_boltGeo) {
            _boltGeo = new THREE.CylinderGeometry(0.18, 0.18, 10.5, 5);
        }

        _ambientGroup = new THREE.Group();
        _ambientGroup.name = 'ambientSkyBattle';
        _ambientGroup.visible = false;

        // 8 real 3D background ships (4 Rebel X-Wings + 4 Imperial TIE Fighters) strictly above y = 30
        _ships = [];
        for (let i = 0; i < DOGFIGHT_ROUTES.length; i++) {
            const ship = buildRealBackgroundShip(DOGFIGHT_ROUTES[i], i);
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

        // Snap ships cleanly to current elapsed trajectory position without initial bank jump
        for (let i = 0; i < _ships.length; i++) {
            _ships[i].bankInitialized = false;
            updateShipTransform(_ships[i], _elapsed, 0);
        }

        _nextLaserIn = randRange(0.4, 0.85);
        _nextBurstIn = randRange(1.8, 3.2);
        _nextAudioIn = randRange(0.9, 1.8);
    }

    /**
     * Advances real 3D sky ships, laser streaks, flak puffs, and muffled audio cues.
     */
    function update(dt, now) {
        if (!_active || !_initialized || !_ambientGroup) return;

        const safeDt = Math.min(Math.max(dt || 0, 0), 0.1);
        _elapsed += safeDt;

        // 1. Fly real 3D X-Wings & TIE Fighters along smooth banked dogfight arcs
        for (let i = 0; i < _ships.length; i++) {
            updateShipTransform(_ships[i], _elapsed, safeDt);
        }

        // 2. Spawn subtle distant laser streaks (~0.55–1.25s)
        _nextLaserIn -= safeDt;
        if (_nextLaserIn <= 0) {
            spawnDistantLaser();
            _nextLaserIn = randRange(0.55, 1.25);
        }

        // 3. Spawn small distant flak bursts (~2.4–4.4s)
        _nextBurstIn -= safeDt;
        if (_nextBurstIn <= 0) {
            spawnDistantBurst();
            _nextBurstIn = randRange(2.4, 4.4);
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
