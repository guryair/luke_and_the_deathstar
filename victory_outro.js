// ============================================================================
// victory_outro.js — 6.5s Star Wars: A New Hope Victory Escape & Death Star Explosion
// Plays ONLY when the player destroys the Thermal Exhaust Port and wins!
// ============================================================================
(function () {
    'use strict';

    const DURATION = 6.5;
    const TRENCH_EXIT_T = 1.05;
    const BOOM_T = 3.50;
    const DS_RADIUS = 112;
    const DS_CENTER = { x: -10, y: 4, z: -330 };

    // ------------------------------------------------------------------------
    // Math Helpers
    // ------------------------------------------------------------------------
    function clamp(v, lo, hi) {
        return v < lo ? lo : (v > hi ? hi : v);
    }

    function clamp01(v) {
        return v < 0 ? 0 : (v > 1 ? 1 : v);
    }

    function lerp(a, b, t) {
        return a + (b - a) * t;
    }

    function smoothstep(t) {
        const x = clamp01(t);
        return x * x * (3 - 2 * x);
    }

    function smootherstep(t) {
        const x = clamp01(t);
        return x * x * x * (x * (x * 6 - 15) + 10);
    }

    // ------------------------------------------------------------------------
    // Procedural Canvas Textures (Cached Once, Zero Per-Frame Allocations)
    // ------------------------------------------------------------------------
    let cachedGlowTex = null;
    let cachedRingTex = null;
    let cachedDsHullTex = null;
    let cachedDsDishTex = null;

    function createRadialGlowTexture(stops) {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
        for (let i = 0; i < stops.length; i++) {
            g.addColorStop(stops[i][0], stops[i][1]);
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 256);
        return new THREE.CanvasTexture(canvas);
    }

    function getFireGlowTexture() {
        if (cachedGlowTex) return cachedGlowTex;
        cachedGlowTex = createRadialGlowTexture([
            [0.00, 'rgba(255, 255, 255, 1.0)'],
            [0.18, 'rgba(255, 245, 200, 0.96)'],
            [0.42, 'rgba(255, 165, 55, 0.72)'],
            [0.72, 'rgba(220, 62, 18, 0.28)'],
            [1.00, 'rgba(90, 10, 0, 0.0)']
        ]);
        return cachedGlowTex;
    }

    function getShockwaveRingTexture() {
        if (cachedRingTex) return cachedRingTex;
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');
        const g = ctx.createRadialGradient(256, 256, 130, 256, 256, 256);
        g.addColorStop(0.00, 'rgba(255, 255, 255, 0.0)');
        g.addColorStop(0.28, 'rgba(180, 225, 255, 0.14)');
        g.addColorStop(0.55, 'rgba(235, 248, 255, 0.92)');
        g.addColorStop(0.70, 'rgba(255, 225, 155, 0.95)');
        g.addColorStop(0.84, 'rgba(255, 145, 55, 0.42)');
        g.addColorStop(1.00, 'rgba(255, 80, 10, 0.0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 512, 512);
        cachedRingTex = new THREE.CanvasTexture(canvas);
        return cachedRingTex;
    }

    // Photo-faithful Death Star hull texture (neutral steel-gray panels, horizontal equatorial slit + pinpoint city lights, NO vertical groove)
    function getDeathStarHullTexture() {
        if (cachedDsHullTex) return cachedDsHullTex;
        const canvas = document.createElement('canvas');
        canvas.width = 1024;
        canvas.height = 512;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#9b9e9c';
        ctx.fillRect(0, 0, 1024, 512);

        let seed = 19770525;
        function rand() {
            seed = (seed * 16807) % 2147483647;
            return (seed - 1) / 2147483646;
        }

        // Subtle latitude armor plating bands
        const numRows = 32;
        const rowH = 512 / numRows;
        for (let r = 0; r < numRows; r++) {
            const y = r * rowH;
            const cols = 18 + Math.floor(rand() * 14);
            const colW = 1024 / cols;
            for (let c = 0; c < cols; c++) {
                const shade = Math.floor(134 + (rand() - 0.5) * 44);
                ctx.fillStyle = 'rgb(' + shade + ',' + (shade + 1) + ',' + (shade + 2) + ')';
                ctx.fillRect(c * colW + 1, y + 1, colW - 2, rowH - 2);
                if (rand() < 0.24) {
                    const gShade = Math.floor(92 + rand() * 32);
                    ctx.fillStyle = 'rgb(' + gShade + ',' + gShade + ',' + (gShade + 3) + ')';
                    ctx.fillRect(c * colW + 3, y + 3, colW * 0.42, rowH * 0.45);
                }
            }
            ctx.fillStyle = 'rgba(30, 34, 38, 0.36)';
            ctx.fillRect(0, y, 1024, 1);
        }

        // Lighter armor collar strips bordering the horizontal equatorial trench
        ctx.fillStyle = 'rgba(218, 222, 226, 0.28)';
        ctx.fillRect(0, 246, 1024, 6);
        ctx.fillRect(0, 260, 1024, 6);

        // Razor-thin dark horizontal equatorial trench slit
        ctx.fillStyle = '#0c0e11';
        ctx.fillRect(0, 252, 1024, 8);

        // Pinpoint white/warm-white city lights dotted inside the equatorial trench
        for (let i = 0; i < 160; i++) {
            const lx = rand() * 1024;
            const ly = 253.5 + rand() * 5.0;
            const alpha = 0.45 + rand() * 0.55;
            ctx.fillStyle = 'rgba(248, 246, 236, ' + alpha.toFixed(2) + ')';
            ctx.fillRect(lx, ly, 2.0, 1.6);
        }

        cachedDsHullTex = new THREE.CanvasTexture(canvas);
        return cachedDsHullTex;
    }

    function getDeathStarDishTexture() {
        if (cachedDsDishTex) return cachedDsDishTex;
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, 256, 256);

        const g = ctx.createRadialGradient(136, 122, 6, 128, 128, 120);
        g.addColorStop(0.00, '#30343a');
        g.addColorStop(0.24, '#5a6068');
        g.addColorStop(0.62, '#8b9096');
        g.addColorStop(0.88, '#666b72');
        g.addColorStop(1.00, 'rgba(65, 68, 72, 0.0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(128, 128, 120, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(30, 34, 40, 0.55)';
        ctx.lineWidth = 2;
        [24, 52, 82, 108].forEach(rad => {
            ctx.beginPath();
            ctx.arc(128, 128, rad, 0, Math.PI * 2);
            ctx.stroke();
        });
        for (let a = 0; a < 12; a++) {
            const ang = (a / 12) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(128 + Math.cos(ang) * 16, 128 + Math.sin(ang) * 16);
            ctx.lineTo(128 + Math.cos(ang) * 116, 128 + Math.sin(ang) * 116);
            ctx.stroke();
        }

        // Central superlaser emitter eye
        ctx.fillStyle = '#181c22';
        ctx.beginPath();
        ctx.arc(128, 128, 12, 0, Math.PI * 2);
        ctx.fill();

        cachedDsDishTex = new THREE.CanvasTexture(canvas);
        return cachedDsDishTex;
    }

    // ------------------------------------------------------------------------
    // Reusable Actor Builders
    // ------------------------------------------------------------------------
    function buildPhotoDeathStar() {
        const group = new THREE.Group();
        const r = DS_RADIUS;
        const dishNormal = new THREE.Vector3(0.46, 0.44, 0.77).normalize();

        // Solid sphere with carved equatorial slit & recessed superlaser dish pocket
        const geo = new THREE.SphereGeometry(r, 64, 48);
        const pos = geo.attributes.position;
        if (pos && typeof pos.getX === 'function') {
            const tmp = new THREE.Vector3();
            for (let i = 0; i < pos.count; i++) {
                const vx = pos.getX(i);
                const vy = pos.getY(i);
                const vz = pos.getZ(i);
                let scale = 1.0;

                // Crisp horizontal equatorial trench indent
                const absY = Math.abs(vy);
                if (absY < 3.4) {
                    const f = 1.0 - absY / 3.4;
                    scale -= 0.032 * f * f;
                }

                // Concave upper-right superlaser crater pocket
                tmp.set(vx, vy, vz).normalize();
                const dot = tmp.dot(dishNormal);
                if (dot > 0.925) {
                    const df = (dot - 0.925) / (1.0 - 0.925);
                    scale -= 0.085 * df * df;
                }

                if (scale !== 1.0) {
                    pos.setXYZ(i, vx * scale, vy * scale, vz * scale);
                }
            }
            if (typeof geo.computeVertexNormals === 'function') {
                geo.computeVertexNormals();
            }
        }

        const hullMat = new THREE.MeshStandardMaterial({
            map: getDeathStarHullTexture(),
            color: 0xd0d4d8,
            roughness: 0.90,
            metalness: 0.12,
            fog: false
        });
        const sphere = new THREE.Mesh(geo, hullMat);
        group.add(sphere);

        // Concave upper-right Superlaser Dish
        const dishPivot = new THREE.Group();
        dishPivot.position.copy(dishNormal).multiplyScalar(r - 4.5);
        dishPivot.lookAt(dishNormal.clone().multiplyScalar(r + 120));
        const dishMat = new THREE.MeshBasicMaterial({
            map: getDeathStarDishTexture(),
            color: 0xd8dce0,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.95,
            fog: false
        });
        const dishMesh = new THREE.Mesh(new THREE.CircleGeometry(r * 0.34, 32), dishMat);
        dishPivot.add(dishMesh);
        group.add(dishPivot);

        // Pre-detonation internal overload crack glow sprites along the equator & core
        const overloadSprites = [];
        const glowTex = getFireGlowTexture();
        const crackOffsets = [
            { x:   0, y:  0, z: r + 2,  s: 42, phase: 0.0 },
            { x: -34, y:  0, z: r * 0.94, s: 32, phase: 0.8 },
            { x:  38, y:  0, z: r * 0.92, s: 34, phase: 1.5 },
            { x:  18, y: 24, z: r * 0.94, s: 28, phase: 2.3 },
            { x: -20, y:-16, z: r * 0.95, s: 30, phase: 3.1 },
            { x:  56, y:  0, z: r * 0.82, s: 26, phase: 3.9 },
            { x: -58, y:  0, z: r * 0.80, s: 26, phase: 4.7 }
        ];
        for (let i = 0; i < crackOffsets.length; i++) {
            const co = crackOffsets[i];
            const spMat = new THREE.SpriteMaterial({
                map: glowTex,
                color: i === 0 ? 0xfff2c2 : 0xff8a2b,
                transparent: true,
                opacity: 0.0,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                fog: false
            });
            const sp = new THREE.Sprite(spMat);
            sp.position.set(co.x, co.y, co.z);
            sp.scale.set(co.s, co.s, 1);
            group.add(sp);
            overloadSprites.push({ sprite: sp, mat: spMat, baseScale: co.s, phase: co.phase });
        }

        return { group, sphere, hullMat, overloadSprites };
    }

    function buildOutroStarfield() {
        const count = 900;
        const pos = new Float32Array(count * 3);
        let seed = 424242;
        function rand() {
            seed = (seed * 16807) % 2147483647;
            return (seed - 1) / 2147483646;
        }
        for (let i = 0; i < count; i++) {
            const theta = rand() * Math.PI * 2;
            const u = rand() * 2 - 1;
            const rad = 520 + rand() * 340;
            const s = Math.sqrt(Math.max(0, 1 - u * u));
            pos[i * 3] = Math.cos(theta) * s * rad;
            pos[i * 3 + 1] = u * rad;
            pos[i * 3 + 2] = Math.sin(theta) * s * rad - 150;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const mat = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 1.9,
            sizeAttenuation: true,
            transparent: true,
            opacity: 0.9,
            fog: false
        });
        return new THREE.Points(geo, mat);
    }

    function attachXWingThrusters(xwingMesh) {
        const plumes = [];
        const glowTex = getFireGlowTexture();
        const offsets = [
            [-1.32,  0.56, 3.25],
            [ 1.32,  0.56, 3.25],
            [-1.32, -0.56, 3.25],
            [ 1.32, -0.56, 3.25]
        ];
        const plumeMat = new THREE.SpriteMaterial({
            map: glowTex,
            color: 0xff6284,
            transparent: true,
            opacity: 0.95,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false
        });
        for (let i = 0; i < offsets.length; i++) {
            const sp = new THREE.Sprite(plumeMat);
            sp.position.set(offsets[i][0], offsets[i][1], offsets[i][2]);
            sp.scale.set(2.3, 2.3, 1);
            xwingMesh.add(sp);
            plumes.push(sp);
        }
        return plumes;
    }

    function buildExplosionRig() {
        const root = new THREE.Group();
        root.position.set(DS_CENTER.x, DS_CENTER.y, DS_CENTER.z);
        root.visible = false;

        const glowTex = getFireGlowTexture();
        const ringTex = getShockwaveRingTexture();

        // 1. Blinding white-gold core flash sprite
        const coreFlashMat = new THREE.SpriteMaterial({
            map: glowTex,
            color: 0xffffff,
            transparent: true,
            opacity: 0.0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false
        });
        const coreFlash = new THREE.Sprite(coreFlashMat);
        root.add(coreFlash);

        // 2. Layered billowing additive fireball sprites (14 volumetric puffs)
        const fireballs = [];
        const fbPalette = [0xfff6d0, 0xffd268, 0xff9430, 0xff5a18, 0xd82a0a];
        let seed = 889977;
        function rand() {
            seed = (seed * 16807) % 2147483647;
            return (seed - 1) / 2147483646;
        }
        for (let i = 0; i < 14; i++) {
            const mat = new THREE.SpriteMaterial({
                map: glowTex,
                color: fbPalette[i % fbPalette.length],
                transparent: true,
                opacity: 0.0,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                fog: false
            });
            const sp = new THREE.Sprite(mat);
            const theta = rand() * Math.PI * 2;
            const phi = (rand() - 0.5) * Math.PI;
            const speed = 18 + rand() * 58;
            root.add(sp);
            fireballs.push({
                sprite: sp,
                mat,
                vx: Math.cos(theta) * Math.cos(phi) * speed,
                vy: Math.sin(phi) * speed,
                vz: Math.sin(theta) * Math.cos(phi) * speed * 0.6,
                baseSize: 95 + rand() * 115,
                delay: rand() * 0.14
            });
        }

        // 3. Iconic Tilted Glowing Praxis Shockwave Ring (Star Wars Special Edition style!)
        const shockGroup = new THREE.Group();
        shockGroup.rotation.set(1.18, 0.24, -0.32);

        const shockDiscMat = new THREE.MeshBasicMaterial({
            map: ringTex,
            color: 0xe6f4ff,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false
        });
        const shockDisc = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shockDiscMat);
        shockGroup.add(shockDisc);

        const shockTorusMat = new THREE.MeshBasicMaterial({
            color: 0xffe4a8,
            transparent: true,
            opacity: 0.0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            fog: false
        });
        const shockTorus = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.045, 10, 48), shockTorusMat);
        shockGroup.add(shockTorus);
        root.add(shockGroup);

        // 4. 48 Tumbling Molten Glowing Hull Debris Chunks (2 shared geometries + 2 shared materials!)
        const debrisGeoA = new THREE.DodecahedronGeometry(3.4, 0);
        const debrisGeoB = new THREE.BoxGeometry(5.6, 2.2, 4.2);
        const moltenMat = new THREE.MeshBasicMaterial({
            color: 0xff8c2b,
            transparent: true,
            opacity: 1.0,
            fog: false
        });
        const charredHullMat = new THREE.MeshStandardMaterial({
            color: 0x5c626a,
            emissive: 0xff4c12,
            emissiveIntensity: 0.85,
            roughness: 0.85,
            metalness: 0.2,
            transparent: true,
            opacity: 1.0,
            fog: false
        });

        const debris = [];
        const NUM_DEBRIS = 48;
        for (let i = 0; i < NUM_DEBRIS; i++) {
            const isMolten = (i % 3 !== 0);
            const mesh = new THREE.Mesh(i % 2 === 0 ? debrisGeoA : debrisGeoB, isMolten ? moltenMat : charredHullMat);
            const theta = rand() * Math.PI * 2;
            const u = rand() * 2 - 1;
            const s = Math.sqrt(Math.max(0, 1 - u * u));
            const dx = Math.cos(theta) * s;
            const dy = u;
            const dz = Math.sin(theta) * s;
            const speed = 78 + rand() * 145;
            const sc = 0.65 + rand() * 1.45;
            mesh.scale.set(sc, sc * (0.7 + rand() * 0.5), sc);
            root.add(mesh);
            debris.push({
                mesh,
                vx: dx * speed,
                vy: dy * speed,
                vz: dz * speed * 0.72,
                rx: (rand() - 0.5) * 6.5,
                ry: (rand() - 0.5) * 6.5,
                rz: (rand() - 0.5) * 6.5,
                startR: 22 + rand() * 48
            });
        }

        // 5. Explosion flash PointLight illuminating Luke's X-Wing & Falcon from behind!
        const flashLight = new THREE.PointLight(0xffb85c, 0, 900);
        flashLight.position.set(0, 0, 80);
        root.add(flashLight);

        return {
            root,
            coreFlash,
            coreFlashMat,
            fireballs,
            shockGroup,
            shockDiscMat,
            shockTorusMat,
            debris,
            moltenMat,
            charredHullMat,
            flashLight
        };
    }

    // ------------------------------------------------------------------------
    // Stateful Singleton Controller
    // ------------------------------------------------------------------------
    let active = false;
    let elapsed = 0;
    let boomFired = false;
    let trenchHidden = false;
    let lastCaptionIdx = -1;
    let opts = null;

    let outroRoot = null;
    let starfield = null;
    let dsRig = null;
    let expRig = null;
    let lukePivot = null;
    let lukeMesh = null;
    let lukePlumes = [];
    let falconPivot = null;
    let falconMesh = null;
    let keyLight = null;
    let fillLight = null;

    let savedSceneLights = [];
    let savedFog = null;
    let savedFov = 65;

    const _vPos = new THREE.Vector3();
    const _vNext = new THREE.Vector3();

    function captureAndDimSceneLights(scene) {
        savedSceneLights = [];
        if (!scene || !scene.children) return;
        for (let i = 0; i < scene.children.length; i++) {
            const c = scene.children[i];
            if (c && c.isLight && c !== outroRoot) {
                savedSceneLights.push({ light: c, intensity: c.intensity });
                c.intensity = c.intensity * 0.08;
            }
        }
    }

    function restoreSceneLights() {
        for (let i = 0; i < savedSceneLights.length; i++) {
            savedSceneLights[i].light.intensity = savedSceneLights[i].intensity;
        }
        savedSceneLights = [];
    }

    function ensureBuilt(scene) {
        if (outroRoot) {
            if (scene && outroRoot.parent !== scene) {
                scene.add(outroRoot);
            }
            return;
        }

        outroRoot = new THREE.Group();
        outroRoot.visible = false;

        // Space starfield
        starfield = buildOutroStarfield();
        outroRoot.add(starfield);

        // Right-side sunlight matching intro_battle.js photo-faithful Death Star look
        keyLight = new THREE.DirectionalLight(0xfffdf6, 2.35);
        keyLight.position.set(540, 85, 220);
        outroRoot.add(keyLight);

        fillLight = new THREE.AmbientLight(0x28303c, 0.42);
        outroRoot.add(fillLight);

        // Photo-faithful Death Star
        dsRig = buildPhotoDeathStar();
        dsRig.group.position.set(DS_CENTER.x, DS_CENTER.y, DS_CENTER.z);
        outroRoot.add(dsRig.group);

        // Epic Explosion Rig (core flash + fireballs + Praxis ring + 48 debris chunks)
        expRig = buildExplosionRig();
        outroRoot.add(expRig.root);

        // Luke's Red 5 X-Wing inside orientation pivot (nose = local +Z of pivot)
        lukePivot = new THREE.Group();
        if (opts && typeof opts.buildXWing === 'function') {
            lukeMesh = opts.buildXWing(0xa82824, false, false);
        } else if (typeof window !== 'undefined' && typeof window.buildSingleXWingMesh === 'function') {
            lukeMesh = window.buildSingleXWingMesh(0xa82824, false, false);
        } else {
            lukeMesh = new THREE.Group();
        }
        lukeMesh.rotation.y = Math.PI;
        lukePlumes = attachXWingThrusters(lukeMesh);
        lukePivot.add(lukeMesh);
        outroRoot.add(lukePivot);

        // Optional Han Solo's Millennium Falcon escorting on upper-left flank
        falconPivot = new THREE.Group();
        if (opts && typeof opts.buildFalcon === 'function') {
            falconMesh = opts.buildFalcon();
        } else if (typeof window !== 'undefined' && typeof window.createMillenniumFalconModel === 'function') {
            falconMesh = window.createMillenniumFalconModel();
        } else {
            falconMesh = null;
        }
        if (falconMesh) {
            falconMesh.rotation.y = Math.PI;
            falconMesh.scale.setScalar(0.92);
            falconPivot.add(falconMesh);
            outroRoot.add(falconPivot);
        }

        if (scene) {
            scene.add(outroRoot);
        }
    }

    // ------------------------------------------------------------------------
    // Smooth Trajectory Evaluators
    // ------------------------------------------------------------------------
    function evalLukePos(t, out) {
        if (t < TRENCH_EXIT_T) {
            // 0.0s -> 1.05s: Blasting steeply UP and OUT of the trench!
            const u = smootherstep(t / TRENCH_EXIT_T);
            out.set(
                lerp(0.0, 2.4, u),
                lerp(-2.2, 19.5, u * u * 0.65 + u * 0.35),
                lerp(0.0, -34.0, u)
            );
            return out;
        }
        // 1.05s -> 6.5s: Heroic foreground escape flying AWAY from the Death Star (+Z & slight +X/+Y)
        const u = clamp01((t - TRENCH_EXIT_T) / (DURATION - TRENCH_EXIT_T));
        const ease = smootherstep(u);
        out.set(
            lerp(-4.5, 19.5, ease) + Math.sin(u * Math.PI) * 3.8,
            lerp(-1.2, 6.2, u) + Math.sin(u * Math.PI * 1.1) * 1.2,
            lerp(-14.0, 50.0, u)
        );
        return out;
    }

    function evalFalconPos(t, out) {
        const u = clamp01((t - TRENCH_EXIT_T) / (DURATION - TRENCH_EXIT_T));
        out.set(
            lerp(-22.0, -4.0, u) - Math.sin(u * Math.PI) * 3.5,
            lerp(8.5, 15.5, u),
            lerp(-36.0, 24.0, u)
        );
        return out;
    }

    function updateCaptions(t) {
        if (!opts || typeof opts.onCaption !== 'function') return;
        let idx = 0;
        let text = 'פגיעה ישירה! לוק נמלט מהתעלה...';
        if (t >= BOOM_T) {
            idx = 2;
            text = '💥 כוכב המוות הושמד! הכוח איתך, לוק!';
        } else if (t >= TRENCH_EXIT_T) {
            idx = 1;
            text = 'כוכב המוות עומד להתפוצץ — כל החלליות להתרחק!';
        }
        if (idx !== lastCaptionIdx) {
            lastCaptionIdx = idx;
            opts.onCaption(text);
        }
    }

    function updateFrame(t) {
        const cam = opts && opts.camera;
        const inSpace = t >= TRENCH_EXIT_T;

        if (inSpace && !trenchHidden) {
            trenchHidden = true;
            if (opts && typeof opts.setTrenchVisible === 'function') {
                opts.setTrenchVisible(false);
            }
        }

        starfield.visible = inSpace;
        if (falconPivot) falconPivot.visible = inSpace;

        // 1. Luke's X-Wing position, heading & dynamic bank roll
        evalLukePos(t, _vPos);
        evalLukePos(Math.min(DURATION, t + 0.04), _vNext);
        lukePivot.position.copy(_vPos);
        lukePivot.lookAt(_vNext.x, _vNext.y, _vNext.z);

        let bankRoll = 0;
        if (!inSpace) {
            bankRoll = Math.sin(t * 2.2) * 0.14;
        } else {
            const uSpace = clamp01((t - TRENCH_EXIT_T) / (DURATION - TRENCH_EXIT_T));
            bankRoll = -0.34 * Math.sin(uSpace * Math.PI) + (t >= BOOM_T ? Math.sin((t - BOOM_T) * 7.5) * 0.10 * Math.exp(-(t - BOOM_T) * 1.4) : 0);
        }
        lukeMesh.rotation.z = bankRoll;

        // Animated thruster flares
        const flarePulse = 1.0 + 0.18 * Math.sin(t * 42.0);
        const flareBoost = t < 1.8 ? 1.35 : (t >= BOOM_T ? 1.25 : 1.08);
        for (let i = 0; i < lukePlumes.length; i++) {
            lukePlumes[i].scale.set(2.2 * flarePulse * flareBoost, 2.2 * flarePulse * flareBoost, 1);
        }

        // 2. Millennium Falcon escorting on upper-left flank
        if (falconPivot && falconPivot.visible) {
            evalFalconPos(t, _vPos);
            evalFalconPos(Math.min(DURATION, t + 0.04), _vNext);
            falconPivot.position.copy(_vPos);
            falconPivot.lookAt(_vNext.x, _vNext.y, _vNext.z);
            const uSpace = clamp01((t - TRENCH_EXIT_T) / (DURATION - TRENCH_EXIT_T));
            falconMesh.rotation.z = 0.28 * Math.sin(uSpace * Math.PI);
        }

        // 3. Death Star & Pre-Detonation Internal Overload Flashes (1.05s -> 3.50s)
        const dsVisible = inSpace && t < BOOM_T + 0.06;
        dsRig.group.visible = dsVisible;
        if (dsVisible) {
            dsRig.group.rotation.y = (t - TRENCH_EXIT_T) * 0.04;
            const overloadU = smootherstep((t - 1.75) / (BOOM_T - 1.75));
            for (let i = 0; i < dsRig.overloadSprites.length; i++) {
                const ov = dsRig.overloadSprites[i];
                const flicker = 0.65 + 0.35 * Math.sin(t * 22.0 + ov.phase);
                const ramp = overloadU * (i === 0 ? 1.15 : 0.92);
                ov.mat.opacity = clamp01(ramp * flicker);
                const sc = ov.baseScale * (0.45 + 1.35 * overloadU * flicker);
                ov.sprite.scale.set(sc, sc, 1);
            }
        }

        // 4. EPIC Death Star Explosion (3.50s -> 6.50s)
        if (t >= BOOM_T) {
            if (!boomFired) {
                boomFired = true;
                if (opts && typeof opts.onExplosionBoom === 'function') {
                    opts.onExplosionBoom();
                }
            }
            const bt = t - BOOM_T; // 0.0 .. 3.0s
            expRig.root.visible = true;

            // Core white-gold blinding flash (peaks rapidly at 0.14s, fades smoothly)
            const flashIn = clamp01(bt / 0.10);
            const flashOut = Math.exp(-bt * 2.1);
            expRig.coreFlashMat.opacity = clamp01(flashIn * flashOut * 1.15);
            const coreSize = lerp(95, 420, smoothstep(bt / 0.45));
            expRig.coreFlash.scale.set(coreSize, coreSize, 1);

            // Warm golden explosion backlight illuminating Luke & Falcon hulls
            expRig.flashLight.intensity = 18.0 * flashIn * Math.exp(-bt * 1.35);

            // Layered volumetric fireballs expanding outward
            for (let i = 0; i < expRig.fireballs.length; i++) {
                const fb = expRig.fireballs[i];
                const ft = Math.max(0, bt - fb.delay);
                const fadeIn = clamp01(ft / 0.12);
                const fadeOut = clamp01(1.0 - smoothstep((ft - 0.55) / 2.25));
                fb.mat.opacity = fadeIn * fadeOut * 0.82;
                const sc = fb.baseSize * (0.45 + 1.95 * smoothstep(ft / 2.2));
                fb.sprite.scale.set(sc, sc, 1);
                fb.sprite.position.set(fb.vx * ft, fb.vy * ft, fb.vz * ft);
            }

            // Iconic tilted glowing Praxis shockwave ring expanding rapidly!
            const ringU = clamp01(bt / 2.85);
            const ringScale = lerp(42, 540, 1.0 - Math.pow(1.0 - ringU, 2.2));
            expRig.shockGroup.scale.set(ringScale, ringScale, ringScale);
            const ringAlpha = clamp01(bt / 0.08) * clamp01(1.0 - smoothstep((bt - 0.45) / 2.35));
            expRig.shockDiscMat.opacity = ringAlpha * 0.96;
            expRig.shockTorusMat.opacity = ringAlpha * 0.85;

            // 48 tumbling molten hull debris chunks blasting radially in 3D!
            const debrisFade = clamp01(1.0 - smoothstep((bt - 1.3) / 1.7));
            expRig.moltenMat.opacity = debrisFade;
            expRig.charredHullMat.opacity = debrisFade;
            for (let i = 0; i < expRig.debris.length; i++) {
                const d = expRig.debris[i];
                const dirLen = Math.hypot(d.vx, d.vy, d.vz) || 1;
                const sx = (d.vx / dirLen) * d.startR;
                const sy = (d.vy / dirLen) * d.startR;
                const sz = (d.vz / dirLen) * d.startR;
                d.mesh.position.set(sx + d.vx * bt, sy + d.vy * bt, sz + d.vz * bt);
                d.mesh.rotation.set(d.rx * bt, d.ry * bt, d.rz * bt);
            }
        } else {
            expRig.root.visible = false;
            expRig.flashLight.intensity = 0;
        }

        // 5. Camera Choreography + Cinematic Explosion Shake
        if (cam) {
            if (!inSpace) {
                // Behind & slightly below Luke pulling sharply up out of the trench
                const u = smootherstep(t / TRENCH_EXIT_T);
                cam.position.set(
                    lerp(-2.5, 5.5, u),
                    lerp(0.6, 10.5, u),
                    lerp(13.5, -14.0, u)
                );
                evalLukePos(t, _vPos);
                cam.lookAt(_vPos.x, _vPos.y + 1.5, _vPos.z - 12.0);
                cam.rotation.z = 0;
            } else {
                // Heroic front-3/4 escape framing: Luke foreground-right, Falcon upper-left, Death Star & explosion dead-center background!
                const uSpace = clamp01((t - TRENCH_EXIT_T) / (DURATION - TRENCH_EXIT_T));
                let cx = lerp(10.0, 26.0, uSpace);
                let cy = lerp(5.2, 10.2, uSpace);
                let cz = lerp(18.0, 74.0, uSpace);

                // Damped cinematic camera shake when the Death Star explodes (3.5s -> 4.7s)
                if (t >= BOOM_T) {
                    const bt = t - BOOM_T;
                    const shake = 1.65 * Math.exp(-bt * 2.6);
                    cx += Math.sin(bt * 47.0) * shake;
                    cy += Math.cos(bt * 53.0) * shake * 0.85;
                }

                cam.position.set(cx, cy, cz);
                const lookX = lerp(-6.0, -3.0, uSpace);
                const lookY = lerp(3.5, 4.5, uSpace);
                cam.lookAt(lookX, lookY, -240.0);
                cam.rotation.z = 0;
            }
            if (cam.fov !== 65) {
                cam.fov = 65;
                if (typeof cam.updateProjectionMatrix === 'function') {
                    cam.updateProjectionMatrix();
                }
            }
        }

        updateCaptions(t);
    }

    const VictoryOutro = {
        DURATION: DURATION,

        isPlaying: function () {
            return active;
        },

        start: function (options) {
            opts = options || {};
            const scene = opts.scene;
            const cam = opts.camera;

            active = true;
            elapsed = 0;
            boomFired = false;
            trenchHidden = false;
            lastCaptionIdx = -1;

            if (cam && typeof cam.fov === 'number') {
                savedFov = cam.fov;
            }
            if (scene) {
                savedFog = scene.fog || null;
                scene.fog = null;
            }

            if (typeof opts.setCockpitVisible === 'function') opts.setCockpitVisible(false);
            if (typeof opts.setAmbientVisible === 'function') opts.setAmbientVisible(false);
            if (typeof opts.setTrenchVisible === 'function') opts.setTrenchVisible(true);

            ensureBuilt(scene);
            captureAndDimSceneLights(scene);

            outroRoot.visible = true;
            dsRig.group.visible = false;
            expRig.root.visible = false;

            updateFrame(0);
        },

        update: function (dt) {
            if (!active) return false;
            const safeDt = clamp(dt || 0, 0, 0.05);
            elapsed += safeDt;

            if (elapsed >= DURATION) {
                const doneCb = opts && opts.onComplete;
                this.stopAndHide();
                if (typeof doneCb === 'function') {
                    doneCb();
                }
                return false;
            }

            updateFrame(elapsed);
            return true;
        },

        stopAndHide: function () {
            const wasActive = active;
            active = false;
            elapsed = 0;
            boomFired = false;
            trenchHidden = false;
            lastCaptionIdx = -1;

            if (outroRoot) {
                outroRoot.visible = false;
            }
            if (expRig) {
                expRig.root.visible = false;
                expRig.flashLight.intensity = 0;
            }
            if (dsRig) {
                dsRig.group.visible = false;
            }

            restoreSceneLights();

            if (opts && opts.scene) {
                opts.scene.fog = savedFog;
            }
            if (opts && opts.camera && typeof opts.camera.fov === 'number') {
                opts.camera.fov = savedFov;
                if (typeof opts.camera.updateProjectionMatrix === 'function') {
                    opts.camera.updateProjectionMatrix();
                }
            }
            if (wasActive && opts) {
                if (typeof opts.setTrenchVisible === 'function') opts.setTrenchVisible(true);
                if (typeof opts.setCockpitVisible === 'function') opts.setCockpitVisible(true);
                if (typeof opts.setAmbientVisible === 'function') opts.setAmbientVisible(true);
            }
        }
    };

    window.VictoryOutro = VictoryOutro;
})();
