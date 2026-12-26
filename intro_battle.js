// ============================================================================
// intro_battle.js — Cinematic 3-Act Star Wars Space-Battle Opening Sequence (9.5s)
// Act 1 (0.0s–3.6s): Full Rebel Attack Fleet approaches the distant Death Star
//                    amid heavy two-way turbolaser crossfire, TIEs & explosions.
// Act 2 (3.6s–7.0s): Realistic staggered fleet separation (outer flanks peel
//                    off first at 3.2s → inner escorts hold beside Luke until
//                    5.65s–6.0s!) with natural bank-into-turn curves while ONLY
//                    Luke's Red 5 X-Wing descends toward the Death Star surface.
// Act 3 (7.0s–9.5s): Luke plunges smoothly down between the towering trench
//                    walls, levels out cleanly, and hands off into 1st-person
//                    cockpit gameplay at (0, 0, 10).
// ============================================================================
(function () {
    'use strict';

    const TOTAL_DURATION = 9.5;
    const ACT1_END = 3.6;
    const ACT2_END = 7.0;

    // Local nozzle coordinates matching buildSingleXWingMesh() in game.js
    const NOZZLE_OFFSETS = [
        { x: -1.26, y: 0.43, z: 2.55 },
        { x: 1.26, y: 0.43, z: 2.55 },
        { x: -1.26, y: -0.43, z: 2.55 },
        { x: 1.26, y: -0.43, z: 2.55 }
    ];

    // 10 Allied Rebel Starfighters with individual staggered peel-off schedules (3.2s -> 6.0s)
    // Outer flanks break off first to engage turrets/TIEs; inner escorts stay tight beside Luke longest!
    const ALLY_CONFIGS = [
        // Inner escort wingmen (stay right beside Luke until 5.65s & 6.0s!)
        { x: -7.8,  y: 1.8,  z: 4.2,  stripe: 0xa82824, peelStart: 5.65, peelDur: 2.15, peelX: -52, peelY: 36, peelZ: -58, bankDir:  1, bankMax: 0.92, weaveAmp: 1.0, phase: 0.2 },
        { x:  8.0,  y: 1.6,  z: 3.9,  stripe: 0xa82824, peelStart: 6.00, peelDur: 2.10, peelX:  54, peelY: 34, peelZ: -56, bankDir: -1, bankMax: 0.94, weaveAmp: 1.0, phase: 1.1 },
        // Mid-flank Gold Squadron (peel at 3.75s & 4.05s)
        { x: -16.2, y: -1.0, z: 8.6,  stripe: 0xd4a024, peelStart: 3.75, peelDur: 2.55, peelX: -66, peelY: 28, peelZ: -64, bankDir:  1, bankMax: 1.05, weaveAmp: 1.5, phase: 2.0 },
        { x:  16.8, y: -0.7, z: 8.2,  stripe: 0xd4a024, peelStart: 4.05, peelDur: 2.50, peelX:  68, peelY: 30, peelZ: -62, bankDir: -1, bankMax: 1.02, weaveAmp: 1.5, phase: 2.8 },
        // High cover Blue Squadron (peel at 4.35s & 4.65s)
        { x: -11.6, y: 7.2,  z: 2.2,  stripe: 0x2a6fb8, peelStart: 4.35, peelDur: 2.45, peelX: -48, peelY: 48, peelZ: -70, bankDir:  1, bankMax: 0.88, weaveAmp: 1.3, phase: 0.7 },
        { x:  12.0, y: 7.5,  z: 1.9,  stripe: 0x2a6fb8, peelStart: 4.65, peelDur: 2.40, peelX:  50, peelY: 46, peelZ: -68, bankDir: -1, bankMax: 0.90, weaveAmp: 1.3, phase: 3.4 },
        // Outer vanguard flanks (first to break off at 3.20s & 3.45s!)
        { x: -23.5, y: 4.2,  z: 13.0, stripe: 0xa82824, peelStart: 3.20, peelDur: 2.70, peelX: -78, peelY: 42, peelZ: -74, bankDir:  1, bankMax: 1.12, weaveAmp: 1.9, phase: 1.7 },
        { x:  24.0, y: 3.9,  z: 12.6, stripe: 0x2e8b57, peelStart: 3.45, peelDur: 2.65, peelX:  80, peelY: 40, peelZ: -72, bankDir: -1, bankMax: 1.10, weaveAmp: 1.9, phase: 4.1 },
        // Low tail escorts (sweep wide & climb out at 5.00s & 5.30s)
        { x: -5.8,  y: -4.6, z: 10.6, stripe: 0xd4a024, peelStart: 5.00, peelDur: 2.35, peelX: -44, peelY: 26, peelZ: -54, bankDir:  1, bankMax: 0.96, weaveAmp: 1.2, phase: 2.5 },
        { x:  6.2,  y: -4.4, z: 10.2, stripe: 0x2a6fb8, peelStart: 5.30, peelDur: 2.30, peelX:  46, peelY: 28, peelZ: -52, bankDir: -1, bankMax: 0.98, weaveAmp: 1.2, phase: 5.0 }
    ];

    // 7 Enemy TIE Fighters streaking through Acts 1 & 2
    const TIE_CONFIGS = [
        { startX: -48, startY: 16, startZ: -95,  vx:  26, vy: -4.0, vz: 36, delay: 0.25 },
        { startX:  50, startY: 12, startZ: -115, vx: -27, vy: -2.8, vz: 39, delay: 0.75 },
        { startX: -36, startY: -5, startZ: -130, vx:  22, vy:  5.0, vz: 42, delay: 1.35 },
        { startX:  42, startY: 22, startZ: -120, vx: -24, vy: -6.0, vz: 40, delay: 2.05 },
        { startX: -24, startY: 27, startZ: -145, vx:  19, vy: -7.0, vz: 46, delay: 2.75 },
        { startX:  34, startY: 14, startZ: -135, vx: -22, vy: -3.5, vz: 44, delay: 3.45 },
        { startX: -32, startY: 18, startZ: -130, vx:  24, vy: -4.5, vz: 45, delay: 4.20 }
    ];

    let cfg = null;
    let phase = 'IDLE'; // 'IDLE' | 'PLAYING' | 'READY_FOR_START' | 'INACTIVE'
    let elapsed = 0;
    let startWallMs = 0;
    let completionFired = false;

    let introGroup = null;
    let deathStarSphere = null;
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

    // Shared geometries/materials for lightweight 60fps battle visuals
    let plumeConeGeo = null;
    let plumeCoreGeo = null;
    let plumeOuterMat = null;
    let plumeCoreMat = null;
    let tiePodGeo = null;
    let tieWingGeo = null;
    let tieStrutGeo = null;
    let tieMetalMat = null;
    let tiePanelMat = null;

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

    function easeInOutCubic(t) {
        const c = clamp01(t);
        return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
    }

    function lerp(a, b, t) {
        return a + (b - a) * t;
    }

    function ensureSharedAssets() {
        if (plumeConeGeo) return;

        plumeConeGeo = new THREE.ConeGeometry(0.26, 2.35, 10, 1, true);
        plumeConeGeo.rotateX(Math.PI / 2);

        plumeCoreGeo = new THREE.ConeGeometry(0.13, 1.55, 8, 1, true);
        plumeCoreGeo.rotateX(Math.PI / 2);

        plumeOuterMat = new THREE.MeshBasicMaterial({
            color: 0xff5a8a,
            transparent: true,
            opacity: 0.72,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide
        });

        plumeCoreMat = new THREE.MeshBasicMaterial({
            color: 0xffe4b8,
            transparent: true,
            opacity: 0.92,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide
        });

        tiePodGeo = new THREE.SphereGeometry(0.95, 12, 10);
        tieWingGeo = new THREE.CylinderGeometry(2.65, 2.65, 0.14, 6);
        tieWingGeo.rotateZ(Math.PI / 2);
        tieStrutGeo = new THREE.CylinderGeometry(0.18, 0.22, 4.1, 8);
        tieStrutGeo.rotateZ(Math.PI / 2);

        tieMetalMat = new THREE.MeshStandardMaterial({
            color: 0x6c7582,
            roughness: 0.48,
            metalness: 0.72
        });
        tiePanelMat = new THREE.MeshStandardMaterial({
            color: 0x121822,
            roughness: 0.35,
            metalness: 0.55
        });
    }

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
                    depthWrite: false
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

    function buildDistantDeathStar() {
        const dsGroup = new THREE.Group();
        const radius = 95;
        const greebleTex = cfg && cfg.deathStarGreebleTex;

        // 1. Main Armored Metallic Sphere
        const sphereGeo = new THREE.SphereGeometry(radius, 48, 36);
        const sphereMat = new THREE.MeshStandardMaterial({
            map: greebleTex || null,
            bumpMap: greebleTex || null,
            bumpScale: 2.2,
            color: 0x8f99a8,
            roughness: 0.78,
            metalness: 0.44
        });
        if (greebleTex) {
            const dsTex = greebleTex.clone();
            dsTex.needsUpdate = true;
            dsTex.wrapS = THREE.RepeatWrapping;
            dsTex.wrapT = THREE.RepeatWrapping;
            dsTex.repeat.set(6, 3);
            sphereMat.map = dsTex;
            sphereMat.bumpMap = dsTex;
        }
        const sphere = new THREE.Mesh(sphereGeo, sphereMat);
        dsGroup.add(sphere);

        // 2. Iconic Equatorial Trench Groove Band
        const eqBandGeo = new THREE.TorusGeometry(radius + 0.15, 1.45, 10, 72);
        eqBandGeo.rotateX(Math.PI / 2);
        const eqBandMat = new THREE.MeshStandardMaterial({
            color: 0x161c26,
            roughness: 0.85,
            metalness: 0.55
        });
        dsGroup.add(new THREE.Mesh(eqBandGeo, eqBandMat));

        const eqLightGeo = new THREE.TorusGeometry(radius + 0.45, 0.28, 6, 72);
        eqLightGeo.rotateX(Math.PI / 2);
        const eqLightMat = new THREE.MeshBasicMaterial({
            color: 0xaad4ff,
            transparent: true,
            opacity: 0.32
        });
        dsGroup.add(new THREE.Mesh(eqLightGeo, eqLightMat));

        // 3. Concave Superlaser Focus Dish (upper-left hemisphere facing the Rebel fleet)
        const dishPivot = new THREE.Group();
        const dishNormal = new THREE.Vector3(-0.34, 0.36, 0.868).normalize();
        dishPivot.position.copy(dishNormal).multiplyScalar(radius - 1.5);
        dishPivot.lookAt(dishNormal.clone().multiplyScalar(radius + 80));

        const dishRimGeo = new THREE.RingGeometry(15.5, 22.5, 36);
        const dishRimMat = new THREE.MeshStandardMaterial({
            color: 0x4b5563,
            roughness: 0.65,
            metalness: 0.6,
            side: THREE.DoubleSide
        });
        dishPivot.add(new THREE.Mesh(dishRimGeo, dishRimMat));

        const dishBowlGeo = new THREE.CircleGeometry(15.8, 36);
        const dishBowlMat = new THREE.MeshStandardMaterial({
            color: 0x262f3d,
            roughness: 0.72,
            metalness: 0.55,
            side: THREE.DoubleSide
        });
        const dishBowl = new THREE.Mesh(dishBowlGeo, dishBowlMat);
        dishBowl.position.z = -1.2;
        dishPivot.add(dishBowl);

        const innerRingGeo = new THREE.RingGeometry(4.2, 5.6, 28);
        const innerRingMat = new THREE.MeshBasicMaterial({
            color: 0x5eead4,
            transparent: true,
            opacity: 0.35,
            side: THREE.DoubleSide
        });
        const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
        innerRing.position.z = -0.6;
        dishPivot.add(innerRing);

        const spireGeo = new THREE.CylinderGeometry(0.45, 1.4, 5.2, 10);
        spireGeo.rotateX(Math.PI / 2);
        const spire = new THREE.Mesh(spireGeo, tieMetalMat);
        spire.position.z = 1.4;
        dishPivot.add(spire);

        dsGroup.add(dishPivot);

        // 4. Subtle Rim Atmospheric Halo Sprite behind the Death Star for scale
        if (cfg && cfg.fireGlowTex) {
            const haloMat = new THREE.SpriteMaterial({
                map: cfg.fireGlowTex,
                color: 0x3b6ea5,
                transparent: true,
                opacity: 0.22,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });
            const halo = new THREE.Sprite(haloMat);
            halo.scale.set(radius * 2.7, radius * 2.7, 1);
            halo.position.set(0, 0, -18);
            dsGroup.add(halo);
        }

        return dsGroup;
    }

    function buildIntroTIEFighter() {
        const tie = new THREE.Group();
        tie.add(new THREE.Mesh(tiePodGeo, tieMetalMat));
        tie.add(new THREE.Mesh(tieStrutGeo, tieMetalMat));

        const leftWing = new THREE.Mesh(tieWingGeo, tiePanelMat);
        leftWing.position.x = -2.1;
        tie.add(leftWing);

        const rightWing = new THREE.Mesh(tieWingGeo, tiePanelMat);
        rightWing.position.x = 2.1;
        tie.add(rightWing);

        const ionMat = new THREE.MeshBasicMaterial({ color: 0x60f0ff });
        [-0.35, 0.35].forEach(ox => {
            const dot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 6), ionMat);
            dot.position.set(ox, 0, 0.92);
            tie.add(dot);
        });

        tie.scale.setScalar(0.85);
        return tie;
    }

    function buildBoltMesh(colorHex, length, radius) {
        if (cfg && typeof cfg.createRealisticLaserBolt === 'function') {
            return cfg.createRealisticLaserBolt(colorHex, length, radius);
        }
        const g = new THREE.Group();
        const geo = new THREE.CylinderGeometry(radius, radius, length, 6);
        geo.rotateX(Math.PI / 2);
        const mat = new THREE.MeshBasicMaterial({ color: colorHex });
        g.add(new THREE.Mesh(geo, mat));
        return g;
    }

    function spawnBolt(origin, target, colorHex, speed, length, radius, explodeOnArrive, explodeScale) {
        if (!introGroup) return;
        const mesh = buildBoltMesh(colorHex, length, radius);
        mesh.position.copy(origin);
        mesh.lookAt(target);
        introGroup.add(mesh);

        const dir = new THREE.Vector3().subVectors(target, origin);
        const dist = dir.length();
        if (dist < 0.01) return;
        dir.divideScalar(dist);

        battleBolts.push({
            mesh,
            vel: dir.multiplyScalar(speed),
            life: Math.min(2.2, dist / speed),
            explodeOnArrive: !!explodeOnArrive,
            explodeColor: colorHex === 0x00ff66 ? 0xffaa33 : 0xff7b00,
            explodeScale: explodeScale || 1.2
        });
    }

    function spawnBattleExplosion(pos, colorHex = 0xff8800, scale = 1.6, count = 12) {
        if (!introGroup) return;
        const glowTex = cfg && cfg.fireGlowTex;

        for (let i = 0; i < count; i++) {
            const mat = new THREE.SpriteMaterial({
                map: glowTex || null,
                color: i % 3 === 0 ? 0xfff5d6 : colorHex,
                transparent: true,
                opacity: 0.96,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });
            const sp = new THREE.Sprite(mat);
            sp.position.copy(pos);
            const baseS = (2.1 + Math.random() * 2.0) * scale;
            sp.scale.set(baseS, baseS, 1);
            introGroup.add(sp);

            const spd = (14 + Math.random() * 24) * scale;
            battleExplosions.push({
                sprite: sp,
                vel: new THREE.Vector3(
                    (Math.random() - 0.5) * spd,
                    (Math.random() - 0.5) * spd,
                    (Math.random() - 0.5) * spd
                ),
                life: 0.45 + Math.random() * 0.45,
                maxLife: 0.9,
                grow: 3.4 * scale
            });
        }

        if (glowTex) {
            const flashMat = new THREE.SpriteMaterial({
                map: glowTex,
                color: 0xffffff,
                transparent: true,
                opacity: 0.95,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });
            const flash = new THREE.Sprite(flashMat);
            flash.position.copy(pos);
            flash.scale.set(7.5 * scale, 7.5 * scale, 1);
            introGroup.add(flash);
            activeFlashes.push({ sprite: flash, life: 0.16, maxLife: 0.16 });
        }

        const nowMs = performance.now();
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
            const ex = battleExplosions[i];
            if (introGroup) introGroup.remove(ex.sprite);
            if (ex.sprite.material) ex.sprite.material.dispose();
        }
        battleExplosions = [];

        for (let i = 0; i < activeFlashes.length; i++) {
            const fl = activeFlashes[i];
            if (introGroup) introGroup.remove(fl.sprite);
            if (fl.sprite.material) fl.sprite.material.dispose();
        }
        activeFlashes = [];
    }

    function setTrenchVisible(vis) {
        if (!cfg || !cfg.trenchSegments) return;
        for (let i = 0; i < cfg.trenchSegments.length; i++) {
            cfg.trenchSegments[i].visible = vis;
        }
    }

    function setCaption(text, visible = true) {
        const el = (cfg && cfg.introCaption) || document.getElementById('intro-caption');
        if (!el) return;
        if (!visible) {
            el.classList.add('hidden');
            return;
        }
        el.textContent = text;
        el.classList.remove('hidden');
    }

    function resetSceneActors() {
        clearTransientEffects();
        elapsed = 0;
        completionFired = false;
        rebelFireAccum = 0;
        dsFireAccum = 0;
        tieFireAccum = 0;

        if (deathStarSphere) {
            deathStarSphere.visible = true;
            deathStarSphere.position.set(5, 18, -340);
            deathStarSphere.scale.setScalar(0.95);
            deathStarSphere.rotation.set(0, 0, 0);
        }

        if (lukeShip) {
            lukeShip.visible = true;
            lukeShip.position.set(0, 32, 3.5);
            lukeShip.rotation.set(0, 0, 0);
        }

        allies.forEach(a => {
            a.mesh.visible = true;
            a.mesh.position.set(a.cfg.x, 32 + a.cfg.y, a.cfg.z + 4.0);
            a.mesh.rotation.set(0, 0, 0);
            a.anchorX = a.cfg.x;
            a.anchorY = 32 + a.cfg.y;
            a.anchorZ = a.cfg.z;
            a.anchorCaptured = false;
        });

        ties.forEach(tObj => {
            tObj.mesh.visible = false;
            tObj.mesh.position.set(tObj.cfg.startX, 32 + tObj.cfg.startY, tObj.cfg.startZ);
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
        cfg.scene.add(introGroup);

        // 1. Distant Death Star Sphere (Intro-Only)
        deathStarSphere = buildDistantDeathStar();
        introGroup.add(deathStarSphere);

        // 2. Luke Skywalker's Red 5 X-Wing
        lukeShip = cfg.buildXWing(0xa82824, false, false);
        lukePlumes = attachThrusterPlumes(lukeShip, 1.05);
        introGroup.add(lukeShip);

        // 3. 10 Allied Rebel X-Wings in full attack formation
        allies = ALLY_CONFIGS.map(ac => {
            const mesh = cfg.buildXWing(ac.stripe, false, false);
            const plumes = attachThrusterPlumes(mesh, 0.92);
            introGroup.add(mesh);
            return {
                cfg: ac,
                mesh,
                plumes,
                anchorX: ac.x,
                anchorY: 32 + ac.y,
                anchorZ: ac.z,
                anchorCaptured: false
            };
        });

        // 4. 7 Enemy TIE Fighters streaking through the battle
        ties = TIE_CONFIGS.map(tc => {
            const mesh = buildIntroTIEFighter();
            introGroup.add(mesh);
            return { cfg: tc, mesh };
        });
    }

    function updateThrusterFlicker(now) {
        const flicker = 0.88 + Math.sin(now * 0.045) * 0.16;
        for (let i = 0; i < lukePlumes.length; i++) {
            lukePlumes[i].scale.set(1, 1, flicker + (i % 2) * 0.08);
        }
        for (let a = 0; a < allies.length; a++) {
            const pl = allies[a].plumes;
            const af = 0.85 + Math.sin(now * 0.04 + a * 1.1) * 0.18;
            for (let j = 0; j < pl.length; j++) {
                pl[j].scale.set(1, 1, af);
            }
        }
    }

    // Realistic per-ship combat weaving + staggered bank-then-turn peel-off flight physics
    function updateAlliedFleet(tSec, lukeX, lukeY, lukeZ) {
        const a1Ease = smoothstep(tSec / ACT1_END);

        for (let i = 0; i < allies.length; i++) {
            const a = allies[i];
            const ac = a.cfg;

            // Smooth organic combat weaving while in formation
            const w1 = Math.sin(tSec * 1.15 + ac.phase);
            const w2 = Math.sin(tSec * 0.62 + ac.phase * 1.7);
            const dw1 = 1.15 * Math.cos(tSec * 1.15 + ac.phase);
            const dw2 = 0.62 * Math.cos(tSec * 0.62 + ac.phase * 1.7);

            const formOffsetX = ac.x + (w1 * 0.7 + w2 * 0.3) * ac.weaveAmp;
            const formOffsetY = ac.y + Math.cos(tSec * 0.95 + ac.phase) * (ac.weaveAmp * 0.58);
            const formOffsetZ = ac.z + lerp(3.8, 0.0, a1Ease) + Math.sin(tSec * 0.7 + ac.phase) * 0.8;

            // Inner escorts gently track Luke's early descent so formation stays cohesive until their peelStart!
            const followLukeY = lerp(32.0, lukeY, smoothstep((tSec - 3.4) / 2.2) * 0.55);
            const followLukeX = lukeX * 0.35;

            const baseX = followLukeX + formOffsetX;
            const baseY = followLukeY + formOffsetY;
            const baseZ = lukeZ + formOffsetZ;

            if (tSec < ac.peelStart) {
                // Still flying in formation with smooth roll-coupled weaving
                a.mesh.visible = true;
                a.mesh.position.set(baseX, baseY, baseZ);

                const latVel = (dw1 * 0.7 + dw2 * 0.3) * ac.weaveAmp;
                const vertVel = -0.95 * Math.sin(tSec * 0.95 + ac.phase) * (ac.weaveAmp * 0.58);

                // Subtle anticipation roll just 0.35s before peelStart!
                const preRoll = smoothstep((tSec - (ac.peelStart - 0.35)) / 0.35);
                const weaveRoll = -latVel * 0.10;
                const weavePitch = vertVel * 0.045;

                a.mesh.rotation.set(
                    weavePitch,
                    -latVel * 0.02,
                    weaveRoll + ac.bankDir * preRoll * 0.24
                );
            } else {
                // Capture exact world position at peelStart so zero position snap occurs!
                if (!a.anchorCaptured) {
                    a.anchorX = baseX;
                    a.anchorY = baseY;
                    a.anchorZ = baseZ;
                    a.anchorCaptured = true;
                }

                const p = clamp01((tSec - ac.peelStart) / ac.peelDur);
                if (p >= 1) {
                    a.mesh.visible = false;
                    continue;
                }
                a.mesh.visible = true;

                // Stage 1: Roll INTO the turn smoothly first (aerodynamic anticipation)
                const rollIn = smoothstep(p / 0.28);
                const rollRelax = 1 - smoothstep((p - 0.72) / 0.28) * 0.35;
                const bankAngle = ac.bankDir * ac.bankMax * (0.24 + 0.76 * rollIn) * rollRelax;

                // Stage 2: Smooth curved departure arc (accelerates gently after roll-in begins)
                const arcLat = Math.pow(smoothstep((p - 0.05) / 0.95), 1.35);
                const arcClimb = Math.pow(smoothstep((p - 0.08) / 0.92), 1.25);
                const arcFwd = smootherstep(p);

                const px = a.anchorX + ac.peelX * arcLat;
                const py = a.anchorY + ac.peelY * arcClimb;
                const pz = a.anchorZ + ac.peelZ * arcFwd;

                // Compute smooth curve tangent for realistic nose yaw & pitch alignment
                const eps = 0.02;
                const p2 = clamp01(p + eps);
                const arcLat2 = Math.pow(smoothstep((p2 - 0.05) / 0.95), 1.35);
                const arcClimb2 = Math.pow(smoothstep((p2 - 0.08) / 0.92), 1.25);
                const arcFwd2 = smootherstep(p2);

                const dx = ac.peelX * (arcLat2 - arcLat);
                const dy = ac.peelY * (arcClimb2 - arcClimb);
                const dz = ac.peelZ * (arcFwd2 - arcFwd) - 1.35 * eps; // Base forward airspeed along -Z

                const horizSpeed = Math.max(0.001, Math.hypot(dx, -dz));
                const yawAngle = Math.atan2(-dx, Math.max(0.001, -dz));
                const pitchAngle = Math.atan2(dy, horizSpeed);

                a.mesh.position.set(px, py, pz);
                a.mesh.rotation.set(
                    lerp(0, Math.min(0.42, Math.max(-0.25, pitchAngle)), smoothstep(p / 0.35)),
                    yawAngle * smoothstep(p / 0.32),
                    bankAngle
                );
            }
        }
    }

    function updateBattleCrossfire(dt, now, lukePos) {
        // 1. Rebel Fleet firing red/orange plasma bolts AT the Death Star (Acts 1 & 2)
        if (elapsed < 6.45) {
            const fireInterval = elapsed < ACT1_END ? 0.085 : 0.145;
            rebelFireAccum += dt;
            while (rebelFireAccum >= fireInterval) {
                rebelFireAccum -= fireInterval;

                let shooter = lukeShip;
                const visibleAllies = allies.filter(a => a.mesh.visible);
                if (visibleAllies.length > 0 && Math.random() > 0.28) {
                    shooter = visibleAllies[Math.floor(Math.random() * visibleAllies.length)].mesh;
                }
                if (!shooter || !shooter.visible) continue;

                const side = Math.random() < 0.5 ? -2.9 : 2.9;
                const vOff = Math.random() < 0.5 ? 0.95 : -0.95;
                const origin = new THREE.Vector3(
                    shooter.position.x + side,
                    shooter.position.y + vOff,
                    shooter.position.z - 2.2
                );

                let target;
                if (deathStarSphere && deathStarSphere.visible) {
                    const dsPos = deathStarSphere.position;
                    const theta = (Math.random() - 0.5) * 1.35;
                    const phi = (Math.random() - 0.5) * 1.05;
                    const r = 93 * deathStarSphere.scale.x;
                    target = new THREE.Vector3(
                        dsPos.x + Math.sin(theta) * Math.cos(phi) * r,
                        dsPos.y + Math.sin(phi) * r,
                        dsPos.z + Math.cos(theta) * Math.cos(phi) * r
                    );
                } else {
                    target = new THREE.Vector3(
                        origin.x + (Math.random() - 0.5) * 32,
                        18 + (Math.random() - 0.5) * 7,
                        -160 - Math.random() * 90
                    );
                }

                const boltColor = Math.random() < 0.72 ? 0xff3b1f : 0xff6e2e;
                spawnBolt(origin, target, boltColor, 265, 8.8, 0.11, true, 1.55);

                if (cfg && cfg.audio && typeof cfg.audio.playLaser === 'function' && now - lastLaserSfxTime > 190) {
                    lastLaserSfxTime = now;
                    try { cfg.audio.playLaser(); } catch (_) {}
                }
            }
        }

        // 2. Death Star turbolasers firing heavy green/amber flak BACK at the Rebel fleet!
        if (elapsed < 8.4) {
            const dsInterval = elapsed < ACT1_END ? 0.12 : (elapsed < ACT2_END ? 0.14 : 0.28);
            dsFireAccum += dt;
            while (dsFireAccum >= dsInterval) {
                dsFireAccum -= dsInterval;

                let origin;
                let target;
                if (deathStarSphere && deathStarSphere.visible && elapsed < 5.1) {
                    const dsPos = deathStarSphere.position;
                    const r = 95 * deathStarSphere.scale.x;
                    origin = new THREE.Vector3(
                        dsPos.x + (Math.random() - 0.5) * r * 1.25,
                        dsPos.y + (Math.random() - 0.5) * r * 0.95,
                        dsPos.z + r * 0.78
                    );
                    target = new THREE.Vector3(
                        lukePos.x + (Math.random() - 0.5) * 46,
                        lukePos.y + (Math.random() - 0.5) * 24,
                        lukePos.z + (Math.random() - 0.5) * 18 - 8
                    );
                } else {
                    const wallSide = Math.random() < 0.5 ? -1 : 1;
                    origin = new THREE.Vector3(
                        wallSide * (22 + Math.random() * 30),
                        18.5,
                        -55 - Math.random() * 145
                    );
                    target = new THREE.Vector3(
                        lukePos.x + (Math.random() - 0.5) * 28,
                        lukePos.y + 4.5 + (Math.random() - 0.5) * 14,
                        lukePos.z + 18
                    );
                }

                const flakColor = Math.random() < 0.78 ? 0x00ff66 : 0xffaa00;
                const willFlakBurst = Math.random() < 0.62;
                spawnBolt(origin, target, flakColor, 215, 11.5, 0.14, willFlakBurst, 1.35);

                if (cfg && cfg.audio && typeof cfg.audio.playEnemyLaser === 'function' && now - lastLaserSfxTime > 230) {
                    lastLaserSfxTime = now;
                    try { cfg.audio.playEnemyLaser(); } catch (_) {}
                }
            }
        }

        // 3. Enemy TIE Fighters firing green bolts across the battle during Acts 1–2
        if (elapsed < 6.0) {
            tieFireAccum += dt;
            if (tieFireAccum >= 0.28) {
                tieFireAccum = 0;
                const activeTie = ties.find(t => t.mesh.visible && t.mesh.position.z < 12 && t.mesh.position.z > -125);
                if (activeTie) {
                    const origin = activeTie.mesh.position.clone();
                    const target = new THREE.Vector3(
                        lukePos.x + (Math.random() - 0.5) * 28,
                        lukePos.y + (Math.random() - 0.5) * 14,
                        lukePos.z + 18
                    );
                    spawnBolt(origin, target, 0x00ff66, 225, 7.5, 0.1, false, 1.0);
                }
            }
        }

        // Advance active bolts
        for (let i = battleBolts.length - 1; i >= 0; i--) {
            const b = battleBolts[i];
            b.mesh.position.addScaledVector(b.vel, dt);
            b.life -= dt;
            if (b.life <= 0) {
                if (b.explodeOnArrive) {
                    spawnBattleExplosion(b.mesh.position, b.explodeColor, b.explodeScale, 10);
                }
                if (introGroup) introGroup.remove(b.mesh);
                battleBolts.splice(i, 1);
            }
        }

        // Advance volumetric battle explosions
        for (let i = battleExplosions.length - 1; i >= 0; i--) {
            const ex = battleExplosions[i];
            ex.sprite.position.addScaledVector(ex.vel, dt);
            ex.vel.multiplyScalar(0.95);
            ex.life -= dt;
            const s = ex.sprite.scale.x + ex.grow * dt;
            ex.sprite.scale.set(s, s, 1);
            if (ex.sprite.material) {
                ex.sprite.material.opacity = Math.max(0, (ex.life / ex.maxLife) * 0.95);
            }
            if (ex.life <= 0) {
                if (introGroup) introGroup.remove(ex.sprite);
                if (ex.sprite.material) ex.sprite.material.dispose();
                battleExplosions.splice(i, 1);
            }
        }

        // Advance core flashes
        for (let i = activeFlashes.length - 1; i >= 0; i--) {
            const fl = activeFlashes[i];
            fl.life -= dt;
            if (fl.sprite.material) {
                fl.sprite.material.opacity = Math.max(0, fl.life / fl.maxLife);
            }
            if (fl.life <= 0) {
                if (introGroup) introGroup.remove(fl.sprite);
                if (fl.sprite.material) fl.sprite.material.dispose();
                activeFlashes.splice(i, 1);
            }
        }
    }

    function scrollEnvironment(dt, scrollSpeed) {
        if (cfg && cfg.trenchSegments && cfg.trenchSegments.length > 0) {
            const totalLen = (cfg.numSegments || cfg.trenchSegments.length) * (cfg.segmentLength || 25);
            const wrapZ = typeof cfg.wrapZ === 'number' ? cfg.wrapZ : 75;
            for (let i = 0; i < cfg.trenchSegments.length; i++) {
                const seg = cfg.trenchSegments[i];
                seg.position.z += scrollSpeed * dt;
                if (seg.position.z > wrapZ) {
                    seg.position.z -= totalLen;
                }
            }
        }

        if (cfg && cfg.starGeo && cfg.starGeo.attributes && cfg.starGeo.attributes.position) {
            const arr = cfg.starGeo.attributes.position.array;
            for (let i = 0; i < arr.length; i += 3) {
                arr[i + 2] += scrollSpeed * 0.55 * dt;
                if (arr[i + 2] > 20) {
                    arr[i + 2] = -540;
                }
            }
            cfg.starGeo.attributes.position.needsUpdate = true;
        }
    }

    const IntroBattle = {
        DURATION: TOTAL_DURATION,

        init(options) {
            cfg = options || {};
            phase = 'IDLE';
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

            resetSceneActors();
            phase = 'PLAYING';
            startWallMs = 0; // Captured on first update(dt, now) so clock domain always matches rAF `now`
            introGroup.visible = true;

            // Hide trench during Act 1 deep-space approach; revealed cleanly in Act 2
            setTrenchVisible(false);

            document.body.classList.add('intro-playing');
            document.body.classList.remove('intro-done');
            setCaption('צי המורדים מתקרב ותוקף את כוכב המוות! 🔥', true);

            return this;
        },

        update(dt, now) {
            if (phase !== 'PLAYING' && phase !== 'READY_FOR_START') {
                return false;
            }
            if (!cfg || !cfg.camera) return false;

            const safeDt = Math.min(Math.max(dt || 0.016, 0.001), 0.1);
            const tNow = now || performance.now();

            updateThrusterFlicker(tNow);

            if (phase === 'READY_FOR_START') {
                setTrenchVisible(true);
                scrollEnvironment(safeDt, 92);
                const swayX = Math.sin(tNow * 0.0015) * 1.25;
                const bobY = 0.8 + Math.sin(tNow * 0.0022) * 0.35;
                if (lukeShip) {
                    lukeShip.visible = true;
                    lukeShip.position.set(swayX, bobY, -2.5);
                    lukeShip.rotation.set(0, 0, -Math.cos(tNow * 0.0015) * 0.09);
                }
                cfg.camera.position.set(swayX * 0.55, 3.1 + Math.sin(tNow * 0.0018) * 0.2, 10.8);
                cfg.camera.lookAt(swayX * 0.4, 0.2, -40);
                return true;
            }

            // --- PLAYING (0.0s -> 9.5s exact wall-clock duration) ---
            if (startWallMs <= 0) startWallMs = tNow;
            elapsed = Math.max(0, (tNow - startWallMs) / 1000);
            const tTotal = clamp01(elapsed / TOTAL_DURATION);

            // Reveal the carved Death Star surface trench smoothly mid-Act 2 as Luke drops toward the hull
            const showTrench = elapsed >= 4.95;
            setTrenchVisible(showTrench);
            scrollEnvironment(safeDt, showTrench ? 158 : 112);

            const battleShake = elapsed < 6.8 ? (0.13 * (1 - clamp01((elapsed - 4.8) / 2.0))) : 0.025;
            const shakeX = Math.sin(tNow * 0.031) * battleShake;
            const shakeY = Math.cos(tNow * 0.027) * battleShake;

            let lukeX = 0;
            let lukeY = 32;
            let lukeZ = 0;
            let lukePitch = 0;
            let lukeRoll = 0;
            let lukeYaw = 0;

            let camX = 0;
            let camY = 36;
            let camZ = 28;
            let lookX = 0;
            let lookY = 24;
            let lookZ = -180;
            let camRoll = 0;
            let camFov = 68;

            if (elapsed <= ACT1_END) {
                // === ACT 1 (0.0s - 3.6s): Full Rebel Fleet Approaches the Distant Death Star ===
                const a1 = clamp01(elapsed / ACT1_END);
                const a1Ease = smoothstep(a1);

                if (deathStarSphere) {
                    deathStarSphere.visible = true;
                    deathStarSphere.position.set(
                        lerp(5, 0, a1Ease),
                        lerp(18, 9, a1Ease),
                        lerp(-340, -178, a1Ease)
                    );
                    deathStarSphere.scale.setScalar(lerp(0.95, 1.18, a1Ease));
                    deathStarSphere.rotation.y = a1 * 0.075;
                }

                // Luke leads center formation with natural combat weaving & roll-coupled banking
                lukeX = Math.sin(elapsed * 1.05) * 1.35;
                lukeY = 32.0 + Math.cos(elapsed * 0.85) * 0.75;
                lukeZ = lerp(3.5, 0.5, a1Ease);
                lukeRoll = -Math.cos(elapsed * 1.05) * 0.14;
                lukePitch = -Math.sin(elapsed * 0.85) * 0.04;

                // Sweeping wide hero camera behind the whole Rebel fleet charging the Death Star
                camX = lerp(-13.5, 4.2, a1Ease) + shakeX;
                camY = lerp(41.0, 36.8, a1Ease) + shakeY;
                camZ = lerp(33.0, 22.0, a1Ease);
                lookX = 0;
                lookY = lerp(24.0, 21.5, a1Ease);
                lookZ = -175;
                camRoll = lerp(0.055, -0.035, a1Ease);
                camFov = lerp(70, 66, a1Ease);

                setCaption('צי המורדים מתקרב ותוקף את כוכב המוות! 🔥', true);
            } else if (elapsed <= ACT2_END) {
                // === ACT 2 (3.6s - 7.0s): Staggered Fleet Separation & Luke's Approach to Surface ===
                const a2 = clamp01((elapsed - ACT1_END) / (ACT2_END - ACT1_END));
                const a2Ease = smootherstep(a2);
                const bankEnv = Math.sin(a2 * Math.PI);

                // Distant Death Star surges smoothly underneath and yields cleanly to the carved surface trench
                if (deathStarSphere) {
                    if (elapsed < 5.65) {
                        const dsT = clamp01((elapsed - ACT1_END) / 2.05);
                        const dsEase = dsT * dsT;
                        deathStarSphere.visible = true;
                        deathStarSphere.position.set(
                            0,
                            lerp(9, -76, dsEase),
                            lerp(-178, -86, dsEase)
                        );
                        deathStarSphere.scale.setScalar(lerp(1.18, 1.56, dsEase));
                        deathStarSphere.rotation.y = 0.075 + dsT * 0.04;
                    } else {
                        deathStarSphere.visible = false;
                    }
                }

                // Luke's smooth banking arc toward the trench rim (rolls into bank before curving down)
                const diveCurve = smootherstep(clamp01((a2 - 0.12) / 0.88));
                const rollIn = Math.sin(smoothstep(a2) * Math.PI);
                lukeX = lerp(Math.sin(ACT1_END * 1.05) * 1.35, -1.2, a2Ease) - Math.sin(a2 * Math.PI) * 2.8;
                lukeY = lerp(32.0, 18.2, diveCurve);
                lukeZ = lerp(0.5, -1.5, a2Ease);
                lukeRoll = -rollIn * 0.44;
                lukePitch = -Math.sin(diveCurve * Math.PI) * 0.24;
                lukeYaw = rollIn * 0.09;

                // Camera smoothly leaves the peeling escorts behind and locks dynamically behind Luke's Red 5
                camX = lerp(4.2, lukeX - 1.5, a2Ease) + shakeX;
                camY = lerp(36.8, 22.8, diveCurve) + shakeY;
                camZ = lerp(22.0, 13.6, a2Ease);
                lookX = lukeX * 0.65;
                lookY = lerp(21.5, 11.8, diveCurve);
                lookZ = lerp(-175, -60, a2Ease);
                camRoll = -bankEnv * 0.13;
                camFov = lerp(66, 64, a2Ease);

                setCaption(
                    a2 < 0.55
                        ? 'הטייסות מתפצלות לקרב — RED 5 מתקדם לכיוון התעלה!'
                        : 'RED 5 נפרד מהצי — צולל אל תעלת כוכב המוות!',
                    true
                );
            } else {
                // === ACT 3 (7.0s - 9.5s): Smooth Trench Plunge -> Seamless Cockpit Handoff ===
                const a3 = clamp01((elapsed - ACT2_END) / (TOTAL_DURATION - ACT2_END));
                const a3Ease = easeInOutCubic(a3);
                const plungeEnv = Math.sin(a3 * Math.PI);
                const levelOut = 1 - smoothstep((a3 - 0.68) / 0.32);

                if (deathStarSphere) deathStarSphere.visible = false;

                // Luke banks gently into the trench walls (y: 18.2 -> 0.35), then levels out cleanly
                lukeX = lerp(-1.2, 0, a3Ease);
                lukeY = lerp(18.2, 0.35, smootherstep(a3));
                lukeZ = lerp(-1.5, -2.6, a3Ease);
                lukePitch = -plungeEnv * 0.22 * levelOut;
                lukeRoll = plungeEnv * 0.24 * levelOut;
                lukeYaw = 0;

                // Camera swoops smoothly right behind Luke into the trench, closing into (0, 0, 10)
                const cockpitSnap = smootherstep((a3 - 0.72) / 0.28);
                camX = lerp(-2.7, 0, a3Ease) + shakeX;
                camY = lerp(22.8, lerp(2.5, 0.15, cockpitSnap), smootherstep(a3)) + shakeY;
                camZ = lerp(13.6, 10.0, a3Ease);
                lookX = lukeX * 0.35;
                lookY = lerp(11.8, 0.0, smootherstep(a3));
                lookZ = lerp(-60, -45, a3Ease);
                camRoll = plungeEnv * 0.08 * (1 - cockpitSnap);
                camFov = lerp(64, 62, a3Ease);

                if (lukeShip) {
                    lukeShip.visible = a3 < 0.94;
                }

                setCaption('הכוח איתך, לוק — מתחילים בהתקפה!', true);
            }

            // Apply Luke X-Wing transform
            if (lukeShip) {
                lukeShip.position.set(lukeX, lukeY, lukeZ);
                lukeShip.rotation.set(lukePitch, lukeYaw, lukeRoll);
            }

            // Update all 10 allied Rebel fighters with realistic staggered bank-then-turn separation!
            updateAlliedFleet(elapsed, lukeX, lukeY, lukeZ);

            // Animate streaking enemy TIE Fighters (Acts 1 & 2)
            for (let i = 0; i < ties.length; i++) {
                const tObj = ties[i];
                const tc = tObj.cfg;
                const localT = elapsed - tc.delay;
                if (localT > 0 && localT < 3.6 && elapsed < 6.4) {
                    tObj.mesh.visible = true;
                    tObj.mesh.position.set(
                        tc.startX + tc.vx * localT,
                        32 + tc.startY + tc.vy * localT + Math.sin(localT * 2.8 + i) * 1.4,
                        tc.startZ + tc.vz * localT
                    );
                    tObj.mesh.lookAt(
                        tObj.mesh.position.x + tc.vx,
                        tObj.mesh.position.y + tc.vy,
                        tObj.mesh.position.z + tc.vz
                    );
                    tObj.mesh.rotation.z += Math.sin(localT * 2.4 + i) * 0.45;
                } else {
                    tObj.mesh.visible = false;
                }
            }

            // Update live two-way laser crossfire & volumetric hull/flak explosions
            updateBattleCrossfire(safeDt, tNow, lukeShip ? lukeShip.position : new THREE.Vector3(lukeX, lukeY, lukeZ));

            // Apply cinematic camera
            cfg.camera.fov = camFov;
            cfg.camera.updateProjectionMatrix();
            cfg.camera.position.set(camX, camY, camZ);
            cfg.camera.lookAt(lookX, lookY, lookZ);
            cfg.camera.rotation.z += camRoll;

            // Check exact 9.5s completion
            if (tTotal >= 1 && !completionFired) {
                completionFired = true;
                phase = 'READY_FOR_START';
                clearTransientEffects();
                if (deathStarSphere) deathStarSphere.visible = false;
                allies.forEach(a => { a.mesh.visible = false; });
                ties.forEach(t => { t.mesh.visible = false; });
                setTrenchVisible(true);

                document.body.classList.remove('intro-playing');
                document.body.classList.add('intro-done');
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

            if (introGroup) {
                introGroup.visible = false;
            }
            if (deathStarSphere) {
                deathStarSphere.visible = false;
            }
            if (lukeShip) {
                lukeShip.visible = false;
            }
            allies.forEach(a => { a.mesh.visible = false; });
            ties.forEach(t => { t.mesh.visible = false; });

            setTrenchVisible(true);
            document.body.classList.remove('intro-playing');
            setCaption('', false);

            if (cfg && cfg.camera) {
                cfg.camera.rotation.z = 0;
            }
        },

        isActive() {
            return phase === 'PLAYING' || phase === 'READY_FOR_START';
        },

        getPhase() {
            return phase;
        }
    };

    window.IntroBattle = IntroBattle;
})();
