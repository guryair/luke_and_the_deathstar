// ============================================================================
// cockpit_ultimate.js — Unified Photorealistic Star Wars X-Wing Cockpit
// Synthesizes the signature strengths of all 4 user-selected references:
//   - #15 (EVERSPACE): Faceted beveled gunmetal struts, titanium rails & cyan glass brackets
//   - #25 (X-Wing Combat): Heavy weathered rivets/brackets, upper-left green CRT radar
//                          & glowing red Aurebesh targeting telemetry
//   - #29 (X-Wing Consoles): Wrap-around angled side consoles with backlit LED matrices,
//                            rotary dials & dual live central CRTs (trench grid + power bars)
//   - #30 (X-Wing Hyperspace): Dramatic electric-blue rim lighting, matte dark-slate
//                              cowling, cobalt clearcoat glass & luminous X-Wing shield orb
// Keeps the existing game.js pilot hands (`buildPilotHand`) 100% untouched!
// Registers: window.UltimateCockpit = { build(opts) }
// ============================================================================
(function (global) {
    'use strict';

    function createCanvasTex(w, h) {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        const tex = new THREE.CanvasTexture(canvas);
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        if (typeof THREE.sRGBEncoding !== 'undefined') {
            tex.encoding = THREE.sRGBEncoding;
        }
        return { canvas, ctx, tex };
    }

    // Helper: Faceted beveled canopy strut with brushed-titanium specular rail & machined bolt recesses (#15 + #25)
    function createFacetedStrut(p1, p2, width, depth, mainMat, railMat, rivetMat) {
        const strut = new THREE.Group();
        const dir = new THREE.Vector3().subVectors(p2, p1);
        const len = dir.length();
        const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);

        strut.position.copy(mid);
        strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());

        const beam = new THREE.Mesh(new THREE.BoxGeometry(width, len, depth), mainMat);
        strut.add(beam);

        // Specular titanium inner chamfer catching blue rim light
        const innerRail = new THREE.Mesh(new THREE.BoxGeometry(width * 0.30, len * 0.985, depth * 0.34), railMat);
        innerRail.position.set(0, 0, depth * 0.42);
        strut.add(innerRail);

        // Stepped outer armor flange
        const flange = new THREE.Mesh(new THREE.BoxGeometry(width * 1.18, len * 0.95, depth * 0.26), mainMat);
        flange.position.set(0, 0, -depth * 0.36);
        strut.add(flange);

        // Machined bolt recesses along inner face
        if (rivetMat && len > 0.45) {
            const count = Math.min(5, Math.max(2, Math.floor(len / 0.28)));
            const boltGeo = new THREE.CylinderGeometry(width * 0.13, width * 0.13, 0.008, 10);
            boltGeo.rotateX(Math.PI / 2);
            for (let i = 0; i < count; i++) {
                const t = -0.38 + (i / Math.max(1, count - 1)) * 0.76;
                const bolt = new THREE.Mesh(boltGeo, rivetMat);
                bolt.position.set(0, t * len, depth * 0.54);
                strut.add(bolt);
            }
        }
        return strut;
    }

    // Subtle cobalt glass reflection streaks, micro-scratches & peripheral cyan HUD edge brackets (#15 + #30)
    function createGlassOverlayTex() {
        const pair = createCanvasTex(512, 256);
        const ctx = pair.ctx;
        ctx.clearRect(0, 0, 512, 256);

        // Soft electric-blue vignette strictly along outer margins (center sightline 100% clear!)
        const edgeGrad = ctx.createRadialGradient(256, 128, 96, 256, 128, 286);
        edgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
        edgeGrad.addColorStop(0.68, 'rgba(38, 152, 255, 0.04)');
        edgeGrad.addColorStop(1, 'rgba(92, 198, 255, 0.22)');
        ctx.fillStyle = edgeGrad;
        ctx.fillRect(0, 0, 512, 256);

        // Diagonal specular reflection glints near left & right borders
        const streaks = [
            { x: 56,  y: 12, w: 22, h: 210, a: 0.14 },
            { x: 92,  y: 26, w: 7,  h: 175, a: 0.11 },
            { x: 416, y: 18, w: 18, h: 195, a: 0.13 },
            { x: 446, y: 34, w: 6,  h: 155, a: 0.10 }
        ];
        ctx.save();
        ctx.translate(256, 128);
        ctx.rotate(-0.24);
        ctx.translate(-256, -128);
        for (let i = 0; i < streaks.length; i++) {
            const s = streaks[i];
            const g = ctx.createLinearGradient(s.x, s.y, s.x + s.w, s.y);
            g.addColorStop(0, 'rgba(150, 225, 255, 0)');
            g.addColorStop(0.5, 'rgba(190, 240, 255, ' + s.a + ')');
            g.addColorStop(1, 'rgba(150, 225, 255, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(s.x, s.y, s.w, s.h);
        }
        ctx.restore();

        // Delicate peripheral cyan HUD bracket lines near glass edges (#15)
        ctx.strokeStyle = 'rgba(105, 212, 255, 0.22)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(32, 38); ctx.lineTo(18, 54); ctx.lineTo(18, 202); ctx.lineTo(34, 218);
        ctx.moveTo(480, 38); ctx.lineTo(494, 54); ctx.lineTo(494, 202); ctx.lineTo(478, 218);
        ctx.stroke();

        // Fine canopy scratches catching blue rim light
        ctx.strokeStyle = 'rgba(200, 238, 255, 0.11)';
        ctx.lineWidth = 1;
        [[42, 62, 74, 88], [66, 140, 92, 162], [412, 54, 444, 72], [435, 130, 466, 152]].forEach(sc => {
            ctx.beginPath();
            ctx.moveTo(sc[0], sc[1]);
            ctx.lineTo(sc[2], sc[3]);
            ctx.stroke();
        });

        pair.tex.needsUpdate = true;
        return pair.tex;
    }

    // 1. Upper-Left Circular Green CRT Radar Scope (#25 + #29)
    function drawRadarScope(ctx, w, h, nowSec, state) {
        const cx = w * 0.5;
        const cy = h * 0.5;
        const r = w * 0.46;

        const bg = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
        bg.addColorStop(0, '#0d3e22');
        bg.addColorStop(0.75, '#072414');
        bg.addColorStop(1, '#021008');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        ctx.strokeStyle = 'rgba(70, 238, 135, 0.36)';
        ctx.lineWidth = 1.5;
        [0.28, 0.58, 0.92].forEach(k => {
            ctx.beginPath();
            ctx.arc(cx, cy, r * k, 0, Math.PI * 2);
            ctx.stroke();
        });

        ctx.strokeStyle = 'rgba(70, 238, 135, 0.22)';
        ctx.beginPath();
        ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
        ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
        ctx.stroke();

        // Rotating phosphor sweep wedge
        const sweep = (nowSec * 1.9) % (Math.PI * 2);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(sweep);
        const wedge = ctx.createLinearGradient(0, 0, r, 0);
        wedge.addColorStop(0, 'rgba(92, 255, 150, 0.06)');
        wedge.addColorStop(1, 'rgba(110, 255, 168, 0.36)');
        ctx.fillStyle = wedge;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r * 0.94, -0.40, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(155, 255, 195, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(r * 0.94, 0);
        ctx.stroke();
        ctx.restore();

        // Moving crimson enemy TIE blips + green allied dots
        [
            { a: nowSec * 0.48 + 0.7, d: 0.42, col: '#ff4b4b', sz: 4.5 },
            { a: -nowSec * 0.34 + 2.4, d: 0.68, col: '#ff4b4b', sz: 4.5 },
            { a: nowSec * 0.30 + 4.2, d: 0.54, col: '#ffd54f', sz: 4.0 },
            { a: -nowSec * 0.50 + 5.1, d: 0.30, col: '#69f0ae', sz: 3.5 }
        ].forEach(b => {
            ctx.fillStyle = b.col;
            ctx.beginPath();
            ctx.arc(cx + Math.cos(b.a) * r * b.d, cy + Math.sin(b.a) * r * b.d, b.sz, 0, Math.PI * 2);
            ctx.fill();
        });

        if (state && state.portInRange) {
            ctx.strokeStyle = '#ffd54f';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cx, cy - r * 0.34, 10 + Math.sin(nowSec * 8) * 3, 0, Math.PI * 2);
            ctx.stroke();
        }

        ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
        for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1.5);
    }

    // 2. Upper-Right Luminous Emerald X-Wing Tactical Shield Orb (#29 + #30)
    function drawShieldOrb(ctx, w, h, nowSec, state) {
        const cx = w * 0.5;
        const cy = h * 0.5;
        const r = w * 0.44;
        const shields = state && typeof state.shields === 'number' ? Math.max(0, Math.min(100, state.shields)) : 100;
        const ratio = shields / 100;
        const low = ratio < 0.35;
        const pulse = 0.85 + 0.15 * Math.sin(nowSec * (low ? 9 : 3));

        const hue = ratio > 0.55 ? '#28ff88' : (ratio > 0.30 ? '#ffca28' : '#ff4444');
        const bg = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
        bg.addColorStop(0, low ? '#44120c' : '#0d3f28');
        bg.addColorStop(0.75, low ? '#210705' : '#051e14');
        bg.addColorStop(1, '#020906');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Dim full ring + live fore/aft shield arcs
        ctx.strokeStyle = 'rgba(80, 220, 150, 0.18)';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.86, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = hue;
        ctx.globalAlpha = pulse;
        ctx.lineWidth = 9;
        const arcHalf = Math.PI * 0.43 * Math.max(0.14, ratio);
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.86, -Math.PI / 2 - arcHalf, -Math.PI / 2 + arcHalf);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.86, Math.PI / 2 - arcHalf, Math.PI / 2 + arcHalf);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Crisp glowing top-down X-Wing silhouette inside shield orb
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = low ? '#ffd0c4' : '#e8fff2';
        ctx.beginPath();
        ctx.moveTo(0, -34); ctx.lineTo(5, -8); ctx.lineTo(8, 24);
        ctx.lineTo(-8, 24); ctx.lineTo(-5, -8); ctx.closePath();
        ctx.fill();
        ctx.fillRect(-34, 4, 68, 10);
        ctx.fillRect(-36, -16, 4, 32);
        ctx.fillRect(32, -16, 4, 32);
        ctx.restore();
    }

    // 3. Center-Left Live Episode IV Trench Targeting Computer CRT (#25 + #29)
    function drawTrenchCRT(ctx, w, h, nowSec, state) {
        const speed = state && state.speed ? state.speed : 550;
        const dist = state && typeof state.distanceToPort === 'number' ? Math.max(0, Math.round(state.distanceToPort)) : 5500;
        const portInRange = !!(state && state.portInRange);
        const scroll = (nowSec * 1.45 * (speed / 550)) % 1;

        ctx.fillStyle = '#04100c';
        ctx.fillRect(0, 0, w, h);

        // Perspective Death Star trench wireframe lines
        const vx = w * 0.5;
        const vy = h * 0.44;
        ctx.strokeStyle = portInRange ? 'rgba(255, 213, 79, 0.85)' : 'rgba(64, 224, 160, 0.65)';
        ctx.lineWidth = 1.6;
        // Longitudinal converging trench edges
        [[0, h], [w, h], [0, h * 0.14], [w, h * 0.14], [w * 0.25, h], [w * 0.75, h]].forEach(([px, py]) => {
            ctx.beginPath();
            ctx.moveTo(vx, vy);
            ctx.lineTo(px, py);
            ctx.stroke();
        });
        // Scrolling depth ribs
        for (let i = 0; i < 6; i++) {
            const k = Math.pow((i + scroll) / 6, 1.7);
            const hw = w * 0.5 * k;
            const hh = h * 0.54 * k;
            ctx.beginPath();
            ctx.moveTo(vx - hw, vy - hh * 0.55);
            ctx.lineTo(vx - hw, vy + hh);
            ctx.lineTo(vx + hw, vy + hh);
            ctx.lineTo(vx + hw, vy - hh * 0.55);
            ctx.stroke();
        }

        // Center target lock brackets
        const lockCol = portInRange ? '#ff5252' : '#ffd54f';
        ctx.strokeStyle = lockCol;
        ctx.lineWidth = 2.2;
        const br = portInRange ? 18 + Math.sin(nowSec * 10) * 4 : 16;
        ctx.strokeRect(vx - br, vy - br, br * 2, br * 2);

        // Distance telemetry readout
        ctx.fillStyle = portInRange ? '#ffea00' : '#76ffbd';
        ctx.font = 'bold 18px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(portInRange ? 'LOCKED · FIRE' : `${String(dist).padStart(4, '0')} M`, vx, h - 10);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
        for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
    }

    // 4. Center-Right Live Red/Amber/Cyan Tactical Telemetry & Power MFD (#15 + #25 + #30)
    function drawTelemetryCRT(ctx, w, h, nowSec, state) {
        const shields = state && typeof state.shields === 'number' ? Math.max(0, Math.min(100, Math.round(state.shields))) : 100;
        const speed = state && state.speed ? Math.round(state.speed) : 550;
        const speedRatio = Math.max(0, Math.min(1, (speed - 180) / 820));
        const missiles = state && typeof state.missilesLeft === 'number' ? state.missilesLeft : 3;
        const evades = state && typeof state.evadesLeft === 'number' ? state.evadesLeft : 2;

        const bg = ctx.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#100a14');
        bg.addColorStop(1, '#071320');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        // Header strip (red Aurebesh-style callout from #25)
        ctx.fillStyle = '#ff5252';
        ctx.font = 'bold 15px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('RED-5 // SYS', 12, 22);
        ctx.fillStyle = '#40c4ff';
        ctx.textAlign = 'right';
        ctx.fillText(`${speed} KPS`, w - 12, 22);

        // 3 Live power / systems bars (SHD / ENG / WEP)
        const bars = [
            { label: 'SHD', val: shields / 100, col: shields < 35 ? '#ff5252' : '#40c4ff' },
            { label: 'ENG', val: 0.25 + speedRatio * 0.75, col: '#ff9100' },
            { label: 'WEP', val: 0.78 + Math.sin(nowSec * 3.5) * 0.12, col: '#ff3d57' }
        ];
        bars.forEach((b, idx) => {
            const y = 38 + idx * 24;
            ctx.fillStyle = '#cfd8dc';
            ctx.font = 'bold 13px monospace';
            ctx.textAlign = 'left';
            ctx.fillText(b.label, 12, y + 12);
            ctx.fillStyle = 'rgba(255,255,255,0.10)';
            ctx.fillRect(48, y + 2, w - 62, 12);
            ctx.fillStyle = b.col;
            ctx.fillRect(48, y + 2, Math.max(4, (w - 62) * b.val), 12);
        });

        // Bottom ordnance & boost status row
        ctx.fillStyle = '#ffd54f';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`MSL:${missiles}  BST:${evades}`, 12, h - 10);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
        for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
    }

    function build(opts) {
        const o = opts || {};
        const cockpitMetalTex = o.cockpitMetalTex || null;
        const leatherGloveTex = o.leatherGloveTex || null;
        const buildPilotHand = o.buildPilotHand;

        const cockpit = new THREE.Group();
        cockpit.name = 'cockpit_ultimate';

        // === Photorealistic Materials (Matte Slate #30 + Weathered Steel #25/#29 + Titanium Trim #15) ===
        const matteSlateMat = new THREE.MeshStandardMaterial({
            map: cockpitMetalTex,
            bumpMap: cockpitMetalTex,
            bumpScale: 0.012,
            color: 0x1d2736,
            roughness: 0.52,
            metalness: 0.64
        });
        const darkArmorMat = new THREE.MeshStandardMaterial({
            map: cockpitMetalTex,
            bumpMap: cockpitMetalTex,
            bumpScale: 0.014,
            color: 0x131a24,
            roughness: 0.48,
            metalness: 0.68
        });
        const consoleMat = new THREE.MeshStandardMaterial({
            map: cockpitMetalTex,
            bumpMap: cockpitMetalTex,
            bumpScale: 0.010,
            color: 0x2a3648,
            roughness: 0.54,
            metalness: 0.60
        });
        const oliveFlankMat = new THREE.MeshStandardMaterial({
            map: cockpitMetalTex,
            bumpMap: cockpitMetalTex,
            bumpScale: 0.011,
            color: 0x263532,
            roughness: 0.55,
            metalness: 0.54
        });
        const titaniumRailMat = new THREE.MeshStandardMaterial({
            color: 0x8ba8c7,
            roughness: 0.28,
            metalness: 0.86
        });
        const metalMat = new THREE.MeshStandardMaterial({
            color: 0xa6b2c0,
            roughness: 0.32,
            metalness: 0.82
        });
        const copperTrimMat = new THREE.MeshStandardMaterial({
            color: 0xb87333,
            roughness: 0.42,
            metalness: 0.76
        });
        const gripRubberMat = new THREE.MeshStandardMaterial({
            map: leatherGloveTex,
            color: 0x1a1e24,
            roughness: 0.78,
            metalness: 0.10
        });

        // === 1. Faceted Canopy Struts & Lightweight Translucent Cobalt Glass (zero clearcoat stall!) ===
        const frontGlassMat = new THREE.MeshStandardMaterial({
            color: 0x3b9eff,
            transparent: true,
            opacity: 0.14,
            roughness: 0.12,
            metalness: 0.25,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const sideGlassMat = new THREE.MeshStandardMaterial({
            color: 0x2278d8,
            transparent: true,
            opacity: 0.17,
            roughness: 0.12,
            metalness: 0.25,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const glassOverlayMat = new THREE.MeshBasicMaterial({
            map: createGlassOverlayTex(),
            transparent: true,
            opacity: 0.68,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
            depthWrite: false
        });

        const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.34, 1.44), frontGlassMat);
        frontGlass.position.set(0, 0.14, 8.94);
        cockpit.add(frontGlass);

        const glassOverlay = new THREE.Mesh(new THREE.PlaneGeometry(2.32, 1.42), glassOverlayMat);
        glassOverlay.position.set(0, 0.14, 8.946);
        cockpit.add(glassOverlay);

        [-1, 1].forEach(side => {
            const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 1.46), sideGlassMat);
            sideGlass.position.set(side * 1.44, 0.10, 9.26);
            sideGlass.rotation.y = -side * 0.65;
            cockpit.add(sideGlass);
        });

        // Faceted beveled A-pillar canopy struts + upper crown bar + angled upper corner gussets
        cockpit.add(createFacetedStrut(
            new THREE.Vector3(-1.28, -0.58, 9.02),
            new THREE.Vector3(-0.96,  0.80, 8.94),
            0.082, 0.095, darkArmorMat, titaniumRailMat, metalMat
        ));
        cockpit.add(createFacetedStrut(
            new THREE.Vector3( 1.28, -0.58, 9.02),
            new THREE.Vector3( 0.96,  0.80, 8.94),
            0.082, 0.095, darkArmorMat, titaniumRailMat, metalMat
        ));
        cockpit.add(createFacetedStrut(
            new THREE.Vector3(-0.98, 0.79, 8.94),
            new THREE.Vector3( 0.98, 0.79, 8.94),
            0.068, 0.092, darkArmorMat, titaniumRailMat, metalMat
        ));

        // Weathered canopy latch brackets on left & right struts (#25)
        [-1, 1].forEach(side => {
            const latch = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.085, 0.065), consoleMat);
            latch.position.set(side * 1.11, 0.16, 9.00);
            latch.rotation.z = -side * 0.22;
            cockpit.add(latch);

            // Side window sill rail
            const sill = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.78), matteSlateMat);
            sill.position.set(side * 1.24, -0.44, 9.26);
            sill.rotation.y = -side * 0.32;
            cockpit.add(sill);
        });

        // === 2. Sculpted Matte-Slate Glare Shield & Lower Instrument Cowling (#15 + #25 + #30) ===
        const dashBase = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.36, 0.88), matteSlateMat);
        dashBase.position.set(0, -0.55, 9.02);
        dashBase.rotation.x = 0.13;
        cockpit.add(dashBase);

        const dashRim = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.046, 0.13), darkArmorMat);
        dashRim.position.set(0, -0.37, 8.63);
        cockpit.add(dashRim);

        // Specular titanium lip along top edge of glare shield
        const dashTrim = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.010, 0.022), titaniumRailMat);
        dashTrim.position.set(0, -0.346, 8.69);
        cockpit.add(dashTrim);

        // Center brow micro-LED annunciator strip tucked crisply above the twin central CRTs (#29 + #30)
        const browStrip = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.024, 0.044), darkArmorMat);
        browStrip.position.set(0, -0.172, 8.63);
        cockpit.add(browStrip);
        const browLedColors = [0xff3d57, 0xff3d57, 0xffab00, 0x00e676, 0x40c4ff, 0x00e676, 0xffab00, 0xff3d57, 0xff3d57];
        const browLeds = [];
        browLedColors.forEach((col, i) => {
            const ledMat = new THREE.MeshBasicMaterial({ color: col });
            const led = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.009, 0.010), ledMat);
            led.position.set(-0.22 + i * 0.055, -0.172, 8.653);
            cockpit.add(led);
            browLeds.push(led);
        });

        // === 3. Dual Signature Hooded Circular Scopes: Compact 192x192 Canvases (staggered uploads!) ===
        const radarCanvas = createCanvasTex(192, 192);
        const shieldCanvas = createCanvasTex(192, 192);

        // Upper-Left Hooded Green CRT Radar Scope (100% unobstructed between left hand & left CRT!)
        const leftPodGroup = new THREE.Group();
        leftPodGroup.position.set(-0.42, -0.235, 8.64);
        leftPodGroup.rotation.y = 0.22;
        leftPodGroup.rotation.x = -0.12;
        const podHousingGeo = new THREE.CylinderGeometry(0.082, 0.090, 0.088, 22);
        podHousingGeo.rotateX(Math.PI / 2);
        const leftPodHousing = new THREE.Mesh(podHousingGeo, darkArmorMat);
        const leftBezel = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.010, 10, 24), titaniumRailMat);
        leftBezel.position.z = 0.044;
        const leftScreen = new THREE.Mesh(
            new THREE.CircleGeometry(0.071, 24),
            new THREE.MeshBasicMaterial({ map: radarCanvas.tex })
        );
        leftScreen.position.z = 0.046;
        leftPodGroup.add(leftPodHousing, leftBezel, leftScreen);
        cockpit.add(leftPodGroup);

        // Upper-Right Hooded Luminous Emerald X-Wing Shield Orb (100% unobstructed between right CRT & flight stick!)
        const rightPodGroup = new THREE.Group();
        rightPodGroup.position.set(0.41, -0.235, 8.64);
        rightPodGroup.rotation.y = -0.22;
        rightPodGroup.rotation.x = -0.12;
        const rightPodHousing = new THREE.Mesh(podHousingGeo, darkArmorMat);
        const rightBezel = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.010, 10, 24), titaniumRailMat);
        rightBezel.position.z = 0.044;
        const rightScreen = new THREE.Mesh(
            new THREE.CircleGeometry(0.071, 24),
            new THREE.MeshBasicMaterial({ map: shieldCanvas.tex })
        );
        rightScreen.position.z = 0.046;
        rightPodGroup.add(rightPodHousing, rightBezel, rightScreen);
        cockpit.add(rightPodGroup);

        // === 4. Dual Recessed Central Live CRTs: Compact 256x128 Canvases (staggered uploads!) ===
        const trenchCRT = createCanvasTex(256, 128);
        const telemetryCRT = createCanvasTex(256, 128);

        [
            { x: -0.155, tex: trenchCRT.tex, rotY: 0.06 },
            { x:  0.155, tex: telemetryCRT.tex, rotY: -0.06 }
        ].forEach(scr => {
            const crtGroup = new THREE.Group();
            crtGroup.position.set(scr.x, -0.245, 8.63);
            crtGroup.rotation.x = -0.18;
            crtGroup.rotation.y = scr.rotY;
            const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.285, 0.142, 0.052), darkArmorMat);
            const trim = new THREE.Mesh(new THREE.BoxGeometry(0.275, 0.134, 0.010), titaniumRailMat);
            trim.position.z = 0.024;
            const face = new THREE.Mesh(
                new THREE.PlaneGeometry(0.254, 0.114),
                new THREE.MeshBasicMaterial({ map: scr.tex })
            );
            face.position.z = 0.031;
            crtGroup.add(bezel, trim, face);
            cockpit.add(crtGroup);
        });

        // === 5. Wrap-Around Angled Left & Right Metallic Side Consoles with LED Matrices & Rotary Dials (#29 + #30) ===
        // Left Side Console (multi-color backlit LED matrix + copper-ringed rotary dial visibly framing left sill!)
        const leftConsole = new THREE.Group();
        leftConsole.position.set(-0.92, -0.33, 8.86);
        leftConsole.rotation.y = 0.62;
        leftConsole.rotation.x = 0.24;
        const leftPanel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.56), consoleMat);
        leftConsole.add(leftPanel);

        const leftLedPalette = [0x40c4ff, 0x00e676, 0xffab00, 0xff5252, 0x29b6f6, 0x69f0ae];
        for (let r = 0; r < 3; r++) {
            for (let c = 0; c < 4; c++) {
                const lCol = leftLedPalette[(r * 4 + c) % leftLedPalette.length];
                const led = new THREE.Mesh(
                    new THREE.BoxGeometry(0.036, 0.018, 0.026),
                    new THREE.MeshStandardMaterial({ color: lCol, emissive: lCol, emissiveIntensity: 0.78, roughness: 0.3 })
                );
                led.position.set(-0.11 + c * 0.055, 0.046, -0.14 + r * 0.068);
                leftConsole.add(led);
            }
        }
        // Copper-ringed rotary knob on left flank (#29)
        const lDialBase = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.022, 16), copperTrimMat);
        lDialBase.position.set(-0.08, 0.048, 0.13);
        const lDialCap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.034, 14), darkArmorMat);
        lDialCap.position.set(-0.08, 0.062, 0.13);
        leftConsole.add(lDialBase, lDialCap);
        cockpit.add(leftConsole);

        // Right Side Console (olive-slate weathered flank plate #30 + 3 chunky rotary dials #29 + status bars visibly framing right sill!)
        const rightConsole = new THREE.Group();
        rightConsole.position.set(0.92, -0.33, 8.86);
        rightConsole.rotation.y = -0.62;
        rightConsole.rotation.x = 0.24;
        const rightPanel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.56), oliveFlankMat);
        rightConsole.add(rightPanel);

        [-0.12, 0.0, 0.12].forEach((dz, i) => {
            const dialCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.022, 16), metalMat);
            dialCollar.position.set(0.06, 0.046, dz);
            const dialKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.034, 12), darkArmorMat);
            dialKnob.position.set(0.06, 0.062, dz);
            rightConsole.add(dialCollar, dialKnob);

            const stCol = i === 0 ? 0x00e5ff : (i === 1 ? 0x69f0ae : 0xffab00);
            const stBar = new THREE.Mesh(
                new THREE.BoxGeometry(0.095, 0.014, 0.022),
                new THREE.MeshBasicMaterial({ color: stCol })
            );
            stBar.position.set(-0.08, 0.046, dz);
            rightConsole.add(stBar);
        });
        cockpit.add(rightConsole);

        // === 6. 5 Interactive Backlit Tactile Console Switches (Exact positions for existing leftHand reach!) ===
        const switches = {};
        const switchSpecs = [
            { key: 'SHIFT', x: -0.32, y: -0.34, z: 8.80, color: 0x1e88e5 },
            { key: 'CTRL',  x: -0.17, y: -0.33, z: 8.77, color: 0x7cb342 },
            { key: 'ALT',   x: -0.02, y: -0.33, z: 8.76, color: 0xfb8c00 },
            { key: 'TAB',   x:  0.13, y: -0.33, z: 8.77, color: 0x29b6f6 },
            { key: 'ENTER', x:  0.28, y: -0.34, z: 8.80, color: 0x00c853 }
        ];
        switchSpecs.forEach(sw => {
            const housing = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.048, 0.115), darkArmorMat);
            housing.position.set(sw.x, sw.y - 0.02, sw.z);
            cockpit.add(housing);

            const btnMat = new THREE.MeshStandardMaterial({
                color: sw.color,
                emissive: sw.color,
                emissiveIntensity: 0.55,
                roughness: 0.32,
                metalness: 0.20
            });
            const btn = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.044, 0.078), btnMat);
            btn.position.set(sw.x, sw.y + 0.015, sw.z);
            cockpit.add(btn);
            switches[sw.key] = {
                mesh: btn,
                baseColor: sw.color,
                pos: new THREE.Vector3(sw.x, sw.y + 0.075, sw.z + 0.07)
            };
        });

        // === 7. Left Side Throttle Quadrant & Moving Throttle Lever (Exact geometry for untouched leftHand!) ===
        const throttleTrack = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.12, 0.35), darkArmorMat);
        throttleTrack.position.set(-0.56, -0.44, 9.02);
        cockpit.add(throttleTrack);

        const throttleSlot = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.014, 0.27), new THREE.MeshBasicMaterial({ color: 0x05080d }));
        throttleSlot.position.set(-0.56, -0.378, 9.02);
        cockpit.add(throttleSlot);

        [-0.08, -0.025, 0.03, 0.085].forEach((tz, i) => {
            const tick = new THREE.Mesh(
                new THREE.BoxGeometry(0.020, 0.004, 0.008),
                new THREE.MeshBasicMaterial({ color: i === 0 ? 0xff7043 : 0x40c4ff })
            );
            tick.position.set(-0.495, -0.376, 9.02 + tz);
            cockpit.add(tick);
        });

        const throttlePivot = new THREE.Group();
        throttlePivot.position.set(-0.56, -0.42, 9.04);
        const throttleStem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.22, 10), metalMat);
        throttleStem.position.y = 0.10;
        const throttleHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 12), gripRubberMat);
        throttleHandle.rotation.z = Math.PI / 2;
        throttleHandle.position.y = 0.20;
        throttlePivot.add(throttleStem, throttleHandle);
        cockpit.add(throttlePivot);

        // === 8. Right Side Contoured X-Wing HOTAS Control Stick (Exact geometry for untouched rightHand!) ===
        const stickPivot = new THREE.Group();
        stickPivot.position.set(0.42, -0.50, 9.04);

        const bootMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, 0.08, 14), gripRubberMat);
        bootMesh.position.y = 0.03;
        const stickShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.16, 12), metalMat);
        stickShaft.position.y = 0.11;
        const stickGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.030, 0.17, 14), gripRubberMat);
        stickGrip.position.y = 0.25;
        const stickHead = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.055, 0.078), darkArmorMat);
        stickHead.position.set(0, 0.34, -0.012);
        const triggerMat = new THREE.MeshStandardMaterial({
            color: 0xd50000,
            emissive: 0x8b0000,
            emissiveIntensity: 0.55,
            roughness: 0.35
        });
        const triggerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.048, 0.038), triggerMat);
        triggerMesh.position.set(0, 0.30, -0.052);
        stickPivot.add(bootMesh, stickShaft, stickGrip, stickHead, triggerMesh);
        cockpit.add(stickPivot);

        // === 9. Attach Existing Untouched Pilot Hands from game.js (`buildPilotGlovedHand`)! ===
        let rightHand = null;
        let leftHand = null;
        if (typeof buildPilotHand === 'function') {
            rightHand = buildPilotHand(true, 'STICK');
            rightHand.scale.set(1.18, 1.18, 1.18);
            rightHand.position.set(0.038, 0.255, 0.026);
            stickPivot.add(rightHand);

            leftHand = buildPilotHand(false, 'THROTTLE');
            leftHand.scale.set(1.18, 1.18, 1.18);
            leftHand.position.set(-0.56, -0.21, 9.06);
            cockpit.add(leftHand);
        }

        // Initial draw of all 4 live screens (zero extra PointLights here — uses single scene cockpitLight for silky 60fps!)
        drawRadarScope(radarCanvas.ctx, 192, 192, 0, null);
        radarCanvas.tex.needsUpdate = true;
        drawShieldOrb(shieldCanvas.ctx, 192, 192, 0, null);
        shieldCanvas.tex.needsUpdate = true;
        drawTrenchCRT(trenchCRT.ctx, 256, 128, 0, null);
        trenchCRT.tex.needsUpdate = true;
        drawTelemetryCRT(telemetryCRT.ctx, 256, 128, 0, null);
        telemetryCRT.tex.needsUpdate = true;

        // Staggered ~5.5fps live instrument updates (ONLY 1 compact canvas uploaded per 180ms tick — zero GPU frame stalls!)
        let lastDrawMs = 0;
        let nextScreenIdx = 0;
        function updateExtra(dt, now, state) {
            if (now - lastDrawMs < 180) return;
            lastDrawMs = now;
            const nowSec = now * 0.001;

            if (nextScreenIdx === 0) {
                drawRadarScope(radarCanvas.ctx, 192, 192, nowSec, state);
                radarCanvas.tex.needsUpdate = true;
            } else if (nextScreenIdx === 1) {
                drawShieldOrb(shieldCanvas.ctx, 192, 192, nowSec, state);
                shieldCanvas.tex.needsUpdate = true;
            } else if (nextScreenIdx === 2) {
                drawTrenchCRT(trenchCRT.ctx, 256, 128, nowSec, state);
                trenchCRT.tex.needsUpdate = true;
            } else {
                drawTelemetryCRT(telemetryCRT.ctx, 256, 128, nowSec, state);
                telemetryCRT.tex.needsUpdate = true;
            }
            nextScreenIdx = (nextScreenIdx + 1) % 4;

            const activeLed = Math.floor(nowSec * 3.5) % browLeds.length;
            for (let i = 0; i < browLeds.length; i++) {
                browLeds[i].scale.y = i === activeLed ? 1.35 : 0.9;
            }
        }

        return {
            group: cockpit,
            stickPivot,
            throttlePivot,
            rightHand,
            leftHand,
            fireTriggerMesh: triggerMesh,
            switches,
            updateExtra
        };
    }

    global.UltimateCockpit = { build };
})(window);
