// ============================================================================
// לוק סקייווקר: המתקפה על כוכב המוות - Three.js 3D Game
// כולל אויבים רודפים ויורים + פתח הפליטה התרמי והטלת פצצה במקש ENTER!
// ============================================================================

// --- Web Audio Synthesizer (No external audio files required) ---
class StarWarsAudio {
    constructor() {
        this.ctx = null;
        this.engineOsc = null;
        this.engineGain = null;
        this.noiseBuffer = null;
    }

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioCtx();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
        if (!this.noiseBuffer) {
            const bufferSize = Math.floor(this.ctx.sampleRate * 2.0);
            const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            this.noiseBuffer = buffer;
        }
        this.startEngineHum();
    }

    startEngineHum() {
        if (!this.ctx || this.engineOsc) return;
        this.engineOsc = this.ctx.createOscillator();
        this.engineGain = this.ctx.createGain();
        this.engineOsc.type = 'sawtooth';
        this.engineOsc.frequency.value = 55;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 160;

        this.engineGain.gain.value = 0.04;
        this.engineOsc.connect(filter);
        filter.connect(this.engineGain);
        this.engineGain.connect(this.ctx.destination);
        this.engineOsc.start();
    }

    updateEngineSpeed(speedRatio) {
        if (!this.engineOsc || !this.ctx) return;
        const targetFreq = 45 + speedRatio * 65;
        this.engineOsc.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.08);
        this.engineGain.gain.setTargetAtTime(0.025 + speedRatio * 0.045, this.ctx.currentTime, 0.08);
    }

    stopEngine() {
        if (this.engineGain && this.ctx) {
            this.engineGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.1);
        }
    }

    playLaser() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(820, now);
        osc.frequency.exponentialRampToValueAtTime(115, now + 0.15);

        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.16);
    }

    playEnemyLaser() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'square';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.12);

        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.13);
    }

    playBombDrop() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1150, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.55);

        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.56);
    }

    playMissileLaunch() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(380, now);
        osc.frequency.exponentialRampToValueAtTime(1450, now + 0.22);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.42);

        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.43);
    }

    playFalconFlyby() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        // Roaring Falcon engine chord + rapid blue quad-cannon laser bursts
        [180, 270, 360].forEach(freq => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq * 1.4, now);
            osc.frequency.exponentialRampToValueAtTime(freq * 0.85, now + 1.4);
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 1.42);
        });

        // Blue laser cannon barrage sound
        for (let b = 0; b < 5; b++) {
            const t = now + 0.25 + b * 0.14;
            const lOsc = this.ctx.createOscillator();
            const lGain = this.ctx.createGain();
            lOsc.type = 'triangle';
            lOsc.frequency.setValueAtTime(1250, t);
            lOsc.frequency.exponentialRampToValueAtTime(210, t + 0.13);
            lGain.gain.setValueAtTime(0.18, t);
            lGain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
            lOsc.connect(lGain);
            lGain.connect(this.ctx.destination);
            lOsc.start(t);
            lOsc.stop(t + 0.14);
        }
    }

    playTargetLockBeep() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1320, now);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.09);
    }

    playEvadeWhoosh() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(260, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.22);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.45);
        gain.gain.setValueAtTime(0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.46);
    }

    playExplosion(big = false) {
        if (!this.ctx || !this.noiseBuffer) return;
        const duration = big ? 2.0 : 0.45;
        const now = this.ctx.currentTime;

        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(big ? 650 : 900, now);
        filter.frequency.exponentialRampToValueAtTime(55, now + duration);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(big ? 0.48 : 0.22, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start(now, 0, duration);
        noise.stop(now + duration + 0.02);
    }

    playDeathStarExplosion() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime + 0.01;

        // 1. Deep sub-bass seismic core boom
        const sub = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(118, now);
        sub.frequency.exponentialRampToValueAtTime(24, now + 2.4);
        subGain.gain.setValueAtTime(0.001, now);
        subGain.gain.linearRampToValueAtTime(0.56, now + 0.03);
        subGain.gain.exponentialRampToValueAtTime(0.0005, now + 2.6);
        sub.connect(subGain);
        subGain.connect(this.ctx.destination);
        sub.start(now);
        sub.stop(now + 2.65);

        // 2. Massive layered noise explosion + Praxis shockwave crackle (reusing cached noiseBuffer!)
        if (this.noiseBuffer) {
            const rumble = this.ctx.createBufferSource();
            rumble.buffer = this.noiseBuffer;
            rumble.loop = true;
            const rumbleLP = this.ctx.createBiquadFilter();
            rumbleLP.type = 'lowpass';
            rumbleLP.frequency.setValueAtTime(520, now);
            rumbleLP.frequency.exponentialRampToValueAtTime(42, now + 3.1);
            const rumbleGain = this.ctx.createGain();
            rumbleGain.gain.setValueAtTime(0.001, now);
            rumbleGain.gain.linearRampToValueAtTime(0.54, now + 0.025);
            rumbleGain.gain.exponentialRampToValueAtTime(0.0005, now + 3.15);
            rumble.connect(rumbleLP);
            rumbleLP.connect(rumbleGain);
            rumbleGain.connect(this.ctx.destination);
            rumble.start(now);
            rumble.stop(now + 3.2);

            const crackle = this.ctx.createBufferSource();
            crackle.buffer = this.noiseBuffer;
            crackle.loop = true;
            const crackleBP = this.ctx.createBiquadFilter();
            crackleBP.type = 'bandpass';
            crackleBP.frequency.setValueAtTime(1650, now);
            crackleBP.frequency.exponentialRampToValueAtTime(240, now + 1.55);
            crackleBP.Q.setValueAtTime(0.9, now);
            const crackleGain = this.ctx.createGain();
            crackleGain.gain.setValueAtTime(0.001, now);
            crackleGain.gain.linearRampToValueAtTime(0.36, now + 0.015);
            crackleGain.gain.exponentialRampToValueAtTime(0.0005, now + 1.6);
            crackle.connect(crackleBP);
            crackleBP.connect(crackleGain);
            crackleGain.connect(this.ctx.destination);
            crackle.start(now);
            crackle.stop(now + 1.65);
        }

        // 3. Triumphant Star Wars Victory Brass Fanfare Chord (Bb Major swelling out of the blast!)
        const fanfareStart = now + 0.72;
        const chordFreqs = [233.08, 293.66, 349.23, 466.16, 698.46]; // Bb3, D4, F4, Bb4, F5
        chordFreqs.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const filter = this.ctx.createBiquadFilter();
            const gain = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, fanfareStart);
            osc.detune.setValueAtTime((idx % 2 === 0 ? -5 : 5), fanfareStart);
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(850, fanfareStart);
            filter.frequency.exponentialRampToValueAtTime(2600, fanfareStart + 0.45);
            filter.frequency.exponentialRampToValueAtTime(1250, fanfareStart + 2.35);
            const peak = idx === 4 ? 0.075 : 0.095;
            gain.gain.setValueAtTime(0.0005, fanfareStart);
            gain.gain.linearRampToValueAtTime(peak, fanfareStart + 0.28);
            gain.gain.setValueAtTime(peak * 0.88, fanfareStart + 1.65);
            gain.gain.exponentialRampToValueAtTime(0.0005, fanfareStart + 2.45);
            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(fanfareStart);
            osc.stop(fanfareStart + 2.5);
        });
    }

    playR2Beep() {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const freqs = [1100, 1550, 920, 1800];
        freqs.forEach((f, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, now + idx * 0.065);
            gain.gain.setValueAtTime(0.08, now + idx * 0.065);
            gain.gain.exponentialRampToValueAtTime(0.001, now + (idx + 1) * 0.065);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now + idx * 0.065);
            osc.stop(now + (idx + 1) * 0.065);
        });
    }
}

const audio = new StarWarsAudio();

// --- Directions Configuration ---
const DIRECTIONS = {
    UP: {
        id: 'UP',
        label: 'ישר ▲',
        aimOffset: { x: 0, y: 0 },
        reticleOffset: { x: 0, y: 0 },
        hudId: 'dir-up',
        keyId: 'key-up'
    },
    DOWN: {
        id: 'DOWN',
        label: 'ישר ▼',
        aimOffset: { x: 0, y: 0 },
        reticleOffset: { x: 0, y: 0 },
        hudId: 'dir-down',
        keyId: 'key-down'
    },
    LEFT: {
        id: 'LEFT',
        label: 'שמאלה ◄',
        aimOffset: { x: -10.5, y: 0 },
        reticleOffset: { x: -65, y: 0 },
        hudId: 'dir-left',
        keyId: 'key-left'
    },
    RIGHT: {
        id: 'RIGHT',
        label: 'ימינה ►',
        aimOffset: { x: 10.5, y: 0 },
        reticleOffset: { x: 65, y: 0 },
        hudId: 'dir-right',
        keyId: 'key-right'
    }
};

// --- Game State ---
const INITIAL_DISTANCE = 5500;
const DIFFICULTY_SETTINGS = {
    easy: {
        spawnRateMul: 1.25,
        enemyFireMul: 1.35,
        damageMul: 0.65,
        maxEnemies: 5,
        waveSize: 5,
        waveDistances: [3000] // 1 wave of 5 enemy ships per game
    },
    normal: {
        spawnRateMul: 1.0,
        enemyFireMul: 1.0,
        damageMul: 1.0,
        maxEnemies: 6,
        waveSize: 8,
        waveDistances: [3900, 1950] // 2 waves of 8 enemy ships per game
    },
    hard: {
        spawnRateMul: 0.72,
        enemyFireMul: 0.72,
        damageMul: 1.4,
        maxEnemies: 8,
        waveSize: 10,
        waveDistances: [4250, 2800, 1400] // 3 waves of 10 enemy ships per game
    }
};

const state = {
    running: false,
    explodingDeathStar: false,
    bombInFlight: false,
    bombsLeft: 1,
    missilesLeft: 3,
    falconLeft: 1,
    falconEvent: null,
    evadesLeft: 2,        // Limited to 2 Shift evasions per game
    evadeTimer: 0,        // 3-second laser evasion timer when Shift is pressed
    wingmenLeft: 2,       // Limited to 2 Alt calls (2 X-Wing wingmen for 10s) per game
    wingmenTimer: 0,      // 10-second active timer for the 2 X-Wing wingmen
    wingmenFireTimer: 0,
    wavesTriggered: 0,    // Tracks how many enemy waves have spawned this game
    difficulty: 'normal',
    vaderSpawned: false,
    score: 0,
    shields: 100,
    distanceToPort: INITIAL_DISTANCE,
    portInRange: false,
    speed: 550,        // Controlled by W / S (range: 180 to 1000)
    minSpeed: 180,
    maxSpeed: 1000,
    shipX: 0,          // Ship position inside wider trench (-15.5 to 15.5)
    shipY: 0,          // Ship vertical position inside taller trench (-5.8 to 11.5)
    currentDir: 'UP',  // Active 4-way firing direction: UP, DOWN, LEFT, RIGHT
    lastFireTime: 0,
    fireCooldown: 110, // Smooth rapid-fire interval while holding or tapping Space
    lastPlayerHitTime: 0,
    lastBeepTime: 0,
    keys: {
        ArrowUp: false,
        ArrowDown: false,
        ArrowLeft: false,
        ArrowRight: false,
        KeyW: false,
        KeyS: false,
        Space: false,
        Enter: false
    },
    joystick: {
        active: false,
        x: 0,
        y: 0
    }
};

// --- DOM Elements ---
const shieldBar = document.getElementById('shield-bar');
const shieldText = document.getElementById('shield-text');
const evadeStatusVal = document.getElementById('evade-status-val');
const shiftBadge = document.getElementById('shift-badge');
const altBadge = document.getElementById('alt-badge');
const portProgressBar = document.getElementById('port-progress-bar');
const distanceVal = document.getElementById('distance-val');
const missileCountVal = document.getElementById('missile-count-val');
const wingmenCountVal = document.getElementById('wingmen-count-val');
const falconCountVal = document.getElementById('falcon-count-val');
const bombCountVal = document.getElementById('bomb-count-val');
const portLockVal = document.getElementById('port-lock-val');
const scoreDisplay = document.getElementById('score-display');
const r2Message = document.getElementById('r2-message');
const speedBar = document.getElementById('speed-bar');
const speedValue = document.getElementById('speed-value');
const activeDirLabel = document.getElementById('active-dir-label');
const crosshairBox = document.getElementById('crosshair-box');
const forceBanner = document.getElementById('force-banner');
const enterBadge = document.getElementById('enter-badge');
const computerScreen = document.getElementById('computer-screen');
const flashOverlay = document.getElementById('flash-overlay');
const cockpitOverlay = document.getElementById('cockpit-overlay');
const introCaption = document.getElementById('intro-caption');
const skipIntroBtn = document.getElementById('skip-intro-btn');

function setSkipIntroVisible(visible) {
    if (!skipIntroBtn) return;
    skipIntroBtn.classList.toggle('visible', !!visible);
}
const startScreen = document.getElementById('start-screen');
const endScreen = document.getElementById('end-screen');
const endTitle = document.getElementById('end-title');
const endSubtitle = document.getElementById('end-subtitle');
const endStats = document.getElementById('end-stats');

// --- Three.js Scene Setup ---
const container = document.getElementById('game-container');
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x08090c, 0.0028);

const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 1200);
camera.position.set(0, 0, 10);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
renderer.shadowMap.enabled = false;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.72;
renderer.outputEncoding = THREE.sRGBEncoding;
container.appendChild(renderer.domElement);
window.renderer = renderer;

// Lightweight BufferGeometry merger (slashes draw calls 7x-10x with zero external dependencies!)
function mergeStaticGeos(geos) {
    const nonIdx = [];
    let totalVerts = 0;
    for (let i = 0; i < geos.length; i++) {
        const g = geos[i].index ? geos[i].toNonIndexed() : geos[i];
        if (!g.attributes.normal) g.computeVertexNormals();
        totalVerts += g.attributes.position.count;
        nonIdx.push(g);
    }
    const pos = new Float32Array(totalVerts * 3);
    const norm = new Float32Array(totalVerts * 3);
    const uv = new Float32Array(totalVerts * 2);
    let pOff = 0;
    let uOff = 0;
    for (let i = 0; i < nonIdx.length; i++) {
        const g = nonIdx[i];
        const pArr = g.attributes.position.array;
        const nArr = g.attributes.normal.array;
        pos.set(pArr, pOff);
        norm.set(nArr, pOff);
        if (g.attributes.uv) {
            uv.set(g.attributes.uv.array, uOff);
        }
        pOff += pArr.length;
        uOff += g.attributes.position.count * 2;
        if (g !== geos[i]) g.dispose();
        geos[i].dispose();
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return merged;
}

// --- Procedural PBR Space/Studio Environment Map (Gives REAL Metallic Reflections on X-Wing, TIEs, Trench & Cockpit!) ---
(function buildSpaceEnvironmentMap() {
    try {
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envScene = new THREE.Scene();
        envScene.background = new THREE.Color(0x03060c);

        // Overhead warm studio/sun key panel + cool space bounce panels for crisp specular reflections on metal
        const keyPanel = new THREE.Mesh(
            new THREE.PlaneGeometry(40, 40),
            new THREE.MeshBasicMaterial({ color: 0xffe8cc, side: THREE.DoubleSide })
        );
        keyPanel.position.set(-30, 35, 20);
        keyPanel.lookAt(0, 0, 0);
        envScene.add(keyPanel);

        const coolRim = new THREE.Mesh(
            new THREE.PlaneGeometry(50, 30),
            new THREE.MeshBasicMaterial({ color: 0x2c5c94, side: THREE.DoubleSide })
        );
        coolRim.position.set(35, 10, -25);
        coolRim.lookAt(0, 0, 0);
        envScene.add(coolRim);

        const floorBounce = new THREE.Mesh(
            new THREE.PlaneGeometry(60, 60),
            new THREE.MeshBasicMaterial({ color: 0x10223b, side: THREE.DoubleSide })
        );
        floorBounce.position.set(0, -30, 0);
        floorBounce.rotation.x = -Math.PI / 2;
        envScene.add(floorBounce);

        const envRT = pmrem.fromScene(envScene, 0.04);
        scene.environment = envRT.texture;
        pmrem.dispose();
    } catch (e) {}
})();

// --- Reusable Soft Radial Glow & Smoke Textures (For Photorealistic Explosions, Stars & Laser Halos) ---
function createRadialSpriteTexture(innerColor, midColor, outerColor) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.32, midColor);
    grad.addColorStop(0.7, outerColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(canvas);
}

const fireGlowTex = createRadialSpriteTexture('rgba(255,255,240,1)', 'rgba(255,155,40,0.85)', 'rgba(180,35,0,0.22)');
const smokePuffTex = createRadialSpriteTexture('rgba(45,50,58,0.65)', 'rgba(24,28,34,0.45)', 'rgba(10,12,16,0.12)');
const starSpriteTex = createRadialSpriteTexture('rgba(255,255,255,1)', 'rgba(210,230,255,0.75)', 'rgba(120,170,255,0.15)');

// Helper: Photorealistic Star Wars Laser Bolt (Cached Shared Geometries & Materials — Zero Per-Shot GPU Allocations!)
const _laserGeoCache = new Map();
const _laserHaloMatCache = new Map();
const _laserCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

function createRealisticLaserBolt(glowHex, length = 6.5, coreRadius = 0.085) {
    const group = new THREE.Group();
    const coreKey = `c_${coreRadius.toFixed(3)}_${length.toFixed(2)}`;
    const haloKey = `h_${coreRadius.toFixed(3)}_${length.toFixed(2)}`;

    let coreGeo = _laserGeoCache.get(coreKey);
    if (!coreGeo) {
        coreGeo = new THREE.CylinderGeometry(coreRadius, coreRadius, length, 6);
        coreGeo.rotateX(Math.PI / 2);
        _laserGeoCache.set(coreKey, coreGeo);
    }

    let haloGeo = _laserGeoCache.get(haloKey);
    if (!haloGeo) {
        haloGeo = new THREE.CylinderGeometry(coreRadius * 2.4, coreRadius * 2.4, length * 1.08, 7);
        haloGeo.rotateX(Math.PI / 2);
        _laserGeoCache.set(haloKey, haloGeo);
    }

    let haloMat = _laserHaloMatCache.get(glowHex);
    if (!haloMat) {
        haloMat = new THREE.MeshBasicMaterial({
            color: glowHex,
            transparent: true,
            opacity: 0.68,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        _laserHaloMatCache.set(glowHex, haloMat);
    }

    group.add(new THREE.Mesh(coreGeo, _laserCoreMat));
    group.add(new THREE.Mesh(haloGeo, haloMat));
    return group;
}

// Lighting (Harsh Overhead Star Wars Episode IV Trench Sunlight — Crisp Upper Edge, Deep Shadow Near Floor!)
const ambientLight = new THREE.AmbientLight(0x36393f, 0.24);
scene.add(ambientLight);

const hemiLight = new THREE.HemisphereLight(0xa2a6ac, 0x090a0d, 0.22);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfff5e8, 1.35);
dirLight.position.set(-52, 82, 20); // Harsh overhead sunlight highlighting upper trench walls & steel greebles!
scene.add(dirLight);

const rimLight = new THREE.DirectionalLight(0xd0d4da, 0.30);
rimLight.position.set(45, 25, -40);
scene.add(rimLight);

// Single lightweight cockpit PointLight (keeping total scene PointLights = 1 for silky 60fps shader performance!)
const cockpitLight = new THREE.PointLight(0xffe2c2, 0.72, 6.5);
cockpitLight.position.set(0.1, 0.45, 9.45);
scene.add(cockpitLight);

// --- Procedural Movie-Accurate Canvas Textures (X-Wing Weathering, TIE Solar Panels, Death Star Trench Greebles) ---
function createWeatheredXWingTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#d7d5cc';
    ctx.fillRect(0, 0, 256, 256);

    // Subtle weathered metallic panels & grime
    for (let i = 0; i < 45; i++) {
        const shade = 170 + Math.floor(Math.random() * 55);
        ctx.fillStyle = `rgba(${shade}, ${shade - 4}, ${shade - 10}, 0.35)`;
        ctx.fillRect(Math.random() * 256, Math.random() * 256, 18 + Math.random() * 60, 12 + Math.random() * 48);
    }

    // Panel seam lines
    ctx.strokeStyle = 'rgba(55, 62, 70, 0.55)';
    ctx.lineWidth = 2;
    for (let y = 32; y < 256; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
    }
    for (let x = 42; x < 256; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 256);
        ctx.stroke();
    }

    // Battle scorch streaks
    for (let i = 0; i < 20; i++) {
        ctx.fillStyle = 'rgba(42, 38, 35, 0.25)';
        ctx.fillRect(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 14, 18 + Math.random() * 45);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
}

function createTIESolarTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#14171c';
    ctx.fillRect(0, 0, 256, 256);

    // Fine solar collector striations (matching Image 2 & Image 3)
    ctx.strokeStyle = '#262c36';
    ctx.lineWidth = 2;
    for (let y = 0; y < 256; y += 8) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(90, 102, 118, 0.28)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 256; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 256);
        ctx.stroke();
    }

    // Subtle weathered metallic sheen
    for (let i = 0; i < 25; i++) {
        ctx.fillStyle = 'rgba(130, 140, 155, 0.06)';
        ctx.fillRect(Math.random() * 256, Math.random() * 256, 30 + Math.random() * 60, 8 + Math.random() * 20);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
}

function createDeathStarGreebleTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    // Crisp dark Imperial steel machinery plating (Episode IV architectural panels, vents & conduits — zero noisy granite!)
    ctx.fillStyle = '#2c2f34';
    ctx.fillRect(0, 0, 512, 512);

    // Deterministic structured steel armor modules
    let seed = 42;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

    for (let y = 0; y < 512; y += 64) {
        for (let x = 0; x < 512; x += 64) {
            const baseV = 78 + Math.floor(rnd() * 34); // Clean dark-to-mid steel (#4e..#70)
            ctx.fillStyle = `rgb(${baseV}, ${baseV + 1}, ${baseV + 3})`;
            ctx.fillRect(x + 2, y + 2, 60, 60);

            // Top-left specular chamfer & bottom-right deep shadow recess
            ctx.fillStyle = 'rgba(235, 238, 242, 0.18)';
            ctx.fillRect(x + 2, y + 2, 60, 2);
            ctx.fillRect(x + 2, y + 2, 2, 60);
            ctx.fillStyle = 'rgba(12, 14, 17, 0.48)';
            ctx.fillRect(x + 2, y + 60, 60, 2);
            ctx.fillRect(x + 60, y + 2, 2, 60);

            // Sub-divided machinery sub-panels
            const subV = baseV + (rnd() > 0.5 ? 14 : -12);
            ctx.fillStyle = `rgb(${subV}, ${subV + 1}, ${subV + 2})`;
            if (rnd() > 0.45) {
                ctx.fillRect(x + 8, y + 8, 22, 46);
                ctx.fillRect(x + 34, y + 8, 22, 20);
                ctx.fillRect(x + 34, y + 32, 22, 22);
            } else {
                ctx.fillRect(x + 8, y + 8, 48, 20);
                ctx.fillRect(x + 8, y + 32, 22, 22);
                ctx.fillRect(x + 34, y + 32, 22, 22);
            }

            // Sharp dark recessed cooling louvers & vertical conduit slots
            if (rnd() < 0.55) {
                ctx.fillStyle = '#181a1e';
                for (let ly = 0; ly < 3; ly++) {
                    ctx.fillRect(x + 12, y + 12 + ly * 6, 14, 3);
                }
            }
            if (rnd() < 0.40) {
                ctx.fillStyle = '#14161a';
                ctx.fillRect(x + 38, y + 36, 14, 14);
                ctx.fillStyle = '#484c52';
                ctx.fillRect(x + 41, y + 39, 8, 8);
            }
            // Subtle warm technical indicator pip
            if (rnd() < 0.14) {
                ctx.fillStyle = '#e8e4d4';
                ctx.fillRect(x + 48, y + 14, 4, 2);
            }
        }
    }

    // Crisp dark architectural seam grid + twin horizontal conduit channels
    ctx.strokeStyle = '#16181c';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 512; i += 64) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.stroke();
    }
    ctx.fillStyle = 'rgba(20, 22, 26, 0.55)';
    ctx.fillRect(0, 126, 512, 5);
    ctx.fillRect(0, 382, 512, 5);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
}

function createFlightSuitTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    // Luke Skywalker's iconic weathered burnt-orange canvas Rebel flight suit
    ctx.fillStyle = '#c44d18';
    ctx.fillRect(0, 0, 256, 256);

    // Fine woven canvas fabric texture
    for (let y = 0; y < 256; y += 3) {
        ctx.fillStyle = y % 6 === 0 ? 'rgba(255, 190, 140, 0.07)' : 'rgba(60, 20, 5, 0.09)';
        ctx.fillRect(0, y, 256, 1);
    }
    for (let x = 0; x < 256; x += 4) {
        ctx.fillStyle = 'rgba(40, 14, 4, 0.06)';
        ctx.fillRect(x, 0, 1, 256);
    }

    // Natural cloth folds & seam stitching
    for (let i = 0; i < 14; i++) {
        const gy = Math.random() * 256;
        const grad = ctx.createLinearGradient(0, gy - 12, 0, gy + 12);
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.5, 'rgba(45, 14, 4, 0.22)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, gy - 12, 256, 24);
    }
    ctx.strokeStyle = 'rgba(70, 25, 8, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.moveTo(128, 0);
    ctx.lineTo(128, 256);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
}

function createLeatherGloveTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#1b1d22';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 600; i++) {
        const v = 20 + Math.floor(Math.random() * 26);
        ctx.fillStyle = `rgb(${v}, ${v + 1}, ${v + 3})`;
        ctx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
    }
    ctx.strokeStyle = 'rgba(95, 102, 115, 0.35)';
    ctx.lineWidth = 1;
    for (let y = 24; y < 128; y += 28) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(128, y);
        ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
}

function createCockpitMetalTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#202833';
    ctx.fillRect(0, 0, 256, 256);

    // Brushed aluminum & worn paint scratches
    for (let i = 0; i < 180; i++) {
        const v = 26 + Math.floor(Math.random() * 34);
        ctx.fillStyle = `rgba(${v}, ${v + 6}, ${v + 12}, 0.35)`;
        ctx.fillRect(Math.random() * 256, Math.random() * 256, 12 + Math.random() * 48, 1.5);
    }
    ctx.strokeStyle = '#0e131a';
    ctx.lineWidth = 2;
    ctx.strokeRect(6, 6, 244, 244);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
}

const xwingHullTex = createWeatheredXWingTexture();
const tieSolarTex = createTIESolarTexture();
const deathStarGreebleTex = createDeathStarGreebleTexture();
const flightSuitTex = createFlightSuitTexture();
const leatherGloveTex = createLeatherGloveTexture();
const cockpitMetalTex = createCockpitMetalTexture();

// --- 3D Objects Collections ---
const playerLasers = [];
const enemyLasers = [];
const enemies = [];
const bombs = [];
const homingMissiles = [];
const falconBeams = [];
const turrets = [];
const particles = [];
const trenchSegments = [];

// --- Build Luke Skywalker's Movie-Accurate T-65B X-Wing (Image 1) + First-Person 3D Cockpit & Animated Pilot Hands ---
const shipGroup = new THREE.Group();
scene.add(shipGroup);
const engineGlowMeshes = [];
const playerCannonTips = [];
const playerCannonFlashes = [];
let cannonFlashTimer = 0;
let wingmanLeftGroup = null;
let wingmanRightGroup = null;

// Interactive 3D Cockpit Controls & Pilot Hand Animation State
const cockpitAnim = {
    flightStickPivot: null,
    throttleLeverPivot: null,
    rightHand: null,
    leftHand: null,
    fireTriggerMesh: null,
    switches: {},
    updateExtra: null,
    leftAction: null,
    leftActionTimer: 0,
    leftActionDuration: 0.55,
    fireRecoil: 0
};

function triggerPilotHandAction(actionKey) {
    cockpitAnim.leftAction = actionKey;
    cockpitAnim.leftActionTimer = cockpitAnim.leftActionDuration;
}

// Cached shared X-Wing materials & merged static geometries (slashes X-Wing draw calls from 61 -> 7!)
const _xwingSharedMats = {};
const _xwingStripeMats = new Map();
const _xwingMergedGeoCache = {};

function getXWingMergedGeos(isPlayerCockpit) {
    const key = isPlayerCockpit ? 'cockpit' : 'ext';
    if (_xwingMergedGeoCache[key]) return _xwingMergedGeoCache[key];

    const hullGeos = [];
    const darkGeos = [];
    const stripeGeos = [];
    const cannonGeos = [];
    const wingSpan = isPlayerCockpit ? 2.55 : 3.55;

    const m4 = new THREE.Matrix4();
    const tmpPos = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const tmpEuler = new THREE.Euler();
    const tmpScale = new THREE.Vector3(1, 1, 1);

    function pushGeo(arr, geo, px, py, pz, rx = 0, ry = 0, rz = 0) {
        tmpEuler.set(rx, ry, rz);
        tmpQuat.setFromEuler(tmpEuler);
        tmpPos.set(px, py, pz);
        m4.compose(tmpPos, tmpQuat, tmpScale);
        geo.applyMatrix4(m4);
        arr.push(geo);
    }

    // 1. Rear Engine Block + Detailed Dark Mechanical Rear Bulkhead & Vent Ribs + Tapered Nose
    pushGeo(hullGeos, new THREE.BoxGeometry(1.42, 0.96, 2.7), 0, -0.05, 0.8);
    // Dark recessed rear fuselage bulkhead + radiator vent slats so wingmen look detailed from behind!
    pushGeo(darkGeos, new THREE.BoxGeometry(1.16, 0.72, 0.18), 0, -0.05, 2.18);
    pushGeo(cannonGeos, new THREE.BoxGeometry(0.92, 0.10, 0.24), 0,  0.16, 2.22);
    pushGeo(cannonGeos, new THREE.BoxGeometry(0.92, 0.10, 0.24), 0, -0.05, 2.22);
    pushGeo(cannonGeos, new THREE.BoxGeometry(0.92, 0.10, 0.24), 0, -0.26, 2.22);

    if (!isPlayerCockpit) {
        const fuselageGeo = new THREE.CylinderGeometry(0.24, 0.72, 6.8, 6);
        fuselageGeo.rotateX(-Math.PI / 2); // Wide 0.72 at +Z (cockpit), narrow 0.24 strictly forward (-Z)!
        pushGeo(hullGeos, fuselageGeo, 0, -0.1, -3.7);

        const noseTipGeo = new THREE.ConeGeometry(0.24, 1.65, 6);
        noseTipGeo.rotateX(-Math.PI / 2); // Sharp apex forward (-Z) flush with z=-7.10!
        pushGeo(darkGeos, noseTipGeo, 0, -0.1, -7.925);

        [-0.28, 0.28].forEach(sx => {
            pushGeo(stripeGeos, new THREE.BoxGeometry(0.16, 0.12, 4.6), sx, 0.26, -3.2, 0, sx < 0 ? -0.06 : 0.06, 0);
        });
        pushGeo(darkGeos, new THREE.BoxGeometry(0.26, 0.08, 1.4), 0, 0.24, -5.6);
    }

    // 2. Four S-Foils (Wings in "X" Attack Position), Engines & Wingtip Cannons merged cleanly per material!
    const wingConfigs = [
        { side: -1, vSign: 1, angle: 0.28 },
        { side: 1,  vSign: 1, angle: -0.28 },
        { side: -1, vSign: -1, angle: -0.28 },
        { side: 1,  vSign: -1, angle: 0.28 }
    ];
    const pivotMat = new THREE.Matrix4();
    const localMat = new THREE.Matrix4();
    const combinedMat = new THREE.Matrix4();
    const tipLocalPositions = [];
    const glowLocalPositions = [];

    wingConfigs.forEach(cfg => {
        tmpEuler.set(0, 0, cfg.angle);
        tmpQuat.setFromEuler(tmpEuler);
        tmpPos.set(cfg.side * 0.58, cfg.vSign * 0.2, 0.75);
        pivotMat.compose(tmpPos, tmpQuat, tmpScale);

        function pushWingGeo(arr, geo, lx, ly, lz, rx = 0, ry = 0, rz = 0) {
            tmpEuler.set(rx, ry, rz);
            tmpQuat.setFromEuler(tmpEuler);
            tmpPos.set(lx, ly, lz);
            localMat.compose(tmpPos, tmpQuat, tmpScale);
            combinedMat.multiplyMatrices(pivotMat, localMat);
            geo.applyMatrix4(combinedMat);
            arr.push(geo);
        }

        pushWingGeo(hullGeos, new THREE.BoxGeometry(wingSpan, 0.11, 1.65), cfg.side * (wingSpan / 2), 0, 0);
        pushWingGeo(stripeGeos, new THREE.BoxGeometry(1.15, 0.13, 0.52), cfg.side * (wingSpan * 0.64), 0, 0.22);

        const engGeo = new THREE.CylinderGeometry(0.46, 0.42, 2.35, 10);
        engGeo.rotateX(Math.PI / 2);
        pushWingGeo(darkGeos, engGeo, cfg.side * 0.74, cfg.vSign * 0.24, 0.05);

        const nozzleGeo = new THREE.CylinderGeometry(0.28, 0.36, 0.6, 10);
        nozzleGeo.rotateX(Math.PI / 2);
        pushWingGeo(cannonGeos, nozzleGeo, cfg.side * 0.74, cfg.vSign * 0.24, 1.48);

        const podGeo = new THREE.CylinderGeometry(0.18, 0.18, 1.65, 8);
        podGeo.rotateX(Math.PI / 2);
        pushWingGeo(darkGeos, podGeo, cfg.side * wingSpan, 0, -0.05);

        const barrelGeo = new THREE.CylinderGeometry(0.055, 0.09, 3.8, 8);
        barrelGeo.rotateX(Math.PI / 2);
        pushWingGeo(cannonGeos, barrelGeo, cfg.side * wingSpan, 0, -2.55);

        const muzzleGeo = new THREE.CylinderGeometry(0.15, 0.09, 0.38, 4);
        muzzleGeo.rotateX(-Math.PI / 2);
        pushWingGeo(darkGeos, muzzleGeo, cfg.side * wingSpan, 0, -4.35);

        tipLocalPositions.push(new THREE.Vector3(cfg.side * wingSpan, 0, -4.52).applyMatrix4(pivotMat));
        glowLocalPositions.push(new THREE.Vector3(cfg.side * 0.74, cfg.vSign * 0.24, 1.79).applyMatrix4(pivotMat));
    });

    const canopyGeo = new THREE.CylinderGeometry(0.28, 0.54, 2.3, 6);
    canopyGeo.rotateX(-Math.PI / 2);
    canopyGeo.translate(0, 0.46, -0.45);

    const r2Geo = new THREE.SphereGeometry(0.32, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    r2Geo.translate(0, 0.5, 1.05);

    const glowMergedGeos = glowLocalPositions.map(p => {
        const g = new THREE.CircleGeometry(0.25, 10);
        g.translate(p.x, p.y, p.z);
        return g;
    });

    const tipMergedGeos = tipLocalPositions.map(p => {
        const g = new THREE.SphereGeometry(0.08, 6, 6);
        g.translate(p.x, p.y, p.z);
        return g;
    });

    const bundle = {
        hullGeo: mergeStaticGeos(hullGeos),
        darkGeo: mergeStaticGeos(darkGeos),
        stripeGeo: mergeStaticGeos(stripeGeos),
        cannonGeo: mergeStaticGeos(cannonGeos),
        canopyGeo,
        r2Geo,
        glowGeo: mergeStaticGeos(glowMergedGeos),
        tipGeo: mergeStaticGeos(tipMergedGeos),
        tipLocalPositions,
        glowLocalPositions
    };
    _xwingMergedGeoCache[key] = bundle;
    return bundle;
}

function buildSingleXWingMesh(stripeHex = 0xa82824, trackGlows = false, isPlayerCockpit = false) {
    const xwing = new THREE.Group();

    if (!_xwingSharedMats.hullMat) {
        _xwingSharedMats.hullMat = new THREE.MeshLambertMaterial({ map: xwingHullTex, color: 0xe6e4dc });
        _xwingSharedMats.darkHullMat = new THREE.MeshLambertMaterial({ color: 0x3b424c });
        _xwingSharedMats.canopyGlassMat = new THREE.MeshLambertMaterial({ color: 0x101824 });
        _xwingSharedMats.cannonMat = new THREE.MeshLambertMaterial({ color: 0xc2c7ce });
        _xwingSharedMats.r2SilverMat = new THREE.MeshLambertMaterial({ color: 0xd8dee6 });
        _xwingSharedMats.tipGlowMat = new THREE.MeshBasicMaterial({ color: 0xff3d2e }); // Iconic Star Wars RED cannon tips!
        _xwingSharedMats.engineGlowMat = new THREE.MeshBasicMaterial({ color: 0xff9a6e });
        _xwingSharedMats.engineHaloMat = new THREE.SpriteMaterial({
            map: fireGlowTex,
            color: 0xff4d7a,
            transparent: true,
            opacity: 0.88,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
    }
    const { hullMat, darkHullMat, canopyGlassMat, cannonMat, r2SilverMat, tipGlowMat, engineGlowMat, engineHaloMat } = _xwingSharedMats;
    let stripeMat = _xwingStripeMats.get(stripeHex);
    if (!stripeMat) {
        stripeMat = new THREE.MeshLambertMaterial({ color: stripeHex });
        _xwingStripeMats.set(stripeHex, stripeMat);
    }

    const geos = getXWingMergedGeos(isPlayerCockpit);
    xwing.add(new THREE.Mesh(geos.hullGeo, hullMat));
    xwing.add(new THREE.Mesh(geos.darkGeo, darkHullMat));
    xwing.add(new THREE.Mesh(geos.stripeGeo, stripeMat));
    xwing.add(new THREE.Mesh(geos.cannonGeo, cannonMat));
    xwing.add(new THREE.Mesh(geos.r2Geo, r2SilverMat));
    if (!isPlayerCockpit) {
        xwing.add(new THREE.Mesh(geos.canopyGeo, canopyGlassMat));
    }

    const glowMesh = new THREE.Mesh(geos.glowGeo, engineGlowMat);
    xwing.add(glowMesh);
    if (trackGlows) {
        engineGlowMeshes.push(glowMesh);
    }
    // Hot additive incandescent orange-pink engine thruster cores on external X-Wings (wingmen & fleet!)
    if (!isPlayerCockpit) {
        geos.glowLocalPositions.forEach(p => {
            const halo = new THREE.Sprite(engineHaloMat);
            halo.position.set(p.x, p.y, p.z + 0.16);
            halo.scale.set(1.18, 1.18, 1);
            xwing.add(halo);
        });
    }

    if (isPlayerCockpit) {
        geos.tipLocalPositions.forEach(p => {
            const tipAnchor = new THREE.Object3D();
            tipAnchor.position.copy(p);
            xwing.add(tipAnchor);
            playerCannonTips.push(tipAnchor);

            const flashMat = new THREE.SpriteMaterial({
                map: fireGlowTex,
                color: 0xff3322, // Iconic Episode IV crimson-RED X-Wing muzzle flash!
                transparent: true,
                opacity: 0,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });
            const flashSprite = new THREE.Sprite(flashMat);
            flashSprite.position.set(p.x, p.y, p.z - 0.1);
            flashSprite.scale.set(0.85, 0.85, 1);
            xwing.add(flashSprite);
            playerCannonFlashes.push(flashSprite);
        });
    }
    xwing.add(new THREE.Mesh(geos.tipGeo, tipGlowMat));

    return xwing;
}
window.buildSingleXWingMesh = buildSingleXWingMesh;

function buildPilotGlovedHand(isRight = true, gripMode = 'THROTTLE') {
    // Anatomically sculpted human pilot arm & hand matching Luke Skywalker's Episode IV Rebel Pilot Suit!
    const handGroup = new THREE.Group();
    const s = isRight ? 1 : -1;

    const sleeveMat = new THREE.MeshStandardMaterial({
        map: flightSuitTex,
        bumpMap: flightSuitTex,
        bumpScale: 0.008,
        color: 0xd96026,
        roughness: 0.86,
        metalness: 0.04
    });
    const whiteStrapMat = new THREE.MeshStandardMaterial({
        color: 0xd8dce2,
        roughness: 0.72,
        metalness: 0.05
    });
    const leatherMat = new THREE.MeshStandardMaterial({
        map: leatherGloveTex,
        bumpMap: leatherGloveTex,
        bumpScale: 0.006,
        color: 0x24272d,
        roughness: 0.52,
        metalness: 0.14
    });
    const knuckleMat = new THREE.MeshStandardMaterial({
        color: 0x333842,
        roughness: 0.45,
        metalness: 0.2
    });
    const commPadMat = new THREE.MeshStandardMaterial({
        color: 0x5c6672,
        roughness: 0.42,
        metalness: 0.65
    });

    // 1. Sculpted Human Forearm in Weathered Orange Rebel Flight Suit (wider near elbow, tapered at wrist)
    const forearmGeo = new THREE.CylinderGeometry(0.048, 0.070, 0.36, 16);
    forearmGeo.rotateX(Math.PI / 2);
    const forearm = new THREE.Mesh(forearmGeo, sleeveMat);
    forearm.position.set(s * 0.05, -0.055, 0.25);
    forearm.rotation.y = s * 0.18;
    forearm.rotation.x = 0.22;
    handGroup.add(forearm);

    // Rounded Elbow Joint & Upper Arm receding naturally toward pilot's shoulder
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), sleeveMat);
    elbow.position.set(s * 0.09, -0.105, 0.43);
    handGroup.add(elbow);

    const upperArmGeo = new THREE.CylinderGeometry(0.070, 0.082, 0.34, 14);
    upperArmGeo.rotateX(Math.PI / 2);
    const upperArm = new THREE.Mesh(upperArmGeo, sleeveMat);
    upperArm.position.set(s * 0.14, -0.14, 0.58);
    upperArm.rotation.y = s * 0.26;
    upperArm.rotation.x = 0.12;
    handGroup.add(upperArm);

    // Iconic Luke Skywalker White Sleeve Ribbing / Forearm Comm-Pad Detail
    const sleeveBand = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.063, 0.032, 14).rotateX(Math.PI / 2), whiteStrapMat);
    sleeveBand.position.set(s * 0.055, -0.062, 0.28);
    sleeveBand.rotation.y = s * 0.18;
    sleeveBand.rotation.x = 0.22;
    handGroup.add(sleeveBand);

    if (!isRight) {
        // Rebel pilot wrist comm-unit on Luke's left forearm
        const commBox = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.022, 0.072), commPadMat);
        commBox.position.set(-0.032, 0.008, 0.19);
        commBox.rotation.y = -0.18;
        commBox.rotation.x = 0.22;
        handGroup.add(commBox);
    }

    // 2. Flared Black Leather Pilot Glove Gauntlet Cuff over the wrist
    const gauntletGeo = new THREE.CylinderGeometry(0.048, 0.060, 0.105, 16);
    gauntletGeo.rotateX(Math.PI / 2);
    const gauntlet = new THREE.Mesh(gauntletGeo, leatherMat);
    gauntlet.position.set(s * 0.015, -0.015, 0.078);
    gauntlet.rotation.x = 0.10;
    handGroup.add(gauntlet);

    // 3. Hand & Fingers oriented specifically for natural Vertical Stick Grip vs Horizontal Throttle Grip!
    const wristPivot = new THREE.Group();
    if (gripMode === 'STICK') {
        // Natural Vertical Flight-Stick Grip: palm wraps around the right side of the vertical stick, fingers curl around the front (-Z), thumb rests on top!
        wristPivot.rotation.z = s * (Math.PI / 2) * 0.88;
        wristPivot.position.set(-s * 0.005, 0.0, 0.01);
    }
    handGroup.add(wristPivot);

    // Anatomically Rounded Palm & Padded Leather Knuckle Guard
    const palmGeo = new THREE.SphereGeometry(0.056, 16, 14);
    palmGeo.scale(1.06, 0.56, 1.12);
    const palm = new THREE.Mesh(palmGeo, leatherMat);
    palm.position.set(0, 0.012, -0.012);
    wristPivot.add(palm);

    const knuckleBarGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.102, 10);
    knuckleBarGeo.rotateZ(Math.PI / 2);
    const knuckleBar = new THREE.Mesh(knuckleBarGeo, knuckleMat);
    knuckleBar.position.set(0, 0.020, -0.062);
    wristPivot.add(knuckleBar);

    // 4. Four Articulated Multi-Segment Human Fingers curling NATURALLY downward/inward (-rotation.x on -Z axis!) around the grip!
    const fingerLengths = [0.056, 0.062, 0.058, 0.046]; // Index, Middle, Ring, Pinky
    const curl1 = gripMode === 'STICK' ? -0.78 : -0.62;
    const curl2 = gripMode === 'STICK' ? -1.02 : -0.82;

    for (let f = 0; f < 4; f++) {
        const idx = isRight ? f : (3 - f);
        const fx = -0.039 + f * 0.026;
        const len = fingerLengths[idx];

        const fPivot = new THREE.Group();
        fPivot.position.set(fx, 0.012, -0.062);
        fPivot.rotation.x = curl1 - idx * 0.04;

        // Proximal finger segment
        const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0118, len * 0.56, 10).rotateX(Math.PI / 2), leatherMat);
        seg1.position.z = -len * 0.28;
        fPivot.add(seg1);

        // Middle knuckle joint
        const joint = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 8, 8), knuckleMat);
        joint.position.z = -len * 0.56;
        fPivot.add(joint);

        // Distal finger tip curling inward around the grip cylinder
        const tipPivot = new THREE.Group();
        tipPivot.position.z = -len * 0.56;
        tipPivot.rotation.x = curl2;
        const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.0088, 0.0102, len * 0.48, 10).rotateX(Math.PI / 2), leatherMat);
        seg2.position.z = -len * 0.24;
        const tipCap = new THREE.Mesh(new THREE.SphereGeometry(0.0088, 8, 8), leatherMat);
        tipCap.position.z = -len * 0.48;
        tipPivot.add(seg2, tipCap);
        fPivot.add(tipPivot);

        wristPivot.add(fPivot);
    }

    // 5. Articulated Opposable Human Thumb (curling naturally downward/inward around grip!)
    const thumbPivot = new THREE.Group();
    if (gripMode === 'STICK') {
        thumbPivot.position.set(-s * 0.050, 0.006, -0.016);
        thumbPivot.rotation.y = s * 0.32;
        thumbPivot.rotation.x = -0.35;
    } else {
        thumbPivot.position.set(-s * 0.050, 0.002, -0.018);
        thumbPivot.rotation.y = s * 0.48;
        thumbPivot.rotation.x = -0.32;
    }

    const thumbSeg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.042, 10).rotateX(Math.PI / 2), leatherMat);
    thumbSeg1.position.z = -0.021;
    const thumbSeg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.012, 0.034, 10).rotateX(Math.PI / 2), leatherMat);
    thumbSeg2.position.set(s * 0.008, -0.006, -0.052);
    thumbSeg2.rotation.y = -s * 0.28;
    const thumbTip = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 8), leatherMat);
    thumbTip.position.set(s * 0.013, -0.008, -0.068);
    thumbPivot.add(thumbSeg1, thumbSeg2, thumbTip);
    wristPivot.add(thumbPivot);

    return handGroup;
}

function buildFirstPersonCockpitInterior() {
    const cockpit = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({
        map: cockpitMetalTex,
        bumpMap: cockpitMetalTex,
        bumpScale: 0.012,
        color: 0x263140,
        roughness: 0.52,
        metalness: 0.68
    });
    const consoleMat = new THREE.MeshStandardMaterial({
        map: cockpitMetalTex,
        color: 0x323f52,
        roughness: 0.58,
        metalness: 0.58
    });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xa6b2c0, roughness: 0.32, metalness: 0.82 });
    const gripRubberMat = new THREE.MeshStandardMaterial({ map: leatherGloveTex, color: 0x1a1e24, roughness: 0.78, metalness: 0.1 });

    // 1. Realistic Translucent Blue Cockpit Windscreen Glass (MeshPhysicalMaterial with clearcoat glass sheen!)
    const blueGlassMat = new THREE.MeshPhysicalMaterial({
        color: 0x3b96d6,
        transparent: true,
        opacity: 0.16,
        roughness: 0.08,
        metalness: 0.1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    const glassGlintMat = new THREE.MeshBasicMaterial({
        color: 0xcbe9ff,
        transparent: true,
        opacity: 0.12,
        side: THREE.DoubleSide,
        depthWrite: false
    });

    // Front windscreen blue tinted pane
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 1.45), blueGlassMat);
    frontGlass.position.set(0, 0.12, 8.94);
    cockpit.add(frontGlass);

    // Subtle diagonal glass specular reflection streaks
    const glint1 = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 1.35), glassGlintMat);
    glint1.position.set(-0.62, 0.18, 8.945);
    glint1.rotation.z = -0.26;
    cockpit.add(glint1);

    const glint2 = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 1.25), glassGlintMat);
    glint2.position.set(0.55, 0.22, 8.945);
    glint2.rotation.z = -0.26;
    cockpit.add(glint2);

    // Angled side blue tinted glass panes
    [-1, 1].forEach(side => {
        const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.45), blueGlassMat);
        sideGlass.position.set(side * 1.42, 0.10, 9.25);
        sideGlass.rotation.y = -side * 0.65;
        cockpit.add(sideGlass);
    });

    const leftStrut = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.58, 0.09), frameMat);
    leftStrut.position.set(-1.12, 0.12, 8.95);
    leftStrut.rotation.z = -0.20;
    cockpit.add(leftStrut);

    const rightStrut = new THREE.Mesh(new THREE.BoxGeometry(0.075, 1.58, 0.09), frameMat);
    rightStrut.position.set(1.12, 0.12, 8.95);
    rightStrut.rotation.z = 0.20;
    cockpit.add(rightStrut);

    const topBar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.065, 0.09), frameMat);
    topBar.position.set(0, 0.78, 8.95);
    cockpit.add(topBar);

    // 2. Elevated Brushed-Metal Cockpit Glare Shield & Instrument Console
    const dashBase = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.34, 0.85), frameMat);
    dashBase.position.set(0, -0.54, 9.02);
    dashBase.rotation.x = 0.14;
    cockpit.add(dashBase);

    const dashRim = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 0.12), consoleMat);
    dashRim.position.set(0, -0.37, 8.64);
    cockpit.add(dashRim);

    // 3. Realistic Backlit Tactile Console Switches (Left Pilot Hand reaches to press these!)
    const switchSpecs = [
        { key: 'SHIFT',  x: -0.32, y: -0.34, z: 8.80, color: 0x1e88e5 }, // Blue Evade Boost Switch
        { key: 'CTRL',   x: -0.17, y: -0.33, z: 8.77, color: 0x7cb342 }, // Atomic Homing Missile Switch
        { key: 'ALT',    x: -0.02, y: -0.33, z: 8.76, color: 0xfb8c00 }, // Allied X-Wing Wingmen Comms
        { key: 'TAB',    x:  0.13, y: -0.33, z: 8.77, color: 0x29b6f6 }, // Millennium Falcon Comms
        { key: 'ENTER',  x:  0.28, y: -0.34, z: 8.80, color: 0x00c853 }  // Proton Bomb Launch Button!
    ];
    switchSpecs.forEach(sw => {
        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.048, 0.115), consoleMat);
        housing.position.set(sw.x, sw.y - 0.02, sw.z);
        cockpit.add(housing);

        const btnMat = new THREE.MeshStandardMaterial({
            color: sw.color,
            emissive: sw.color,
            emissiveIntensity: 0.45,
            roughness: 0.35,
            metalness: 0.2
        });
        const btn = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.044, 0.078), btnMat);
        btn.position.set(sw.x, sw.y + 0.015, sw.z);
        cockpit.add(btn);
        cockpitAnim.switches[sw.key] = { mesh: btn, baseColor: sw.color, pos: new THREE.Vector3(sw.x, sw.y + 0.075, sw.z + 0.07) };
    });

    // 4. Left Side Throttle Quadrant & Moving Throttle Lever (W / S)
    const throttleTrack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.34), consoleMat);
    throttleTrack.position.set(-0.56, -0.44, 9.02);
    cockpit.add(throttleTrack);

    const throttlePivot = new THREE.Group();
    throttlePivot.position.set(-0.56, -0.42, 9.04);
    const throttleStem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.22, 10), metalMat);
    throttleStem.position.y = 0.10;
    const throttleHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 12), gripRubberMat);
    throttleHandle.rotation.z = Math.PI / 2;
    throttleHandle.position.y = 0.20;
    throttlePivot.add(throttleStem, throttleHandle);
    cockpit.add(throttlePivot);
    cockpitAnim.throttleLeverPivot = throttlePivot;

    // 5. Realistic Contoured X-Wing HOTAS Fighter Control Stick (Right hand wraps naturally around vertical grip!)
    const stickPivot = new THREE.Group();
    stickPivot.position.set(0.42, -0.50, 9.04);

    // Base rubber dust boot & gimbal collar
    const bootMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.075, 0.08, 14), gripRubberMat);
    bootMesh.position.y = 0.03;
    const stickShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.16, 12), metalMat);
    stickShaft.position.y = 0.11;
    // Ergonomic vertical contoured flight stick grip
    const stickGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.030, 0.17, 14), gripRubberMat);
    stickGrip.position.y = 0.25;
    // Top sculpted stick head with thumb rest & glowing red laser trigger on front
    const stickHead = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.055, 0.078), frameMat);
    stickHead.position.set(0, 0.34, -0.012);
    const triggerMat = new THREE.MeshStandardMaterial({
        color: 0xd50000,
        emissive: 0x8b0000,
        emissiveIntensity: 0.45,
        roughness: 0.35
    });
    const triggerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.048, 0.038), triggerMat);
    triggerMesh.position.set(0, 0.30, -0.052);
    stickPivot.add(bootMesh, stickShaft, stickGrip, stickHead, triggerMesh);
    cockpit.add(stickPivot);

    cockpitAnim.flightStickPivot = stickPivot;
    cockpitAnim.fireTriggerMesh = triggerMesh;

    // 6. Sculpted Human Pilot Hands (Right hand wraps sideways around vertical stick; Left hand rests palm-down on horizontal throttle!)
    const rightHand = buildPilotGlovedHand(true, 'STICK');
    rightHand.scale.set(1.18, 1.18, 1.18);
    rightHand.position.set(0.038, 0.255, 0.026);
    stickPivot.add(rightHand);
    cockpitAnim.rightHand = rightHand;

    const leftHand = buildPilotGlovedHand(false, 'THROTTLE');
    leftHand.scale.set(1.18, 1.18, 1.18);
    leftHand.position.set(-0.56, -0.21, 9.06);
    cockpit.add(leftHand);
    cockpitAnim.leftHand = leftHand;

    return cockpit;
}

function createXWingCockpitModels() {
    // Player's X-Wing positioned so the camera (at z=10) sits directly inside the cockpit looking over the nose!
    const xwing = buildSingleXWingMesh(0xa82824, true, true);
    xwing.position.set(0, -0.58, 10.65);

    // Sleek Peripheral Blue-White Afterburner Warp Streaks during 3-second SHIFT evasion (keeps center viewport 100% clear!)
    const jetStreamGroup = new THREE.Group();
    const jetOuterMat = new THREE.MeshBasicMaterial({
        color: 0x5cc8ff,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    const jetStreakMat = new THREE.MeshBasicMaterial({
        color: 0xc2ecff,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });

    const streakGeo = new THREE.CylinderGeometry(0.014, 0.042, 12.0, 6);
    streakGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const rx = Math.cos(angle) * 3.85;
        const ry = Math.sin(angle) * 2.25;
        const streak = new THREE.Mesh(streakGeo, i % 2 === 0 ? jetOuterMat : jetStreakMat);
        streak.position.set(rx, ry, -5.2);
        jetStreamGroup.add(streak);
    }

    jetStreamGroup.visible = false;
    xwing.add(jetStreamGroup);

    // Unified Ultimate First-Person 3D Cockpit Interior (synthesizing #15, #25, #29, #30 with existing pilot hands untouched!)
    let cockpitInterior;
    if (window.UltimateCockpit && typeof window.UltimateCockpit.build === 'function') {
        const built = window.UltimateCockpit.build({
            cockpitMetalTex,
            leatherGloveTex,
            buildPilotHand: buildPilotGlovedHand
        });
        cockpitInterior = built.group;
        cockpitAnim.flightStickPivot = built.stickPivot;
        cockpitAnim.throttleLeverPivot = built.throttlePivot;
        cockpitAnim.rightHand = built.rightHand;
        cockpitAnim.leftHand = built.leftHand;
        cockpitAnim.fireTriggerMesh = built.fireTriggerMesh;
        cockpitAnim.switches = built.switches;
        cockpitAnim.updateExtra = built.updateExtra;
    } else {
        cockpitInterior = buildFirstPersonCockpitInterior();
    }
    shipGroup.add(cockpitInterior);

    shipGroup.userData = { xwing, cockpitInterior, auraMesh: jetStreamGroup };
    shipGroup.add(xwing);

    // Build 2 Allied X-Wing Wingmen (summoned via ALT for 10 seconds!) using the upgraded Image-1 X-Wing model
    wingmanLeftGroup = buildSingleXWingMesh(0x2979ff, false, false);
    wingmanLeftGroup.scale.set(0.68, 0.68, 0.68);
    wingmanLeftGroup.visible = false;
    scene.add(wingmanLeftGroup);

    wingmanRightGroup = buildSingleXWingMesh(0xffab00, false, false);
    wingmanRightGroup.scale.set(0.68, 0.68, 0.68);
    wingmanRightGroup.visible = false;
    scene.add(wingmanRightGroup);
}
createXWingCockpitModels();

// --- Build Starfield (Photorealistic Soft Radial Stars with Natural Color Temperatures) ---
let starGeo, starSystem;
function createStarfield() {
    starGeo = new THREE.BufferGeometry();
    const count = 1500;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
        new THREE.Color(0xffffff),
        new THREE.Color(0xcce4ff),
        new THREE.Color(0xffe9c7),
        new THREE.Color(0xa6c8ff)
    ];
    for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 640;
        positions[i * 3 + 1] = 36 + Math.random() * 340;
        positions[i * 3 + 2] = -Math.random() * 580;
        const c = palette[i % palette.length];
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const starMat = new THREE.PointsMaterial({
        map: starSpriteTex,
        vertexColors: true,
        size: 2.2,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    starSystem = new THREE.Points(starGeo, starMat);
    scene.add(starSystem);
}
createStarfield();

// --- Build Movie-Accurate Death Star Surface & Carved Trench Segments (Trench IS ON the Death Star!) ---
const TRENCH_WIDTH = 42;
const TRENCH_HEIGHT = 28;
const TRENCH_FLOOR_Y = -10;
const TRENCH_TOP_Y = TRENCH_FLOOR_Y + TRENCH_HEIGHT; // +18: vast exterior surface of the Death Star!
const SEGMENT_LENGTH = 25;
const NUM_SEGMENTS = 20;
const TRENCH_WRAP_Z = 75; // Extends behind/under the high aerial intro camera with lean 60fps segment count!

// Lightweight Lambert materials in crisp Episode IV Imperial steel gray (darker floor/machinery contrast, 60 trench draw calls!)
const wallMat = new THREE.MeshLambertMaterial({ map: deathStarGreebleTex, color: 0xa2a6ac });
const panelMat = new THREE.MeshLambertMaterial({ map: deathStarGreebleTex, color: 0x62666d });
const surfaceDeckMat = new THREE.MeshLambertMaterial({ map: deathStarGreebleTex, color: 0xb6babf });
const darkGreebleMat = new THREE.MeshLambertMaterial({ color: 0x34383e });
const floorStreakMat = new THREE.MeshBasicMaterial({ color: 0xd7dde6 });

// Spherical Death Star planetary horizon curvature helper (shared with intro_battle.js)
// Keeps near combat zone (z >= -55) completely level for crisp aiming/collisions,
// then smoothly curves distant trench segments downward over the spherical horizon.
function getTrenchCurveOffset(z) {
    if (z >= -55) return { y: 0, pitch: 0 };
    const d = -55 - z;
    return { y: -0.00017 * d * d, pitch: -0.00034 * d };
}
window.getTrenchCurveOffset = getTrenchCurveOffset;

function applyTrenchSegmentCurve(seg) {
    const c = getTrenchCurveOffset(seg.position.z);
    seg.position.y = c.y;
    seg.rotation.x = c.pitch;
}

function createTrenchSegment(zPos, segIndex = 0) {
    const seg = new THREE.Group();
    seg.position.z = zPos;

    const wallCenterY = TRENCH_FLOOR_Y + TRENCH_HEIGHT / 2;
    const wallGeos = [];
    const panelGeos = [];
    const deckGeos = [];

    function addBox(arr, w, h, d, x, y, z) {
        const g = new THREE.BoxGeometry(w, h, d);
        g.translate(x, y, z);
        arr.push(g);
    }

    // Floor (in deeper trench shadow -> panelMat) + Left & Right Trench Walls (wallMat)
    addBox(panelGeos, TRENCH_WIDTH, 1.5, SEGMENT_LENGTH - 0.15, 0, TRENCH_FLOOR_Y, 0);
    addBox(wallGeos, 2.2, TRENCH_HEIGHT, SEGMENT_LENGTH - 0.15, -TRENCH_WIDTH / 2, wallCenterY, 0);
    addBox(wallGeos, 2.2, TRENCH_HEIGHT, SEGMENT_LENGTH - 0.15,  TRENCH_WIDTH / 2, wallCenterY, 0);

    [-12, -5.5, 0, 5.5, 12].forEach(fx => {
        addBox(panelGeos, 0.45, 0.35, SEGMENT_LENGTH - 0.4, fx, TRENCH_FLOOR_Y + 0.85, 0);
    });

    const deckWidth = 170;
    for (let side of [-1, 1]) {
        const innerX = side * (TRENCH_WIDTH / 2 - 1.35);
        addBox(panelGeos, 1.6, TRENCH_HEIGHT - 0.5, 3.6, innerX, wallCenterY, -6);
        addBox(panelGeos, 2.1, 7.5, 8.5, innerX, wallCenterY + 6.5, 4.5);
        addBox(panelGeos, 1.8, 6.2, 7.2, innerX, wallCenterY - 6.8, 3.0);
        [-2.5, 4.2, 11.5].forEach(py => {
            addBox(panelGeos, 0.8, 0.75, SEGMENT_LENGTH - 0.5, side * (TRENCH_WIDTH / 2 - 1.25), py, 0);
        });
        addBox(panelGeos, 3.4, 1.6, SEGMENT_LENGTH - 0.15, side * (TRENCH_WIDTH / 2 + 0.6), TRENCH_TOP_Y - 0.3, 0);

        addBox(deckGeos, deckWidth, 2.2, SEGMENT_LENGTH - 0.1, side * (TRENCH_WIDTH / 2 + 1.1 + deckWidth / 2), TRENCH_TOP_Y - 1.1, 0);

        const hSeed = ((segIndex * 7 + (side > 0 ? 3 : 1)) % 5);
        const nearBunkerH = 2.8 + hSeed * 1.1;
        addBox(deckGeos, 9 + hSeed * 1.5, nearBunkerH, 10 + (hSeed % 3) * 3, side * (TRENCH_WIDTH / 2 + 11 + hSeed * 2.5), TRENCH_TOP_Y + nearBunkerH / 2, (hSeed - 2) * 3.2);

        const midTowerH = 4.5 + ((segIndex * 5 + (side > 0 ? 2 : 4)) % 4) * 2.6;
        addBox(deckGeos, 11, midTowerH, 11, side * (TRENCH_WIDTH / 2 + 34 + (segIndex % 4) * 9), TRENCH_TOP_Y + midTowerH / 2, -4);

        const farBlockH = 3.5 + ((segIndex * 3) % 5) * 2.2;
        addBox(panelGeos, 22, farBlockH, 16, side * (TRENCH_WIDTH / 2 + 78 + (segIndex % 3) * 18), TRENCH_TOP_Y + farBlockH / 2, 2);
    }

    // ONLY 3 draw calls per entire trench + Death Star surface segment (down from 31!)
    // frustumCulled = false prevents curved distant segments from ever popping out
    const wallMesh = new THREE.Mesh(mergeStaticGeos(wallGeos), wallMat);
    const panelMesh = new THREE.Mesh(mergeStaticGeos(panelGeos), panelMat);
    const deckMesh = new THREE.Mesh(mergeStaticGeos(deckGeos), surfaceDeckMat);
    wallMesh.frustumCulled = false;
    panelMesh.frustumCulled = false;
    deckMesh.frustumCulled = false;
    seg.add(wallMesh);
    seg.add(panelMesh);
    seg.add(deckMesh);

    applyTrenchSegmentCurve(seg);
    scene.add(seg);
    return seg;
}

for (let i = 0; i < NUM_SEGMENTS; i++) {
    trenchSegments.push(createTrenchSegment(TRENCH_WRAP_Z - i * SEGMENT_LENGTH, i));
}

// Initialize Ambient Distant Sky Battle (real 3D X-Wings & TIE Fighters strictly above the trench rim during gameplay!)
if (window.AmbientBattle) {
    window.AmbientBattle.init({
        scene,
        fireGlowTex,
        buildXWing: buildSingleXWingMesh,
        createTIEFighter: createMovieTIEFighter
    });
}

// Initialize the 4-Act Yavin 4 -> Space Battle -> Trench Dive Intro Module (launched when the player clicks START!)
if (window.IntroBattle) {
    window.IntroBattle.init({
        scene,
        camera,
        buildXWing: buildSingleXWingMesh,
        createTIEFighter: createMovieTIEFighter,
        createRealisticLaserBolt,
        createExplosion,
        deathStarGreebleTex,
        fireGlowTex,
        trenchSegments,
        segmentLength: SEGMENT_LENGTH,
        numSegments: NUM_SEGMENTS,
        wrapZ: TRENCH_WRAP_Z,
        starGeo,
        audio,
        introCaption,
        autoStart: false
    });
}

// --- Build Movie-Accurate Thermal Exhaust Port (פתח הפליטה התרמי) ---
const exhaustPortGroup = new THREE.Group();
let portRing1, portRing2, portBeacon;
function createThermalExhaustPort() {
    // Raised armored bunker on the trench floor
    const bunkerGeo = new THREE.CylinderGeometry(6.5, 8.5, 2.2, 16);
    const bunkerMat = new THREE.MeshStandardMaterial({ color: 0x455a64, metalness: 0.6, roughness: 0.35 });
    const bunker = new THREE.Mesh(bunkerGeo, bunkerMat);
    bunker.position.set(0, -8.5, 0);
    exhaustPortGroup.add(bunker);

    // Deep dark vertical shaft hole going straight down into the reactor
    const holeGeo = new THREE.CircleGeometry(3.6, 32);
    holeGeo.rotateX(-Math.PI / 2);
    const holeMat = new THREE.MeshBasicMaterial({ color: 0x020408 });
    const hole = new THREE.Mesh(holeGeo, holeMat);
    hole.position.set(0, -7.35, 0);
    exhaustPortGroup.add(hole);

    // Glowing inner rim of the exhaust port (flat on floor)
    const rimGeo = new THREE.RingGeometry(3.4, 4.7, 32);
    rimGeo.rotateX(-Math.PI / 2);
    const rimMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, side: THREE.DoubleSide });
    portRing1 = new THREE.Mesh(rimGeo, rimMat);
    portRing1.position.set(0, -7.3, 0);
    exhaustPortGroup.add(portRing1);

    // Second outer glowing yellow target ring on floor
    const outerRimGeo = new THREE.RingGeometry(5.2, 6.0, 32);
    outerRimGeo.rotateX(-Math.PI / 2);
    const outerRimMat = new THREE.MeshBasicMaterial({ color: 0xffea00, side: THREE.DoubleSide });
    portRing2 = new THREE.Mesh(outerRimGeo, outerRimMat);
    portRing2.position.set(0, -7.32, 0);
    exhaustPortGroup.add(portRing2);

    // Vertical holographic targeting beacon rising from the hole (so player clearly sees the opening ahead!)
    const beaconGeo = new THREE.CylinderGeometry(3.2, 3.2, 14, 24, 1, true);
    const beaconMat = new THREE.MeshBasicMaterial({
        color: 0x00e676,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide,
        wireframe: true
    });
    portBeacon = new THREE.Mesh(beaconGeo, beaconMat);
    portBeacon.position.set(0, -0.5, 0);
    exhaustPortGroup.add(portBeacon);

    // Backstop exhaust tower wall right behind the port (like the movie trench end!)
    const towerGeo = new THREE.BoxGeometry(16, 12, 3);
    const towerMat = new THREE.MeshStandardMaterial({ color: 0x263238, metalness: 0.5, roughness: 0.5 });
    const backTower = new THREE.Mesh(towerGeo, towerMat);
    backTower.position.set(0, -4, -8.5);
    exhaustPortGroup.add(backTower);

    const initPortCurve = getTrenchCurveOffset(-500);
    exhaustPortGroup.position.set(0, initPortCurve.y, -500);
    exhaustPortGroup.rotation.x = initPortCurve.pitch;
    scene.add(exhaustPortGroup);
}
createThermalExhaustPort();

// --- Helper: Determine which of the 4 directions an (x, y) point belongs to ---
function getSectorForPosition(x, y) {
    const dx = x - state.shipX;
    const dy = y - state.shipY;
    if (Math.abs(dx) > Math.abs(dy)) {
        return dx < 0 ? 'LEFT' : 'RIGHT';
    } else {
        return dy >= 0 ? 'UP' : 'DOWN';
    }
}

// --- Update Active 4-Direction UI & Reticle ---
function setFiringDirection(dirKey) {
    if (!DIRECTIONS[dirKey]) return;
    state.currentDir = dirKey;
    const cfg = DIRECTIONS[dirKey];

    Object.values(DIRECTIONS).forEach(d => {
        const hudEl = document.getElementById(d.hudId);
        if (hudEl) hudEl.classList.toggle('active', d.id === dirKey);
        const keyEl = document.getElementById(d.keyId);
        if (keyEl) keyEl.classList.toggle('active', d.id === dirKey);
    });

    if (crosshairBox) {
        crosshairBox.style.transform = `translate(calc(-50% + ${cfg.reticleOffset.x}px), calc(-50% + ${cfg.reticleOffset.y}px))`;
    }
    if (activeDirLabel) {
        activeDirLabel.textContent = cfg.label;
    }
}

// --- Build Movie-Accurate Imperial TIE Fighter & TIE Advanced x1 Models ---
// Cached merged hexagonal TIE wing geometries (slashes 14 draw calls per wing -> ONLY 2!)
let _tieHexPanelGeo = null;
let _tieHexFrameGeo = null;

function createHexagonalSolarWing(frameMat, panelMat) {
    if (!_tieHexPanelGeo) {
        const halfH = 3.1;
        const midZ = 2.2;
        const tipZ = 1.15;
        const hexPoints = [
            new THREE.Vector2(tipZ, halfH),
            new THREE.Vector2(midZ, 0),
            new THREE.Vector2(tipZ, -halfH),
            new THREE.Vector2(-tipZ, -halfH),
            new THREE.Vector2(-midZ, 0),
            new THREE.Vector2(-tipZ, halfH)
        ];
        const panelShape = new THREE.Shape(hexPoints);
        const panelGeo = new THREE.ExtrudeGeometry(panelShape, { depth: 0.14, bevelEnabled: false });
        panelGeo.center();
        panelGeo.rotateY(Math.PI / 2);
        _tieHexPanelGeo = panelGeo;

        const frameGeos = [];
        for (let i = 0; i < hexPoints.length; i++) {
            const p1 = hexPoints[i];
            const p2 = hexPoints[(i + 1) % hexPoints.length];
            const dz = p2.x - p1.x;
            const dy = p2.y - p1.y;
            const len = Math.hypot(dz, dy);
            const angle = Math.atan2(dy, dz);
            const edgeGeo = new THREE.BoxGeometry(0.32, 0.24, len + 0.18);
            edgeGeo.rotateX(-angle);
            edgeGeo.translate(0, (p1.y + p2.y) / 2, (p1.x + p2.x) / 2);
            frameGeos.push(edgeGeo);
        }
        hexPoints.forEach(corner => {
            const len = Math.hypot(corner.x, corner.y);
            const angle = Math.atan2(corner.y, corner.x);
            const spokeGeo = new THREE.BoxGeometry(0.26, 0.16, len);
            spokeGeo.rotateX(-angle);
            spokeGeo.translate(0, corner.y / 2, corner.x / 2);
            frameGeos.push(spokeGeo);
        });
        const hubGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.38, 8);
        hubGeo.rotateZ(Math.PI / 2);
        frameGeos.push(hubGeo);
        _tieHexFrameGeo = mergeStaticGeos(frameGeos);
    }

    const wingGroup = new THREE.Group();
    wingGroup.add(new THREE.Mesh(_tieHexPanelGeo, panelMat));
    wingGroup.add(new THREE.Mesh(_tieHexFrameGeo, frameMat));
    return wingGroup;
}

const ENEMY_TIERS = {
    1: {
        tier: 1,
        name: 'סייר TIE (דרגה 1)',
        hp: 5,
        score: 150,
        chaseSpeed: 6.5,
        fireInterval: 0.5,
        laserDamage: 6,
        hullColor: 0x9aaab8,
        bracketColor: 0x4fc3f7
    },
    2: {
        tier: 2,
        name: 'מיירט TIE מהיר (דרגה 2)',
        hp: 6,
        score: 300,
        chaseSpeed: 10.8,
        fireInterval: 0.5,
        laserDamage: 8,
        hullColor: 0xcfd8dc,
        bracketColor: 0xffd54f
    },
    3: {
        tier: 3,
        name: 'מפציץ TIE משוריין (דרגה 3)',
        hp: 8,
        score: 500,
        chaseSpeed: 5.8,
        fireInterval: 0.5,
        laserDamage: 12,
        hullColor: 0x78909c,
        bracketColor: 0xff7043
    },
    4: {
        tier: 4,
        name: "דארת' ויידר עלית (דרגה 4)",
        hp: 10,
        score: 1000,
        chaseSpeed: 9.6,
        fireInterval: 0.5,
        laserDamage: 14,
        hullColor: 0x37474f,
        bracketColor: 0xff1744
    }
};

function createBentWingSection(frameMat, panelMat, sideSign, hasDaggers = false) {
    // Bent solar wing for TIE Advanced / TIE Bomber / TIE Interceptor (`(-o-)` profile)
    const wingRoot = new THREE.Group();

    const makePanel = (height, depthZ) => {
        const grp = new THREE.Group();
        const pGeo = new THREE.BoxGeometry(0.14, height, depthZ);
        const pMesh = new THREE.Mesh(pGeo, panelMat);
        grp.add(pMesh);

        // Metallic frame edges visible from front & sides
        const fFront = new THREE.Mesh(new THREE.BoxGeometry(0.30, height + 0.1, 0.22), frameMat);
        fFront.position.z = depthZ / 2;
        const fBack = new THREE.Mesh(new THREE.BoxGeometry(0.30, height + 0.1, 0.22), frameMat);
        fBack.position.z = -depthZ / 2;
        const fMid = new THREE.Mesh(new THREE.BoxGeometry(0.26, height + 0.1, 0.18), frameMat);
        grp.add(fFront, fBack, fMid);

        // Forward-pointing dagger spikes for Tier 2 TIE Interceptor!
        if (hasDaggers) {
            const spikeGeo = new THREE.ConeGeometry(0.22, 2.2, 4);
            spikeGeo.rotateX(Math.PI / 2);
            const spike = new THREE.Mesh(spikeGeo, frameMat);
            spike.position.set(0, 0, depthZ / 2 + 1.0);
            grp.add(spike);
        }
        return grp;
    };

    // Center vertical panel
    const centerPanel = makePanel(2.1, 3.8);
    wingRoot.add(centerPanel);

    // Top angled wing flap (bent inward toward cockpit)
    const topPivot = new THREE.Group();
    topPivot.position.y = 1.05;
    topPivot.rotation.z = sideSign * 0.52;
    const topPanel = makePanel(2.0, 3.4);
    topPanel.position.y = 0.95;
    topPivot.add(topPanel);
    wingRoot.add(topPivot);

    // Bottom angled wing flap (bent inward toward cockpit)
    const botPivot = new THREE.Group();
    botPivot.position.y = -1.05;
    botPivot.rotation.z = -sideSign * 0.52;
    const botPanel = makePanel(2.0, 3.4);
    botPanel.position.y = -0.95;
    botPivot.add(botPanel);
    wingRoot.add(botPivot);

    return wingRoot;
}

const _tieMatCache = {};

function createMovieTIEFighter(tier = 1) {
    const tieGroup = new THREE.Group();
    const isVader = tier === 4;
    const key = isVader ? 'vader' : 'std';

    if (!_tieMatCache[key]) {
        _tieMatCache[key] = {
            hullMat: new THREE.MeshLambertMaterial({ color: isVader ? 0x1e242e : 0x90a4b8 }),
            darkDetailMat: new THREE.MeshLambertMaterial({ color: isVader ? 0x0b0e14 : 0x2a313a }),
            darkPanelMat: new THREE.MeshLambertMaterial({ map: tieSolarTex, color: isVader ? 0x161a24 : 0x28303b }),
            glassMat: new THREE.MeshBasicMaterial({ color: 0x090c11 })
        };
    }
    const { hullMat, darkDetailMat, darkPanelMat, glassMat } = _tieMatCache[key];

    // 1. Central Spherical Cockpit Pod
    const podGeo = new THREE.SphereGeometry(isVader ? 1.38 : 1.32, 22, 22);
    const pod = new THREE.Mesh(podGeo, hullMat);
    tieGroup.add(pod);

    // Rear hyperdrive block & wider armored wing pylons for Darth Vader (Image 3)
    if (isVader) {
        const rearGeo = new THREE.BoxGeometry(2.5, 1.45, 2.2);
        const rearHull = new THREE.Mesh(rearGeo, hullMat);
        rearHull.position.z = -1.15;
        tieGroup.add(rearHull);
    }

    // 2. Iconic Circular Octagonal Spoked Front Viewport ("Spiderweb Window" — Images 2 & 3)
    const viewportGroup = new THREE.Group();
    viewportGroup.position.set(0, 0, isVader ? 1.33 : 1.28);

    const glassGeo = new THREE.CircleGeometry(0.82, 8);
    const glass = new THREE.Mesh(glassGeo, glassMat);
    viewportGroup.add(glass);

    const outerFrameGeo = new THREE.RingGeometry(0.75, 0.90, 8);
    const outerFrame = new THREE.Mesh(outerFrameGeo, hullMat);
    outerFrame.position.z = 0.02;
    viewportGroup.add(outerFrame);

    const innerFrameGeo = new THREE.RingGeometry(0.28, 0.38, 8);
    const innerFrame = new THREE.Mesh(innerFrameGeo, hullMat);
    innerFrame.position.z = 0.03;
    viewportGroup.add(innerFrame);

    for (let i = 0; i < 4; i++) {
        const spokeGeo = new THREE.BoxGeometry(1.56, 0.075, 0.04);
        const spoke = new THREE.Mesh(spokeGeo, hullMat);
        spoke.rotation.z = (i * Math.PI) / 4;
        spoke.position.z = 0.025;
        viewportGroup.add(spoke);
    }
    tieGroup.add(viewportGroup);

    // 3. Top Commander Hatch Ring
    const hatchGeo = new THREE.TorusGeometry(0.55, 0.09, 8, 12);
    hatchGeo.rotateX(Math.PI / 2);
    const hatch = new THREE.Mesh(hatchGeo, hullMat);
    hatch.position.set(0, isVader ? 1.32 : 1.25, 0);
    tieGroup.add(hatch);

    // 4. Twin Lower Chin Laser Cannons
    const cannonMat = new THREE.MeshBasicMaterial({ color: isVader ? 0x00e676 : 0xff1744 });
    [-0.42, 0.42].forEach(cx => {
        const barrelGeo = new THREE.CylinderGeometry(0.09, 0.12, 0.7, 8);
        barrelGeo.rotateX(Math.PI / 2);
        const barrel = new THREE.Mesh(barrelGeo, hullMat);
        barrel.position.set(cx, -0.82, 1.15);
        tieGroup.add(barrel);

        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), cannonMat);
        tip.position.set(cx, -0.82, 1.52);
        tieGroup.add(tip);
    });

    // 5. Horizontal Wing Pylons / Struts
    const wingSpanX = isVader ? 2.95 : 2.65;
    if (isVader) {
        // Wide tapered armored wing pylons with dark side vent bays (matching Image 3!)
        [-1, 1].forEach(side => {
            const pylon = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.92, 1.55), hullMat);
            pylon.position.set(side * 1.95, 0, -0.05);
            tieGroup.add(pylon);

            const vent = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.34, 0.12), darkDetailMat);
            vent.position.set(side * 1.95, 0, 0.74);
            tieGroup.add(vent);
        });
    } else {
        // Classic tapered TIE/ln cylindrical pylons (matching Image 2!)
        const mainStrutGeo = new THREE.CylinderGeometry(0.28, 0.28, wingSpanX * 2, 12);
        mainStrutGeo.rotateZ(Math.PI / 2);
        const mainStrut = new THREE.Mesh(mainStrutGeo, hullMat);
        tieGroup.add(mainStrut);

        [-1, 1].forEach(side => {
            const collarGeo = new THREE.CylinderGeometry(0.62, 0.36, 0.95, 10);
            collarGeo.rotateZ((side * Math.PI) / 2);
            const collar = new THREE.Mesh(collarGeo, hullMat);
            collar.position.x = side * 1.48;
            tieGroup.add(collar);
        });
    }

    // 6. Left & Right Solar Array Wings: Darth Vader ONLY gets bent wings (Image 3); ALL other enemies get flat hexagonal wings (Image 2)!
    if (isVader) {
        const leftWing = createBentWingSection(hullMat, darkPanelMat, -1, false);
        leftWing.position.x = -wingSpanX;
        const rightWing = createBentWingSection(hullMat, darkPanelMat, 1, false);
        rightWing.position.x = wingSpanX;
        tieGroup.add(leftWing, rightWing);
    } else {
        const leftWing = createHexagonalSolarWing(hullMat, darkPanelMat);
        leftWing.position.x = -wingSpanX;
        const rightWing = createHexagonalSolarWing(hullMat, darkPanelMat);
        rightWing.position.x = wingSpanX;
        tieGroup.add(leftWing, rightWing);
    }

    return tieGroup;
}

// --- Helper: Floating 3D HP Counter Label Above Every Enemy Ship (e.g. "15/15") ---
function drawEnemyHpCanvas(canvas, hp, maxHp, bracketColorHex) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const colorStr = '#' + bracketColorHex.toString(16).padStart(6, '0');
    ctx.fillStyle = 'rgba(10, 16, 28, 0.85)';
    ctx.strokeStyle = colorStr;
    ctx.lineWidth = 4;

    const r = 14;
    ctx.beginPath();
    ctx.moveTo(r + 4, 4);
    ctx.lineTo(w - r - 4, 4);
    ctx.quadraticCurveTo(w - 4, 4, w - 4, r + 4);
    ctx.lineTo(w - 4, h - r - 4);
    ctx.quadraticCurveTo(w - 4, h - 4, w - r - 4, h - 4);
    ctx.lineTo(r + 4, h - 4);
    ctx.quadraticCurveTo(4, h - 4, 4, h - r - 4);
    ctx.lineTo(4, r + 4);
    ctx.quadraticCurveTo(4, 4, r + 4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.max(0, hp)}/${maxHp}`, w / 2, h / 2 + 2);
}

function createEnemyHpLabelSprite(hp, maxHp, bracketColorHex) {
    const canvas = document.createElement('canvas');
    canvas.width = 220;
    canvas.height = 60;
    drawEnemyHpCanvas(canvas, hp, maxHp, bracketColorHex);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(4.2, 1.15, 1);
    sprite.position.set(0, 5.15, 0);
    return { sprite, canvas, texture };
}

function updateEnemyHpDisplay(u) {
    if (u.hpBarFill && u.maxHp > 1) {
        const hpRatio = Math.max(0, u.hp / u.maxHp);
        u.hpBarFill.scale.x = hpRatio;
        u.hpBarFill.position.x = -1.8 * (1 - hpRatio);
    }
    if (u.hpLabelCanvas && u.hpLabelTexture) {
        drawEnemyHpCanvas(u.hpLabelCanvas, u.hp, u.maxHp, u.bracketColor);
        u.hpLabelTexture.needsUpdate = true;
    }
}

// --- Spawn Chasing & Shooting TIE Fighters with Progressive Difficulty Tiers ---
function spawnEnemy(customOpts = null) {
    const dirKeys = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
    const sector = (customOpts && customOpts.sector) ? customOpts.sector : dirKeys[Math.floor(Math.random() * dirKeys.length)];

    // Choose Enemy Tier based on how far along the 5,500m trench Luke has progressed!
    const progressRatio = 1 - Math.max(0, state.distanceToPort) / INITIAL_DISTANCE;
    let tier = 1;
    const roll = Math.random();

    if (customOpts && customOpts.tier) {
        tier = customOpts.tier;
    } else if (progressRatio > 0.62 && !state.vaderSpawned) {
        // Spawn Darth Vader Elite Boss in the second half of the trench!
        tier = 4;
        state.vaderSpawned = true;
        r2Message.textContent = "⚠️ R2-D2: זהירות! דארת' ויידר (דרגה 4 - 10 חיים) רודף אחרינו!";
        audio.playR2Beep();
    } else if (progressRatio < 0.25) {
        tier = roll < 0.75 ? 1 : 2;
    } else if (progressRatio < 0.55) {
        tier = roll < 0.35 ? 1 : roll < 0.80 ? 2 : 3;
    } else {
        tier = roll < 0.20 ? 1 : roll < 0.55 ? 2 : roll < 0.88 ? 3 : 4;
    }

    const tierCfg = ENEMY_TIERS[tier];
    const diffCfg = DIFFICULTY_SETTINGS[state.difficulty] || DIFFICULTY_SETTINGS.normal;

    const enemyGroup = new THREE.Group();
    const spawnX = (customOpts && customOpts.x !== undefined) ? customOpts.x : (Math.random() - 0.5) * 24;
    const spawnY = (customOpts && customOpts.y !== undefined) ? customOpts.y : -4 + Math.random() * 14;
    const spawnZ = (customOpts && customOpts.z !== undefined) ? customOpts.z : -240;

    const tieModel = createMovieTIEFighter(tier);
    enemyGroup.add(tieModel);

    // Subtle military HUD target bracket around enemy
    const ringGeo = new THREE.RingGeometry(3.6, 3.74, 4);
    ringGeo.rotateZ(Math.PI / 4);
    const ringMat = new THREE.MeshBasicMaterial({
        color: tierCfg.bracketColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.24
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    enemyGroup.add(ring);

    // 3D Health Bar + Numeric HP Counter ("hp/maxHp") above every enemy ship
    let hpBarFill = null;
    const bgGeo = new THREE.PlaneGeometry(3.8, 0.38);
    const bgMat = new THREE.MeshBasicMaterial({ color: 0x111827, side: THREE.DoubleSide });
    const bgMesh = new THREE.Mesh(bgGeo, bgMat);
    bgMesh.position.set(0, 4.1, 0);
    enemyGroup.add(bgMesh);

    const fillGeo = new THREE.PlaneGeometry(3.6, 0.26);
    const fillMat = new THREE.MeshBasicMaterial({ color: tierCfg.bracketColor, side: THREE.DoubleSide });
    hpBarFill = new THREE.Mesh(fillGeo, fillMat);
    hpBarFill.position.set(0, 4.1, 0.05);
    enemyGroup.add(hpBarFill);

    const hpLabel = createEnemyHpLabelSprite(tierCfg.hp, tierCfg.hp, tierCfg.bracketColor);
    enemyGroup.add(hpLabel.sprite);

    const dirOffsets = {
        UP: { x: 0, y: 4.2 },
        DOWN: { x: 0, y: -4.2 },
        LEFT: { x: -6.2, y: 0 },
        RIGHT: { x: 6.2, y: 0 }
    };

    const customOffset = (customOpts && customOpts.preferredOffset)
        ? customOpts.preferredOffset
        : dirOffsets[sector];

    enemyGroup.position.set(spawnX, spawnY, spawnZ);
    enemyGroup.userData = {
        sector,
        tier,
        tierName: tierCfg.name,
        hp: tierCfg.hp,
        maxHp: tierCfg.hp,
        scoreValue: tierCfg.score,
        laserDamage: tierCfg.laserDamage * diffCfg.damageMul,
        fireInterval: 0.5,
        bracketColor: tierCfg.bracketColor,
        lastHitTime: 0,
        tieModel,
        hpBarFill,
        hpLabelCanvas: hpLabel.canvas,
        hpLabelTexture: hpLabel.texture,
        preferredOffset: customOffset,
        chaseZ: (customOpts && customOpts.chaseZ !== undefined) ? customOpts.chaseZ : (-52 - Math.random() * 40),
        chaseTimeRemaining: 7.5 + Math.random() * 4.5,
        chaseSpeed: tierCfg.chaseSpeed,
        fireTimer: 0.5,
        ringMesh: ring
    };

    scene.add(enemyGroup);
    enemies.push(enemyGroup);
}

// --- Spawn a Massive Enemy Wave Based on Difficulty (Easy: 1x5, Normal: 2x8, Hard: 3x10) ---
function spawnEnemyWave(waveSize, waveNum, totalWaves) {
    const dirKeys = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
    audio.playR2Beep();
    triggerFlash('#ff1744', 0.3);

    for (let i = 0; i < waveSize; i++) {
        const sector = dirKeys[i % dirKeys.length];
        const angle = (i / waveSize) * Math.PI * 2;
        const formX = Math.cos(angle) * 8.2;
        const formY = Math.sin(angle) * 4.6;
        const formZ = -215 - (i % 4) * 18;
        const chaseZ = -48 - (i % 5) * 14;

        spawnEnemy({
            sector,
            x: formX,
            y: formY,
            z: formZ,
            chaseZ,
            preferredOffset: { x: formX * 1.1, y: formY * 1.1 }
        });
    }

    r2Message.textContent = `🚨 גל חלליות אויב (${waveNum}/${totalWaves})! מופיעות ${waveSize} חלליות TIE במבנה קרב!`;
}

// --- Fire Player Quad Lasers (Spacebar — Supports Tap & Continuous Hold!) ---
function firePlayerWeapon() {
    const now = performance.now();
    if (now - state.lastFireTime < state.fireCooldown) return;
    state.lastFireTime = now;

    audio.playLaser();
    cockpitAnim.fireRecoil = 1.0;

    const dirCfg = DIRECTIONS[state.currentDir];
    let targetX = state.shipX + dirCfg.aimOffset.x * 0.85;
    let targetY = state.shipY + dirCfg.aimOffset.y * 0.85;
    let targetZ = -160;

    // Auto-lock onto chasing enemies in the chosen direction (or close to aim vector)
    let bestEnemy = null;
    let bestDist = Infinity;
    for (const enemy of enemies) {
        if (enemy.position.z < 2 && enemy.position.z > -240) {
            const currentEnemySector = getSectorForPosition(enemy.position.x, enemy.position.y);
            const matchesSector = (currentEnemySector === state.currentDir) || (enemy.userData.sector === state.currentDir);
            const dx = Math.abs(enemy.position.x - targetX);
            const dy = Math.abs(enemy.position.y - targetY);
            if (matchesSector || (dx < 7.0 && dy < 7.0)) {
                const dist = Math.abs(enemy.position.z);
                if (dist < bestDist) {
                    bestDist = dist;
                    bestEnemy = enemy;
                }
            }
        }
    }

    if (bestEnemy) {
        targetX = bestEnemy.position.x;
        targetY = bestEnemy.position.y;
        targetZ = bestEnemy.position.z;
    }

    const targetVec = new THREE.Vector3(targetX, targetY, targetZ);

    // Compute the EXACT real-time 3D world positions of the 4 X-Wing wingtip laser cannon muzzles!
    shipGroup.updateMatrixWorld(true);
    const wingOrigins = playerCannonTips.length === 4
        ? playerCannonTips.map(tip => tip.getWorldPosition(new THREE.Vector3()))
        : [
            new THREE.Vector3(state.shipX - 2.9, state.shipY + 0.35, 6.2),
            new THREE.Vector3(state.shipX + 2.9, state.shipY + 0.35, 6.2),
            new THREE.Vector3(state.shipX - 2.9, state.shipY - 1.55, 6.2),
            new THREE.Vector3(state.shipX + 2.9, state.shipY - 1.55, 6.2)
        ];

    // Trigger bright green muzzle flash right on all 4 wingtip cannons!
    cannonFlashTimer = 0.085;
    playerCannonFlashes.forEach(fl => {
        fl.material.opacity = 0.95;
        const s = 0.85 + Math.random() * 0.35;
        fl.scale.set(s, s, 1);
    });

    const boltLen = 7.2;
    wingOrigins.forEach(origin => {
        const bolt = createRealisticLaserBolt(0xff2222, boltLen, 0.085); // Iconic Star Wars RED X-Wing laser!
        const dirUnit = new THREE.Vector3().subVectors(targetVec, origin).normalize();
        // Start the tail of the laser bolt right at the cannon muzzle tip!
        bolt.position.copy(origin).addScaledVector(dirUnit, boltLen * 0.45);
        bolt.lookAt(targetVec);
        const velocity = dirUnit.multiplyScalar(320);
        bolt.userData = { velocity, damage: 1 };
        scene.add(bolt);
        playerLasers.push(bolt);
    });
}

// --- Summon 2 Allied X-Wing Wingmen via ALT for 10 Seconds (Lasers Deal 2 HP Damage, Limited to 2 Uses!) ---
function summonWingmenXWings() {
    if (!state.running || state.explodingDeathStar) return;

    if (state.wingmenTimer > 0) return;

    if (state.wingmenLeft <= 0) {
        audio.playErrorBeep();
        r2Message.textContent = '⚠️ R2-D2: כבר קראת ל-2 חלליות ה-X-Wing (ALT) פעמיים במשחק זה!';
        return;
    }

    state.wingmenLeft -= 1;
    state.wingmenTimer = 10.0; // Active for 10 full seconds!
    state.wingmenFireTimer = 0.05;
    triggerPilotHandAction('ALT');

    audio.playR2Beep();
    audio.playEvadeWhoosh();
    triggerFlash('#ffd54f', 0.3);

    if (wingmanLeftGroup && wingmanRightGroup) {
        wingmanLeftGroup.visible = true;
        wingmanRightGroup.visible = true;
        wingmanLeftGroup.position.set(state.shipX - 5.2, state.shipY - 0.8, -2.5);
        wingmanRightGroup.position.set(state.shipX + 5.2, state.shipY - 0.8, -2.5);
    }

    if (altBadge) {
        altBadge.classList.add('active');
    }
    if (wingmenCountVal) {
        wingmenCountVal.textContent = `✈️ פעיל (10.0ש')`;
    }
    r2Message.textContent = `✈️ R2-D2: 2 חלליות X-Wing הצטרפו לקרב ל-10 שניות! הלייזרים שלהן מורידים 2 חיים! (נותרו ${state.wingmenLeft})`;
}

function fireWingmenLasers() {
    if (!wingmanLeftGroup || !wingmanRightGroup) return;

    audio.playLaser();

    const boltMat = new THREE.MeshBasicMaterial({ color: 0x00e676 });
    const boltGeo = new THREE.CylinderGeometry(0.15, 0.15, 7.0, 6);
    boltGeo.rotateX(Math.PI / 2);

    const wingmenShips = [wingmanLeftGroup, wingmanRightGroup];
    const activeEnemies = enemies.filter(e => e.position.z < 2 && e.position.z > -250);

    wingmenShips.forEach((wShip, sIdx) => {
        let targetVec;
        if (activeEnemies.length > 0) {
            const chosenEnemy = activeEnemies[(sIdx + Math.floor(Math.random() * activeEnemies.length)) % activeEnemies.length];
            targetVec = chosenEnemy.position.clone();
        } else {
            targetVec = new THREE.Vector3(wShip.position.x, wShip.position.y, -180);
        }

        [-1.8, 1.8].forEach(cannonOffsetX => {
            const origin = new THREE.Vector3(
                wShip.position.x + cannonOffsetX,
                wShip.position.y,
                wShip.position.z - 2.0
            );
            const bolt = createRealisticLaserBolt(0xff2222, 7.2, 0.09); // Iconic Star Wars RED Rebel X-Wing wingman laser!
            bolt.position.copy(origin);
            bolt.lookAt(targetVec);
            const velocity = new THREE.Vector3().subVectors(targetVec, origin).normalize().multiplyScalar(335);
            // Each Wingman X-Wing laser hit removes 2 HP!
            bolt.userData = { velocity, damage: 2, isWingman: true };
            scene.add(bolt);
            playerLasers.push(bolt);
        });
    });
}

// --- Build a Real 3D Aerial Bomb / Torpedo Model ---
function createBombModel() {
    const bombGroup = new THREE.Group();

    const bodyMat = new THREE.MeshStandardMaterial({
        color: 0x263238,
        metalness: 0.75,
        roughness: 0.28
    });
    const warheadMat = new THREE.MeshStandardMaterial({
        color: 0xd32f2f,
        metalness: 0.5,
        roughness: 0.35
    });
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xffea00 });
    const finMat = new THREE.MeshStandardMaterial({
        color: 0x455a64,
        metalness: 0.65,
        roughness: 0.35
    });

    // 1. Cylindrical Fat Bomb Body (aligned along Z axis, nose at -Z)
    const bodyGeo = new THREE.CylinderGeometry(0.62, 0.62, 2.2, 16);
    bodyGeo.rotateX(Math.PI / 2);
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bombGroup.add(bodyMesh);

    // 2. Rounded Red Warhead Nose Cone at the front (-Z)
    const noseGeo = new THREE.SphereGeometry(0.62, 16, 12);
    noseGeo.scale(1, 1, 1.35);
    const noseMesh = new THREE.Mesh(noseGeo, warheadMat);
    noseMesh.position.z = -1.1;
    bombGroup.add(noseMesh);

    // Armed Fuze Tip at the very front of the bomb
    const fuzeGeo = new THREE.CylinderGeometry(0.10, 0.18, 0.45, 10);
    fuzeGeo.rotateX(Math.PI / 2);
    const fuzeMesh = new THREE.Mesh(fuzeGeo, stripeMat);
    fuzeMesh.position.z = -1.95;
    bombGroup.add(fuzeMesh);

    // 3. Two Bright Yellow Hazard Stripes around the bomb casing
    [-0.55, 0.35].forEach(zPos => {
        const bandGeo = new THREE.CylinderGeometry(0.635, 0.635, 0.22, 16);
        bandGeo.rotateX(Math.PI / 2);
        const band = new THREE.Mesh(bandGeo, stripeMat);
        band.position.z = zPos;
        bombGroup.add(band);
    });

    // 4. Tapered Rear Tail Cone (+Z)
    const tailConeGeo = new THREE.CylinderGeometry(0.32, 0.62, 0.95, 16);
    tailConeGeo.rotateX(Math.PI / 2);
    const tailCone = new THREE.Mesh(tailConeGeo, bodyMat);
    tailCone.position.z = 1.55;
    bombGroup.add(tailCone);

    // 5. Four Cruciform Tail Stabilizer Fins (+ and X fins at the rear)
    for (let i = 0; i < 4; i++) {
        const finGeo = new THREE.BoxGeometry(1.85, 0.10, 0.95);
        const fin = new THREE.Mesh(finGeo, finMat);
        fin.position.z = 1.65;
        fin.rotation.z = (i * Math.PI) / 2;
        bombGroup.add(fin);
    }

    // Box Stabilizer Ring around the tail fins (classic aerial bomb tail shroud!)
    const shroudGeo = new THREE.CylinderGeometry(0.88, 0.88, 0.55, 8, 1, true);
    shroudGeo.rotateX(Math.PI / 2);
    const shroudMat = new THREE.MeshStandardMaterial({
        color: 0xd32f2f,
        side: THREE.DoubleSide,
        metalness: 0.5,
        roughness: 0.4
    });
    const shroud = new THREE.Mesh(shroudGeo, shroudMat);
    shroud.position.z = 1.72;
    bombGroup.add(shroud);

    // 6. Fiery Rocket / Fuse Flame at the rear of the bomb
    const flameGeo = new THREE.ConeGeometry(0.36, 1.4, 10);
    flameGeo.rotateX(Math.PI / 2);
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xff6d00 });
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.z = 2.65;
    bombGroup.add(flame);

    return bombGroup;
}

// --- Drop Proton Bomb / Torpedo into the Exhaust Port (ENTER Key - 1 Bomb Only!) ---
function dropProtonBomb() {
    if (!state.running || state.explodingDeathStar || state.bombInFlight || state.bombsLeft <= 0) return;

    state.bombsLeft = 0;
    state.bombInFlight = true;
    if (bombCountVal) {
        bombCountVal.textContent = '💣 0 (הוטלה!)';
    }

    audio.playBombDrop();
    triggerPilotHandAction('ENTER');

    const bombGroup = createBombModel();
    // Spawn right underneath Luke's X-Wing fuselage
    bombGroup.position.set(state.shipX, state.shipY - 2.1, 1.5);

    // Check if the Thermal Exhaust Port is within lock range AND ship is aligned with the port!
    const isRangeValid = state.portInRange && exhaustPortGroup.position.z < 12 && exhaustPortGroup.position.z > -220;
    const isAlignedX = Math.abs(state.shipX - exhaustPortGroup.position.x) <= 6.8;
    const isPortLocked = isRangeValid && isAlignedX;

    bombGroup.userData = {
        lockedOnPort: isPortLocked,
        missReason: !isRangeValid
            ? 'הייתה לך רק פצצה אחת והטלת אותה לפני שפתח הפליטה היה בטווח — נפסלת!'
            : 'הטלת את הפצצה היחידה מהצד ולא מעל מרכז פתח הפליטה — הפצצה פספסה ונפסלת!',
        phase: 'FORWARD', // 'FORWARD' -> then 'DIVE_DOWN' into the shaft!
        vel: new THREE.Vector3(0, -6, -155)
    };

    if (isPortLocked) {
        r2Message.textContent = '🤖 R2-D2: הפצצה היחידה הוטלה לעבר פתח הפליטה!';
        forceBanner.textContent = '💣 הפצצה בדרך לפתח הפליטה... צפה לפגיעה בליבה!';
    } else {
        r2Message.textContent = '🤖 R2-D2: אוי לא! הטלת את הפצצה היחידה מוקדם מדי לפני פתח הפליטה!';
        forceBanner.textContent = '❌ הפצצה הוטלה מחוץ לטווח פתח הפליטה! ❌';
        forceBanner.classList.remove('hidden');
    }

    scene.add(bombGroup);
    bombs.push(bombGroup);
}

// --- Build a 3D Atomic Bomb Homing Missile Model ("Fat Man" Nuclear Bomb style, Launched via CTRL) ---
function createHomingMissileModel() {
    const nuke = new THREE.Group();

    const hullMat = new THREE.MeshStandardMaterial({
        color: 0x3b443b, // Dark military olive/charcoal nuclear casing
        metalness: 0.65,
        roughness: 0.35
    });
    const yellowHazardMat = new THREE.MeshBasicMaterial({ color: 0xffea00 });
    const blackHazardMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    const redNoseMat = new THREE.MeshStandardMaterial({
        color: 0xd32f2f,
        metalness: 0.5,
        roughness: 0.35
    });
    const radGreenMat = new THREE.MeshBasicMaterial({ color: 0x76ff03 });

    // 1. Fat Bulbous "Fat Man" Atomic Bomb Body (nose pointing toward +Z so `lookAt` aims nose at enemy)
    const bellyGeo = new THREE.SphereGeometry(0.82, 20, 16);
    bellyGeo.scale(1.0, 1.0, 1.42);
    const belly = new THREE.Mesh(bellyGeo, hullMat);
    nuke.add(belly);

    // 2. Bold Yellow & Black Nuclear Hazard Equatorial Bands around the fat belly
    const bandY1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.835, 0.835, 0.28, 20).rotateX(Math.PI / 2),
        yellowHazardMat
    );
    bandY1.position.z = 0.18;
    const bandB = new THREE.Mesh(
        new THREE.CylinderGeometry(0.84, 0.84, 0.16, 20).rotateX(Math.PI / 2),
        blackHazardMat
    );
    bandB.position.z = 0.0;
    const bandY2 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.835, 0.835, 0.28, 20).rotateX(Math.PI / 2),
        yellowHazardMat
    );
    bandY2.position.z = -0.18;
    nuke.add(bandY1, bandB, bandY2);

    // 3. Nuclear Radiation Trefoil Badges (☢️) on the sides & top of the bomb
    const makeRadiationBadge = () => {
        const badge = new THREE.Group();
        const disc = new THREE.Mesh(new THREE.CircleGeometry(0.36, 16), yellowHazardMat);
        badge.add(disc);
        // 3 black radiation fan blades
        for (let b = 0; b < 3; b++) {
            const bladeGeo = new THREE.CircleGeometry(0.31, 8, (b * Math.PI * 2) / 3, Math.PI / 3);
            const blade = new THREE.Mesh(bladeGeo, blackHazardMat);
            blade.position.z = 0.01;
            badge.add(blade);
        }
        const centerDot = new THREE.Mesh(new THREE.CircleGeometry(0.08, 12), yellowHazardMat);
        centerDot.position.z = 0.02;
        badge.add(centerDot);
        return badge;
    };

    const leftBadge = makeRadiationBadge();
    leftBadge.position.set(-0.83, 0, 0);
    leftBadge.rotation.y = -Math.PI / 2;
    const rightBadge = makeRadiationBadge();
    rightBadge.position.set(0.83, 0, 0);
    rightBadge.rotation.y = Math.PI / 2;
    const topBadge = makeRadiationBadge();
    topBadge.position.set(0, 0.83, 0);
    topBadge.rotation.x = -Math.PI / 2;
    nuke.add(leftBadge, rightBadge, topBadge);

    // 4. Blunt Red Warhead Nose Cap (+Z) with 4 Contact Fuze Antennae Rods
    const noseCapGeo = new THREE.SphereGeometry(0.56, 16, 12);
    const noseCap = new THREE.Mesh(noseCapGeo, redNoseMat);
    noseCap.position.z = 0.88;
    nuke.add(noseCap);

    // 4 Forward Fuze Rods sticking out of the nose (classic Fat Man atomic bomb detail)
    [
        { x: -0.22, y: 0.22 },
        { x: 0.22, y: 0.22 },
        { x: -0.22, y: -0.22 },
        { x: 0.22, y: -0.22 }
    ].forEach(pos => {
        const rodGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.45, 6);
        rodGeo.rotateX(Math.PI / 2);
        const rod = new THREE.Mesh(rodGeo, yellowHazardMat);
        rod.position.set(pos.x, pos.y, 1.42);
        nuke.add(rod);
    });

    // 5. Tapered Rear Tail Cone & Iconic Square "Box Tail" Fin Shroud (-Z)
    const tailConeGeo = new THREE.CylinderGeometry(0.38, 0.72, 0.85, 16);
    tailConeGeo.rotateX(Math.PI / 2);
    const tailCone = new THREE.Mesh(tailConeGeo, hullMat);
    tailCone.position.z = -1.15;
    nuke.add(tailCone);

    // 4 Diagonal Stabilizer Struts inside the tail
    for (let i = 0; i < 4; i++) {
        const finGeo = new THREE.BoxGeometry(1.45, 0.08, 0.85);
        const fin = new THREE.Mesh(finGeo, hullMat);
        fin.position.z = -1.45;
        fin.rotation.z = (i * Math.PI) / 2 + Math.PI / 4;
        nuke.add(fin);
    }

    // Square Box-Tail Shroud Frame at the back of the atomic bomb
    const boxSize = 1.18;
    const barThick = 0.10;
    const tailDepth = 0.72;
    const boxFrameGroup = new THREE.Group();
    boxFrameGroup.position.z = -1.55;

    const topPlate = new THREE.Mesh(new THREE.BoxGeometry(boxSize, barThick, tailDepth), yellowHazardMat);
    topPlate.position.y = boxSize / 2;
    const botPlate = new THREE.Mesh(new THREE.BoxGeometry(boxSize, barThick, tailDepth), yellowHazardMat);
    botPlate.position.y = -boxSize / 2;
    const leftPlate = new THREE.Mesh(new THREE.BoxGeometry(barThick, boxSize, tailDepth), hullMat);
    leftPlate.position.x = -boxSize / 2;
    const rightPlate = new THREE.Mesh(new THREE.BoxGeometry(barThick, boxSize, tailDepth), hullMat);
    rightPlate.position.x = boxSize / 2;
    boxFrameGroup.add(topPlate, botPlate, leftPlate, rightPlate);
    nuke.add(boxFrameGroup);

    // 6. Glowing Radioactive Green/Yellow Nuclear Thruster Plume at rear (-Z)
    const thrusterGeo = new THREE.ConeGeometry(0.36, 1.35, 12);
    thrusterGeo.rotateX(-Math.PI / 2);
    const thruster = new THREE.Mesh(thrusterGeo, radGreenMat);
    thruster.position.z = -2.25;
    nuke.add(thruster);

    return nuke;
}

function selectTargetEnemyForMissile() {
    if (enemies.length === 0) return null;
    // Prefer an enemy in the player's current 4-way firing direction, or the closest/highest-tier enemy
    let best = null;
    let bestScore = -Infinity;
    for (const enemy of enemies) {
        const inDir = enemy.userData.sector === state.currentDir ? 1000 : 0;
        const tierWeight = (enemy.userData.tier || 1) * 100;
        const distScore = -Math.abs(enemy.position.z);
        const total = inDir + tierWeight + distScore;
        if (total > bestScore) {
            bestScore = total;
            best = enemy;
        }
    }
    return best || enemies[0];
}

// --- Fire Guaranteed-Hit Homing Missile (CTRL Key - 3 Missiles, 2 Hits Each!) ---
function fireHomingMissile() {
    if (!state.running || state.explodingDeathStar) return;

    if (state.missilesLeft <= 0) {
        r2Message.textContent = '🤖 R2-D2: אזלו כל הטילים המתבייתים (0/3)!';
        return;
    }

    // Guarantee there is an enemy to hit! If trench is momentarily empty, spawn one immediately
    if (enemies.length === 0) {
        spawnEnemy();
    }

    const targetEnemy = selectTargetEnemyForMissile();
    state.missilesLeft -= 1;
    if (missileCountVal) {
        missileCountVal.textContent = `🚀 ${state.missilesLeft}`;
    }

    audio.playMissileLaunch();
    triggerPilotHandAction('CTRL');

    const missile = createHomingMissileModel();
    missile.position.set(state.shipX, state.shipY - 1.4, 1.8);
    missile.userData = {
        target: targetEnemy,
        speed: 215
    };

    r2Message.textContent = `🚀 R2-D2: טיל מתביית שוגר! ננעל על ${targetEnemy.userData.tierName} (נותרו ${state.missilesLeft} טילים)`;

    scene.add(missile);
    homingMissiles.push(missile);
}

// --- Procedural Weathered Millennium Falcon Hull Texture (512x512 CanvasTexture, cached) ---
let _falconHullTex = null;
function createFalconHullTexture() {
    if (_falconHullTex) return _falconHullTex;
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // Warm off-white / weathered Corellian light steel-gray base
    ctx.fillStyle = '#d3d0c8';
    ctx.fillRect(0, 0, size, size);

    const cx = size * 0.5;
    const cy = size * 0.5;
    const saucerR = 158; // matches saucer R=4.55 mapped across 15.2 world units

    // Subtle deterministic PRNG so texture is crisp & repeatable
    let seed = 1977;
    function rand() {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
    }

    // Outer rectangular armor plate grid (covers forward mandibles & side extensions)
    for (let y = 0; y < size; y += 24) {
        for (let x = 0; x < size; x += 32) {
            const shade = 202 + Math.floor(rand() * 24);
            ctx.fillStyle = `rgb(${shade}, ${shade - 2}, ${shade - 8})`;
            ctx.fillRect(x + 1, y + 1, 30, 22);
            ctx.strokeStyle = 'rgba(34, 38, 44, 0.42)';
            ctx.lineWidth = 1.2;
            ctx.strokeRect(x + 0.5, y + 0.5, 31, 23);
        }
    }

    // Radial pie-slice Corellian saucer hull panels (24 wedges x 3 concentric rings)
    const rings = [42, 86, 126, saucerR];
    const wedges = 24;
    for (let rIdx = 0; rIdx < rings.length - 1; rIdx++) {
        const r0 = rings[rIdx];
        const r1 = rings[rIdx + 1];
        for (let w = 0; w < wedges; w++) {
            const a0 = (w / wedges) * Math.PI * 2;
            const a1 = ((w + 1) / wedges) * Math.PI * 2;
            const v = 196 + Math.floor(rand() * 30);
            ctx.beginPath();
            ctx.arc(cx, cy, r1, a0, a1);
            ctx.arc(cx, cy, r0, a1, a0, true);
            ctx.closePath();
            ctx.fillStyle = `rgb(${v}, ${v - 2}, ${v - 7})`;
            ctx.fill();
            ctx.strokeStyle = 'rgba(32, 36, 42, 0.55)';
            ctx.lineWidth = 1.4;
            ctx.stroke();

            // Subtle interior maintenance hatch / panel seam on alternating wedges
            if (rand() < 0.45) {
                const am = (a0 + a1) * 0.5;
                const rm = (r0 + r1) * 0.5;
                ctx.save();
                ctx.translate(cx + Math.cos(am) * rm, cy + Math.sin(am) * rm);
                ctx.rotate(am);
                ctx.fillStyle = rand() < 0.35 ? 'rgba(65, 70, 76, 0.42)' : 'rgba(232, 230, 222, 0.55)';
                ctx.fillRect(-7, -4, 14, 8);
                ctx.strokeStyle = 'rgba(30, 34, 40, 0.5)';
                ctx.lineWidth = 0.9;
                ctx.strokeRect(-7, -4, 14, 8);
                ctx.restore();
            }
        }
    }

    // Subtle weathered rusty-red / terracotta accent wedges on the saucer (matching photo!)
    const redWedges = [
        { r0: 112, r1: 152, a0: -1.95, a1: -1.78 },
        { r0: 112, r1: 152, a0: -1.36, a1: -1.19 },
        { r0: 46,  r1: 72,  a0: -0.35, a1: 0.12 },
        { r0: 46,  r1: 72,  a0: 2.85,  a1: 3.30 },
        { r0: 94,  r1: 124, a0: 0.45,  a1: 0.62 }
    ];
    ctx.fillStyle = 'rgba(142, 73, 60, 0.68)';
    redWedges.forEach(rw => {
        ctx.beginPath();
        ctx.arc(cx, cy, rw.r1, rw.a0, rw.a1);
        ctx.arc(cx, cy, rw.r0, rw.a1, rw.a0, true);
        ctx.closePath();
        ctx.fill();
    });

    // Dark carbon blast-scorch & oil weathering streaks (like the front-right hull scorch in photo!)
    const scorches = [
        { x: cx + 62, y: cy - 82, rx: 24, ry: 11, rot: -0.45, a: 0.42 },
        { x: cx - 54, y: cy + 78, rx: 28, ry: 14, rot: 0.3, a: 0.28 },
        { x: cx + 30, y: cy + 96, rx: 32, ry: 14, rot: -0.2, a: 0.26 },
        { x: cx - 72, y: cy - 64, rx: 18, ry: 9,  rot: 0.5, a: 0.24 }
    ];
    scorches.forEach(sc => {
        ctx.save();
        ctx.translate(sc.x, sc.y);
        ctx.rotate(sc.rot);
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, sc.rx);
        grad.addColorStop(0, `rgba(24, 22, 20, ${sc.a})`);
        grad.addColorStop(0.55, `rgba(45, 42, 38, ${sc.a * 0.45})`);
        grad.addColorStop(1, 'rgba(45, 42, 38, 0)');
        ctx.fillStyle = grad;
        ctx.scale(1, sc.ry / sc.rx);
        ctx.beginPath();
        ctx.arc(0, 0, sc.rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    });

    // Fine directional airflow grime streaks & micro-rivet detailing
    for (let i = 0; i < 140; i++) {
        const sx = rand() * size;
        const sy = rand() * size;
        const len = 10 + rand() * 34;
        ctx.strokeStyle = `rgba(38, 36, 32, ${0.07 + rand() * 0.14})`;
        ctx.lineWidth = 0.8 + rand() * 1.4;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + (rand() - 0.5) * 4, sy + len);
        ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 4;
    _falconHullTex = tex;
    return tex;
}

// --- Cached Photorealistic 3D Millennium Falcon Geometries & Materials (~6 merged draw calls!) ---
let _falconAssets = null;
function getFalconAssets() {
    if (_falconAssets) return _falconAssets;

    const hullGeos = [];
    const trimGeos = [];
    const darkGeos = [];
    const redGeos = [];
    const glassGeos = [];
    const engineGeos = [];

    function applyPlanarHullUVs(g) {
        const pos = g.attributes.position;
        const uv = new Float32Array(pos.count * 2);
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i);
            const z = pos.getZ(i);
            uv[i * 2] = Math.min(0.99, Math.max(0.01, 0.5 + x / 15.2));
            uv[i * 2 + 1] = Math.min(0.99, Math.max(0.01, 0.5 + z / 15.2));
        }
        g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        return g;
    }

    function pushGeo(arr, geo, px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0, planarUV = false) {
        const m = new THREE.Matrix4();
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'XYZ'));
        m.compose(new THREE.Vector3(px, py, pz), q, new THREE.Vector3(1, 1, 1));
        geo.applyMatrix4(m);
        if (planarUV) applyPlanarHullUVs(geo);
        arr.push(geo);
    }

    // 1. Flat Beveled Saucer Disc Hull (Upper + Lower tapered cones + recessed mechanical perimeter rim)
    pushGeo(hullGeos, new THREE.CylinderGeometry(2.30, 4.55, 0.54, 36), 0, 0.44, 0, 0, 0, 0, true);
    pushGeo(hullGeos, new THREE.CylinderGeometry(4.55, 2.30, 0.48, 36), 0, -0.40, 0, 0, 0, 0, true);
    pushGeo(darkGeos, new THREE.CylinderGeometry(4.44, 4.44, 0.38, 36), 0, 0.01, 0);

    // Armored perimeter rim blocks & mechanical side greebles around the saucer edge
    for (let i = 0; i < 32; i++) {
        const ang = (i / 32) * Math.PI * 2;
        const x = Math.sin(ang) * 4.48;
        const z = Math.cos(ang) * 4.48;
        // Skip rear sublight engine arc (+Z) and front mandible root (-Z)
        if (z > 2.35 || (z < -2.35 && Math.abs(x) < 3.45)) continue;
        // Skip lateral docking ring zones
        if (Math.abs(z - 0.25) < 0.85 && Math.abs(x) > 3.9) continue;
        pushGeo(i % 2 === 0 ? trimGeos : darkGeos, new THREE.BoxGeometry(0.68, 0.34, 0.28), x, 0.02, z, 0, ang, 0);
        if (i % 3 === 0) {
            pushGeo(trimGeos, new THREE.BoxGeometry(0.24, 0.14, 0.42), Math.sin(ang) * 3.85, 0.36, Math.cos(ang) * 3.85, 0, ang, 0);
        }
    }

    // 2. Twin Forward Mandibles with Central Front Notch, Mechanical Sidewalls & 4 Dark Recessed Maintenance Bays
    for (const s of [-1, 1]) {
        const shape = new THREE.Shape();
        if (s > 0) {
            shape.moveTo(0.54, 2.15);
            shape.lineTo(3.72, 2.15);
            shape.lineTo(1.74, 7.22);
            shape.lineTo(0.50, 7.22);
            shape.closePath();
        } else {
            shape.moveTo(-0.50, 7.22);
            shape.lineTo(-1.74, 7.22);
            shape.lineTo(-3.72, 2.15);
            shape.lineTo(-0.54, 2.15);
            shape.closePath();
        }
        const mGeo = new THREE.ExtrudeGeometry(shape, {
            depth: 0.40,
            bevelEnabled: true,
            bevelThickness: 0.13,
            bevelSize: 0.11,
            bevelSegments: 2
        });
        // Rotate -PI/2 around X so shape +Y -> -Z (forward) and depth Z -> +Y (up)
        pushGeo(hullGeos, mGeo, 0, -0.20, 0, -Math.PI / 2, 0, 0, true);

        // Dark mechanical sidewall lining inside the central notch + ribs
        pushGeo(darkGeos, new THREE.BoxGeometry(0.18, 0.42, 4.95), s * 0.46, 0.0, -4.68);
        for (let rz = -3.0; rz >= -6.9; rz -= 0.78) {
            pushGeo(trimGeos, new THREE.BoxGeometry(0.14, 0.36, 0.24), s * 0.49, 0.02, rz);
        }

        // Dark mechanical outer bevel strip along each mandible outer flank
        const outerLen = Math.hypot(3.72 - 1.74, 7.22 - 2.15);
        const outerAng = Math.atan2(s * (1.74 - 3.72), -(7.22 - 2.15));
        pushGeo(darkGeos, new THREE.BoxGeometry(0.24, 0.36, outerLen * 0.94), s * 2.74, -0.02, -4.68, 0, outerAng, 0);
        for (let k = 0; k < 5; k++) {
            const frac = (k + 0.5) / 5;
            const gx = s * THREE.MathUtils.lerp(3.55, 1.88, frac);
            const gz = THREE.MathUtils.lerp(-2.55, -6.95, frac);
            pushGeo(trimGeos, new THREE.BoxGeometry(0.20, 0.26, 0.38), gx, 0.0, gz, 0, outerAng, 0);
        }

        // Armored squared front mandible tip bumper & recessed tip detailing
        pushGeo(darkGeos, new THREE.BoxGeometry(1.18, 0.44, 0.32), s * 1.12, 0.0, -7.28);
        pushGeo(trimGeos, new THREE.BoxGeometry(1.24, 0.14, 0.26), s * 1.12, 0.24, -7.24);
        pushGeo(redGeos,  new THREE.BoxGeometry(0.22, 0.12, 0.08), s * 1.48, 0.02, -7.45);

        // 2 Iconic Dark Recessed Circular Maintenance Bays per Mandible (4 total on top deck!)
        const bays = [
            { x: s * 1.62, z: -4.25, r: 0.46 },
            { x: s * 1.24, z: -5.82, r: 0.40 }
        ];
        bays.forEach(b => {
            // Outer beveled collar ring
            pushGeo(trimGeos, new THREE.TorusGeometry(b.r + 0.04, 0.065, 8, 20), b.x, 0.35, b.z, Math.PI / 2, 0, 0);
            // Deep dark circular pit
            pushGeo(darkGeos, new THREE.CylinderGeometry(b.r, b.r * 0.92, 0.14, 20), b.x, 0.31, b.z);
            // Internal machinery pipes & cross-strut inside the pit (just like the photo!)
            pushGeo(trimGeos, new THREE.BoxGeometry(b.r * 1.65, 0.07, 0.09), b.x, 0.36, b.z, 0, s * 0.35, 0);
            pushGeo(trimGeos, new THREE.BoxGeometry(0.11, 0.08, b.r * 1.35), b.x + s * 0.10, 0.36, b.z, 0, -s * 0.2, 0);
        });

        // Raised surface sensor boxes & conduits along each mandible
        pushGeo(trimGeos, new THREE.BoxGeometry(0.42, 0.16, 0.62), s * 1.02, 0.38, -3.55);
        pushGeo(trimGeos, new THREE.BoxGeometry(0.10, 0.08, 3.65), s * 0.78, 0.36, -5.05);
        pushGeo(trimGeos, new THREE.BoxGeometry(0.10, 0.08, 2.85), s * 1.98, 0.36, -3.85, 0, s * 0.24, 0);

        // Weathered rusty-red / terracotta accent armor plates at the mandible roots (photo match!)
        pushGeo(redGeos, new THREE.BoxGeometry(0.68, 0.06, 0.72), s * 2.18, 0.36, -3.35, 0, s * 0.22, 0);
        pushGeo(redGeos, new THREE.BoxGeometry(0.48, 0.06, 0.56), s * 1.55, 0.36, -2.55, 0, s * 0.12, 0);
    }

    // Dark recessed central notch forward cargo bulkhead between the twin mandibles
    pushGeo(darkGeos, new THREE.BoxGeometry(1.12, 0.44, 0.55), 0, 0.02, -2.55);
    pushGeo(trimGeos, new THREE.BoxGeometry(0.84, 0.16, 0.36), 0, 0.14, -2.72);

    // 3. Raised Central Armored Dorsal Bridge Spine (prominent rectangular spine from turret to front notch!)
    pushGeo(hullGeos, new THREE.BoxGeometry(1.66, 0.32, 3.45), 0, 0.62, -2.65, 0.065, 0, 0, true);
    // Raised twin side rails & technical channels on top of the central spine
    pushGeo(trimGeos, new THREE.BoxGeometry(0.20, 0.14, 3.30), -0.68, 0.76, -2.65, 0.065, 0, 0);
    pushGeo(trimGeos, new THREE.BoxGeometry(0.20, 0.14, 3.30),  0.68, 0.76, -2.65, 0.065, 0, 0);
    pushGeo(darkGeos, new THREE.BoxGeometry(0.32, 0.08, 2.95),  0.00, 0.77, -2.68, 0.065, 0, 0);
    pushGeo(trimGeos, new THREE.BoxGeometry(0.12, 0.10, 2.75), -0.28, 0.79, -2.65, 0.065, 0, 0);
    pushGeo(trimGeos, new THREE.BoxGeometry(0.12, 0.10, 2.75),  0.28, 0.79, -2.65, 0.065, 0, 0);
    pushGeo(darkGeos, new THREE.BoxGeometry(1.52, 0.24, 0.22),  0.00, 0.48, -4.42);

    // 4. Circular Central Dorsal Turret Platform & Quad-Laser Turret Well (4 parallel barrels!)
    pushGeo(hullGeos, new THREE.CylinderGeometry(1.52, 1.72, 0.24, 28), 0, 0.75, 0.12, 0, 0, 0, true);
    pushGeo(trimGeos, new THREE.TorusGeometry(1.54, 0.075, 8, 28), 0, 0.85, 0.12, Math.PI / 2, 0, 0);
    // Subtle rusty-red accent plates on left & right of central circular turret platform
    pushGeo(redGeos, new THREE.BoxGeometry(0.42, 0.05, 0.62), -1.16, 0.87, 0.12, 0, 0.18, 0);
    pushGeo(redGeos, new THREE.BoxGeometry(0.42, 0.05, 0.62),  1.16, 0.87, 0.12, 0, -0.18, 0);

    // Recessed turret cupola & smoked octagonal glass dome + frame
    pushGeo(darkGeos, new THREE.CylinderGeometry(0.68, 0.74, 0.18, 20), 0, 0.88, 0.12);
    pushGeo(glassGeos, new THREE.CylinderGeometry(0.44, 0.62, 0.22, 12), 0, 0.96, 0.12);
    pushGeo(trimGeos, new THREE.TorusGeometry(0.60, 0.055, 8, 20), 0, 0.95, 0.12, Math.PI / 2, 0, 0);
    for (let sIdx = 0; sIdx < 4; sIdx++) {
        pushGeo(trimGeos, new THREE.BoxGeometry(0.05, 0.04, 1.18), 0, 1.07, 0.12, 0, (sIdx * Math.PI) / 4, 0);
    }

    // 4 Parallel Dark Quad-Laser Cannon Barrels extending forward-up from the dorsal turret
    const quadOffsets = [
        [-0.14, 1.09], [0.14, 1.09],
        [-0.14, 0.97], [0.14, 0.97]
    ];
    pushGeo(darkGeos, new THREE.BoxGeometry(0.48, 0.24, 0.44), 0, 1.03, -0.04);
    quadOffsets.forEach(([bx, by]) => {
        pushGeo(darkGeos, new THREE.CylinderGeometry(0.042, 0.052, 1.25, 8), bx, by + 0.05, -0.58, Math.PI / 2 + 0.14, 0, 0);
    });

    // Matching Ventral Turret Bulge on the underside
    pushGeo(hullGeos, new THREE.CylinderGeometry(1.52, 1.28, 0.22, 24), 0, -0.68, 0.12, 0, 0, 0, true);
    pushGeo(darkGeos, new THREE.CylinderGeometry(0.55, 0.45, 0.18, 16), 0, -0.82, 0.12);

    // 5. Starboard (+X) Ribbed Cylindrical Cockpit Corridor Tube + Conical Multi-Pane Cockpit Canopy
    const tubeP0 = new THREE.Vector3(3.15, 0.06, -0.78);
    const tubeP1 = new THREE.Vector3(4.56, 0.10, -3.12);
    const tubeMid = new THREE.Vector3().addVectors(tubeP0, tubeP1).multiplyScalar(0.5);
    const tubeLen = tubeP0.distanceTo(tubeP1);
    const tubeYaw = Math.atan2(tubeP1.x - tubeP0.x, tubeP1.z - tubeP0.z);

    // Main cylindrical tube (aligned along local Z after rotateX(PI/2), then yawed)
    const tubeBase = new THREE.CylinderGeometry(0.54, 0.60, tubeLen, 18);
    tubeBase.rotateX(Math.PI / 2);
    pushGeo(hullGeos, tubeBase, tubeMid.x, tubeMid.y, tubeMid.z, 0, tubeYaw, 0, true);

    // 6 Ribbed expansion collar rings + dark recessed joint seams along the cockpit corridor tube
    for (let r = 0; r < 6; r++) {
        const frac = (r + 0.6) / 6.2;
        const rxp = THREE.MathUtils.lerp(tubeP0.x, tubeP1.x, frac);
        const ryp = THREE.MathUtils.lerp(tubeP0.y, tubeP1.y, frac);
        const rzp = THREE.MathUtils.lerp(tubeP0.z, tubeP1.z, frac);
        const ringRad = THREE.MathUtils.lerp(0.60, 0.55, frac);
        pushGeo(trimGeos, new THREE.TorusGeometry(ringRad, 0.052, 8, 18), rxp, ryp, rzp, 0, tubeYaw, 0);
        pushGeo(darkGeos, new THREE.TorusGeometry(ringRad - 0.01, 0.032, 6, 16), rxp + Math.sin(tubeYaw) * 0.12, ryp, rzp + Math.cos(tubeYaw) * 0.12, 0, tubeYaw, 0);
    }

    // Fairing gusset blending cockpit tube cleanly into right saucer shoulder
    pushGeo(hullGeos, new THREE.BoxGeometry(1.15, 0.44, 1.55), 3.35, 0.08, -1.78, 0, 0.45, 0, true);

    // Conical Multi-Pane Cockpit Nose pointing straight forward (-Z) at (+4.58, +0.10, -3.12..-4.95)
    const cxP = 4.58;
    const cyP = 0.10;
    // Armored cylindrical base collar
    const ckCollar = new THREE.CylinderGeometry(0.60, 0.62, 0.52, 18);
    ckCollar.rotateX(Math.PI / 2);
    pushGeo(hullGeos, ckCollar, cxP, cyP, -3.32, 0, 0, 0, true);
    pushGeo(trimGeos, new THREE.TorusGeometry(0.61, 0.055, 8, 18), cxP, cyP, -3.56);

    // Tapered dark smoked-glass conical canopy (wide at back -3.58, tapered to front nose ring -4.92)
    const ckGlass = new THREE.CylinderGeometry(0.32, 0.58, 1.34, 16);
    ckGlass.rotateX(-Math.PI / 2);
    pushGeo(glassGeos, ckGlass, cxP, cyP, -4.25);

    // Solid metallic lower cheek armor under the conical cockpit
    const ckCheek = new THREE.CylinderGeometry(0.33, 0.59, 1.34, 12, 1, false, Math.PI * 0.65, Math.PI * 0.70);
    ckCheek.rotateX(-Math.PI / 2);
    pushGeo(trimGeos, ckCheek, cxP, cyP - 0.01, -4.25);

    // 8 Metallic Radial Canopy Frame Struts tapering cleanly along the cockpit cone (photo signature!)
    for (let sIdx = 0; sIdx < 8; sIdx++) {
        const a = (sIdx / 8) * Math.PI * 2;
        const pRear = new THREE.Vector3(cxP + Math.cos(a) * 0.585, cyP + Math.sin(a) * 0.585, -3.58);
        const pFront = new THREE.Vector3(cxP + Math.cos(a) * 0.325, cyP + Math.sin(a) * 0.325, -4.92);
        const mid = new THREE.Vector3().addVectors(pRear, pFront).multiplyScalar(0.5);
        const strutLen = pRear.distanceTo(pFront);
        const strutGeo = new THREE.BoxGeometry(0.052, 0.052, strutLen);
        const dir = new THREE.Vector3().subVectors(pFront, pRear).normalize();
        const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
        const mat = new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1));
        strutGeo.applyMatrix4(mat);
        trimGeos.push(strutGeo);
    }
    // Mid-cone metallic circumferential window divider ring + iconic circular nose viewring
    pushGeo(trimGeos, new THREE.TorusGeometry(0.455, 0.042, 8, 18), cxP, cyP, -4.25);
    pushGeo(trimGeos, new THREE.TorusGeometry(0.32, 0.052, 8, 18), cxP, cyP, -4.92);
    pushGeo(glassGeos, new THREE.CircleGeometry(0.30, 16), cxP, cyP, -4.93, Math.PI, 0, 0);

    // 6. Port (-X) & Starboard (+X) Lateral Cylindrical Docking Rings
    for (const s of [-1, 1]) {
        // Armored side corridor housing jutting out from saucer flank
        pushGeo(hullGeos, new THREE.BoxGeometry(1.48, 0.66, 1.56), s * 4.35, 0.04, 0.25, 0, 0, 0, true);
        pushGeo(trimGeos, new THREE.BoxGeometry(1.38, 0.14, 1.12), s * 4.32, 0.42, 0.25);
        pushGeo(darkGeos, new THREE.BoxGeometry(1.42, 0.24, 0.18), s * 4.34, 0.04, 1.06);
        pushGeo(darkGeos, new THREE.BoxGeometry(1.42, 0.24, 0.18), s * 4.34, 0.04, -0.56);

        // Protruding cylindrical docking airlock collar + recessed dark hatch ring
        const dockCyl = new THREE.CylinderGeometry(0.60, 0.65, 0.46, 20);
        dockCyl.rotateZ(Math.PI / 2);
        pushGeo(trimGeos, dockCyl, s * 5.08, 0.04, 0.25);
        pushGeo(trimGeos, new THREE.TorusGeometry(0.58, 0.07, 8, 20), s * 5.31, 0.04, 0.25, 0, Math.PI / 2, 0);
        const hatchDisc = new THREE.CylinderGeometry(0.52, 0.52, 0.08, 18);
        hatchDisc.rotateZ(Math.PI / 2);
        pushGeo(darkGeos, hatchDisc, s * 5.28, 0.04, 0.25);
    }

    // 7. Front-Left (-X, -Z) Curved Rectangular Sensor Dish (EXACT match to user's reference photo!)
    const dx = -2.18;
    const dy = 0.54;
    const dz = -1.78;
    // Circular rotating dish turret base + structural mast
    pushGeo(trimGeos, new THREE.CylinderGeometry(0.32, 0.42, 0.18, 16), dx, dy, dz);
    pushGeo(darkGeos, new THREE.CylinderGeometry(0.11, 0.14, 0.52, 10), dx, dy + 0.28, dz, -0.18, 0, 0.12);
    // Concave curved rectangular dish (5 angled segments forming a smooth rectangular radar curve facing forward-left!)
    const dishYaw = 0.52;
    const dishPitch = -0.24;
    const dishCenter = new THREE.Vector3(dx - 0.06, dy + 0.62, dz - 0.08);
    const dishQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(dishPitch, dishYaw, 0, 'YXZ'));
    for (let seg = -2; seg <= 2; seg++) {
        const localX = seg * 0.23;
        const localZ = -Math.abs(seg) * Math.abs(seg) * 0.036;
        const segRotY = seg * 0.14;
        const pLocal = new THREE.Vector3(localX, 0, localZ).applyQuaternion(dishQuat).add(dishCenter);
        const qFinal = dishQuat.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), segRotY));
        const panelG = new THREE.BoxGeometry(0.245, 0.66, 0.055);
        panelG.applyMatrix4(new THREE.Matrix4().compose(pLocal, qFinal, new THREE.Vector3(1, 1, 1)));
        darkGeos.push(panelG);

        // Top & bottom metallic frame rails on each dish segment
        for (const ryOff of [-0.33, 0, 0.33]) {
            const rLocal = new THREE.Vector3(localX, ryOff, localZ - 0.025).applyQuaternion(dishQuat).add(dishCenter);
            const railG = new THREE.BoxGeometry(0.25, 0.045, 0.055);
            railG.applyMatrix4(new THREE.Matrix4().compose(rLocal, qFinal, new THREE.Vector3(1, 1, 1)));
            trimGeos.push(railG);
        }
    }
    // Central radar receiver feed-horn prong projecting forward from the rectangular dish
    const hornPos = new THREE.Vector3(0, 0, -0.22).applyQuaternion(dishQuat).add(dishCenter);
    const hornG = new THREE.BoxGeometry(0.08, 0.12, 0.38);
    hornG.applyMatrix4(new THREE.Matrix4().compose(hornPos, dishQuat, new THREE.Vector3(1, 1, 1)));
    trimGeos.push(hornG);

    // 8. Rear 6 Dark Recessed Circular Cooling Exhaust Vents (curved arc across rear dorsal deck!)
    const ventAnglesDeg = [-50, -32, -14, 14, 32, 50];
    ventAnglesDeg.forEach(deg => {
        const rad = (deg * Math.PI) / 180;
        const vr = 2.78;
        const vx = Math.sin(rad) * vr;
        const vz = Math.cos(rad) * vr + 0.10;
        const vy = 0.56;
        // Tilt slightly outward along the rear saucer slope
        const slopePitch = Math.cos(rad) * 0.19;
        const slopeRoll = -Math.sin(rad) * 0.19;

        // Outer beveled metal ring
        pushGeo(trimGeos, new THREE.TorusGeometry(0.39, 0.06, 8, 20), vx, vy + 0.03, vz, Math.PI / 2 + slopePitch, 0, slopeRoll);
        // Dark sunken vent well
        pushGeo(darkGeos, new THREE.CylinderGeometry(0.36, 0.34, 0.14, 18), vx, vy - 0.01, vz, slopePitch, 0, slopeRoll);
        // Concentric inner metallic cooling louver ring & crossbar
        pushGeo(trimGeos, new THREE.TorusGeometry(0.21, 0.028, 6, 16), vx, vy + 0.03, vz, Math.PI / 2 + slopePitch, 0, slopeRoll);
        pushGeo(trimGeos, new THREE.BoxGeometry(0.68, 0.035, 0.05), vx, vy + 0.035, vz, slopePitch, rad, slopeRoll);
    });

    // Subtle dorsal rear radiator deck conduits between the turret & the 6 vents
    for (let k = -2; k <= 2; k++) {
        pushGeo(trimGeos, new THREE.BoxGeometry(0.08, 0.07, 1.35), k * 0.44, 0.65, 1.48, 0.16, k * 0.12, 0);
    }

    // 9. Wide Glowing Pale-Cyan/White Rear Sublight Engine Strip (+Z arc) + Dark Armored Louver Shroud
    const engStart = -Math.PI * 0.34;
    const engSpan = Math.PI * 0.68;
    // Glowing curved engine core strip
    pushGeo(engineGeos, new THREE.CylinderGeometry(4.53, 4.53, 0.34, 32, 1, true, engStart, engSpan), 0, 0.02, 0);
    // Upper & lower dark armored overhang shrouds framing the glowing engine strip
    pushGeo(darkGeos, new THREE.CylinderGeometry(4.60, 4.62, 0.11, 32, 1, true, engStart - 0.03, engSpan + 0.06), 0, 0.22, 0);
    pushGeo(darkGeos, new THREE.CylinderGeometry(4.62, 4.60, 0.11, 32, 1, true, engStart - 0.03, engSpan + 0.06), 0, -0.18, 0);
    // 9 Vertical dark exhaust diffuser louvers across the glowing rear sublight arc
    for (let i = 0; i <= 8; i++) {
        const a = engStart + (i / 8) * engSpan;
        pushGeo(darkGeos, new THREE.BoxGeometry(0.08, 0.40, 0.24), Math.sin(a) * 4.55, 0.02, Math.cos(a) * 4.55, 0, a, 0);
    }

    _falconAssets = {
        hullGeo: mergeStaticGeos(hullGeos),
        trimGeo: mergeStaticGeos(trimGeos),
        darkGeo: mergeStaticGeos(darkGeos),
        redGeo: mergeStaticGeos(redGeos),
        glassGeo: mergeStaticGeos(glassGeos),
        engineGeo: mergeStaticGeos(engineGeos),
        hullMat: new THREE.MeshStandardMaterial({
            map: createFalconHullTexture(),
            color: 0xffffff,
            metalness: 0.22,
            roughness: 0.68
        }),
        trimMat: new THREE.MeshStandardMaterial({
            color: 0xc9c6bc,
            metalness: 0.32,
            roughness: 0.58
        }),
        darkMat: new THREE.MeshStandardMaterial({
            color: 0x2c3138,
            metalness: 0.56,
            roughness: 0.46
        }),
        redMat: new THREE.MeshStandardMaterial({
            color: 0x8e493b,
            metalness: 0.18,
            roughness: 0.72
        }),
        glassMat: new THREE.MeshStandardMaterial({
            color: 0x0d1724,
            metalness: 0.85,
            roughness: 0.14,
            emissive: 0x0a1c2e,
            emissiveIntensity: 0.6
        }),
        engineMat: new THREE.MeshBasicMaterial({
            color: 0xc4f4ff,
            side: THREE.DoubleSide
        }),
        engineGlowMat: new THREE.SpriteMaterial({
            map: fireGlowTex,
            color: 0x7ce6ff,
            transparent: true,
            opacity: 0.72,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        })
    };
    return _falconAssets;
}

// --- Build a Photorealistic 3D Millennium Falcon Model (YT-1300 Corellian Freighter, Summoned via TAB) ---
function createMillenniumFalconModel() {
    const assets = getFalconAssets();
    const falcon = new THREE.Group();

    // Only 6 merged mesh draw calls + 3 lightweight additive rear thruster halo sprites!
    falcon.add(new THREE.Mesh(assets.hullGeo, assets.hullMat));
    falcon.add(new THREE.Mesh(assets.trimGeo, assets.trimMat));
    falcon.add(new THREE.Mesh(assets.darkGeo, assets.darkMat));
    falcon.add(new THREE.Mesh(assets.redGeo, assets.redMat));
    falcon.add(new THREE.Mesh(assets.glassGeo, assets.glassMat));
    falcon.add(new THREE.Mesh(assets.engineGeo, assets.engineMat));

    // Additive cyan-white rear sublight thruster bloom sprites wrapping the rear arc (+Z)
    [
        { x: -2.15, z: 4.18, sx: 4.4, sy: 1.55 },
        { x:  0.00, z: 4.68, sx: 5.2, sy: 1.75 },
        { x:  2.15, z: 4.18, sx: 4.4, sy: 1.55 }
    ].forEach(g => {
        const sp = new THREE.Sprite(assets.engineGlowMat);
        sp.position.set(g.x, 0.02, g.z);
        sp.scale.set(g.sx, g.sy, 1);
        falcon.add(sp);
    });

    return falcon;
}
window.createMillenniumFalconModel = createMillenniumFalconModel;

// --- Summon the Millennium Falcon (TAB Key - 1 Use Only, Destroys All Enemies on Screen with Blue Laser!) ---
function summonMillenniumFalcon() {
    if (!state.running || state.explodingDeathStar) return;

    if (state.falconLeft <= 0 || state.falconEvent) {
        r2Message.textContent = '🤖 R2-D2: המילניום פלקון כבר סייע לנו בקרב הזה (0/1)!';
        return;
    }

    // Guarantee enemies on screen so the 1-time Falcon strike is always dramatic and effective!
    if (enemies.length === 0) {
        spawnEnemy();
        spawnEnemy();
    }

    state.falconLeft = 0;
    if (falconCountVal) {
        falconCountVal.textContent = '🛸 0';
    }

    audio.playFalconFlyby();
    triggerPilotHandAction('TAB');

    const falconMesh = createMillenniumFalconModel();
    // Start swooping in from above and behind Luke's X-Wing
    falconMesh.position.set(7.5, 6.5, 16);
    scene.add(falconMesh);

    state.falconEvent = {
        mesh: falconMesh,
        timer: 0,
        firedBarrage: false
    };

    r2Message.textContent = '🛸 האן סולו במילניום פלקון: "יה-הו! השטח נקי ילד, פוצץ את הדבר הזה ובוא הביתה!"';
}

// --- Activate 3-Second Laser Evasion Maneuver (SHIFT Key — Limited to 2 Uses Per Game) ---
function activateEvasiveManeuver() {
    if (!state.running || state.explodingDeathStar) return;

    // Don't consume a second charge while already evading
    if (state.evadeTimer > 0) return;

    if (state.evadesLeft <= 0) {
        audio.playErrorBeep();
        r2Message.textContent = '⚠️ R2-D2: ניצלת כבר את 2 תמרוני ההתחמקות (SHIFT) במשחק זה!';
        return;
    }

    state.evadesLeft -= 1;
    state.evadeTimer = 3.0; // Full 3 seconds of dodging every enemy shot!
    audio.playEvadeWhoosh();
    triggerPilotHandAction('SHIFT');

    if (shipGroup.userData.auraMesh) {
        shipGroup.userData.auraMesh.visible = true;
    }
    if (shiftBadge) {
        shiftBadge.classList.add('active');
    }
    if (evadeStatusVal) {
        evadeStatusVal.textContent = `⚡ חומק! (3.0ש' | נותרו ${state.evadesLeft})`;
    }
    r2Message.textContent = `⚡ R2-D2: תמרון התחמקות הופעל ל-3 שניות! (נותרו לך עוד ${state.evadesLeft} שימושים ב-SHIFT)`;
}

// --- Build & Spawn 3D Death Star Trench Turbolaser Cannons (תותחי לייזר — Each Hit Deals 5% Shield Damage!) ---
function spawnTurret() {
    // Don't spawn turrets right on top of the Thermal Exhaust Port at the end
    if (state.distanceToPort < 450) return;

    const mountTypes = ['FLOOR', 'LEFT_WALL', 'RIGHT_WALL'];
    const mount = mountTypes[Math.floor(Math.random() * mountTypes.length)];

    const turretGroup = new THREE.Group();
    const armorMat = new THREE.MeshStandardMaterial({
        map: deathStarGreebleTex,
        color: 0x8d97a4,
        metalness: 0.55,
        roughness: 0.52
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
        color: 0x2f3742,
        metalness: 0.72,
        roughness: 0.38
    });
    const tipGlowMat = new THREE.MeshBasicMaterial({ color: 0xff3d00 });

    // 1. Armored Octagonal Turret Tower Base
    const baseMesh = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.7, 3.6, 8), armorMat);
    turretGroup.add(baseMesh);

    // 2. Rotating Turret Head & Twin Turbolaser Barrels (aims toward Luke's X-Wing!)
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 2.1, 0);

    const headBox = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.7, 2.6), armorMat);
    headPivot.add(headBox);

    [-0.58, 0.58].forEach(bx => {
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 4.4, 8).rotateX(Math.PI / 2), darkMetalMat);
        barrel.position.set(bx, 0.15, 2.4);
        headPivot.add(barrel);

        const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), tipGlowMat);
        muzzle.position.set(bx, 0.15, 4.65);
        headPivot.add(muzzle);
    });
    turretGroup.add(headPivot);

    // Subtle target ring around the turret
    const ringGeo = new THREE.RingGeometry(2.85, 3.02, 16);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xff5722, side: THREE.DoubleSide, transparent: true, opacity: 0.24 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(0, 2.1, 0);
    turretGroup.add(ring);

    // Mount on floor or left/right trench wall
    let tx = 0;
    let ty = TRENCH_FLOOR_Y + 2.4;
    if (mount === 'FLOOR') {
        tx = (Math.random() - 0.5) * (TRENCH_WIDTH - 10);
        ty = TRENCH_FLOOR_Y + 2.3;
    } else if (mount === 'LEFT_WALL') {
        tx = -(TRENCH_WIDTH / 2 - 2.4);
        ty = -2 + Math.random() * 14;
        turretGroup.rotation.z = -Math.PI / 2;
    } else {
        tx = TRENCH_WIDTH / 2 - 2.4;
        ty = -2 + Math.random() * 14;
        turretGroup.rotation.z = Math.PI / 2;
    }

    const spawnCurve = getTrenchCurveOffset(-290);
    turretGroup.position.set(tx, ty + spawnCurve.y, -290);
    turretGroup.rotation.x = spawnCurve.pitch;
    turretGroup.userData = {
        mount,
        baseY: ty,
        headPivot,
        hp: 3,
        fireTimer: 0.55 + Math.random() * 0.5
    };

    scene.add(turretGroup);
    turrets.push(turretGroup);
}

// --- Create Photorealistic Volumetric Fire, Smoke & Spark Explosions (Capped & Disposed Cleanly for 60fps!) ---
function createExplosion(pos, color = 0xff9100, count = 28, scale = 1) {
    const maxBudget = Math.max(0, 72 - particles.length);
    const spriteCount = Math.min(count, 12, maxBudget);
    if (spriteCount <= 0) return;

    // 1. Expanding fiery plasma clouds (AdditiveBlending glowing sprites)
    for (let i = 0; i < spriteCount; i++) {
        const isSmoke = i % 4 === 0 && count > 8;
        const mat = new THREE.SpriteMaterial({
            map: isSmoke ? smokePuffTex : fireGlowTex,
            color: isSmoke ? 0x6b7280 : (i % 3 === 0 ? 0xfff3cc : color),
            transparent: true,
            opacity: isSmoke ? 0.55 : 0.95,
            blending: isSmoke ? THREE.NormalBlending : THREE.AdditiveBlending,
            depthWrite: false
        });
        const sprite = new THREE.Sprite(mat);
        sprite.position.copy(pos);
        const baseScale = (isSmoke ? 2.6 : 1.9) * scale * (0.65 + Math.random() * 0.75);
        sprite.scale.set(baseScale, baseScale, 1);

        const speed = (isSmoke ? 16 : 34) * scale;
        sprite.userData = {
            vel: new THREE.Vector3(
                (Math.random() - 0.5) * speed,
                (Math.random() - 0.5) * speed,
                (Math.random() - 0.5) * speed
            ),
            life: 0.68 + Math.random() * 0.38,
            maxLife: 1.0,
            growRate: (isSmoke ? 3.8 : 2.2) * scale,
            drag: isSmoke ? 0.94 : 0.97
        };
        scene.add(sprite);
        particles.push(sprite);
    }
}

// --- Flash Screen Feedback ---
function triggerFlash(color, alpha = 0.35) {
    flashOverlay.style.backgroundColor = color;
    flashOverlay.style.opacity = alpha;
    setTimeout(() => {
        flashOverlay.style.opacity = 0;
    }, 120);
}

// --- Show Victory End Screen (Called ONLY after VictoryOutro finishes or is skipped!) ---
let _victoryScreenShown = false;
function showVictoryEndScreen() {
    if (_victoryScreenShown) return;
    _victoryScreenShown = true;
    state.running = false;
    setSkipIntroVisible(false);
    audio.stopEngine();
    if (window.AmbientBattle) {
        window.AmbientBattle.stop();
    }
    if (introCaption) {
        introCaption.classList.add('hidden');
    }
    forceBanner.classList.add('hidden');
    if (cockpitOverlay) {
        cockpitOverlay.classList.remove('intro-hidden');
    }
    trenchSegments.forEach(seg => {
        seg.visible = true;
        applyTrenchSegmentCurve(seg);
    });
    endTitle.textContent = '🏆 ניצחון בגלקסיה! 🏆';
    endSubtitle.textContent = 'כמו בסרט האמיתי! קלעת את הפצצה ישירות לתוך פתח הפליטה התרמי והשמדת את כוכב המוות!';
    endStats.innerHTML = `
        <div>ניקוד סופי: <strong>${state.score + 2000}</strong></div>
        <div>מגיני חללית שנותרו: <strong>${Math.ceil(state.shields)}%</strong></div>
        <div>סטטוס משימה: <strong>פצצת הפרוטון חדרה לפתח והשמידה את כוכב המוות 💥</strong></div>
    `;
    endScreen.classList.remove('hidden');
}

// --- Epic Death Star Destruction Sequence (VICTORY ONLY — After Bomb Enters the Port!) ---
function triggerDeathStarDestruction() {
    if (state.explodingDeathStar) return;
    state.explodingDeathStar = true;
    state.running = false;
    _victoryScreenShown = false;

    audio.init();
    audio.stopEngine();
    audio.playExplosion(true);
    audio.playR2Beep();
    triggerFlash('#00e5ff', 0.65);

    if (window.AmbientBattle) {
        window.AmbientBattle.stop();
    }

    // Clear all active gameplay combat entities cleanly before launching the cinematic Victory Escape Outro
    enemies.forEach(e => scene.remove(e));
    enemies.length = 0;
    playerLasers.forEach(l => scene.remove(l));
    playerLasers.length = 0;
    enemyLasers.forEach(l => scene.remove(l));
    enemyLasers.length = 0;
    bombs.forEach(b => scene.remove(b));
    bombs.length = 0;
    homingMissiles.forEach(m => scene.remove(m));
    homingMissiles.length = 0;
    falconBeams.forEach(fb => scene.remove(fb.mesh));
    falconBeams.length = 0;
    turrets.forEach(t => scene.remove(t));
    turrets.length = 0;
    particles.forEach(p => {
        scene.remove(p);
        if (p.material) p.material.dispose();
    });
    particles.length = 0;
    if (wingmanLeftGroup) wingmanLeftGroup.visible = false;
    if (wingmanRightGroup) wingmanRightGroup.visible = false;
    if (state.falconEvent && state.falconEvent.mesh) {
        scene.remove(state.falconEvent.mesh);
    }
    state.falconEvent = null;
    exhaustPortGroup.visible = false;
    forceBanner.classList.add('hidden');
    startScreen.classList.add('hidden');
    endScreen.classList.add('hidden');

    if (window.VictoryOutro) {
        shipGroup.visible = false;
        if (cockpitOverlay) {
            cockpitOverlay.classList.add('intro-hidden');
        }
        setSkipIntroVisible(true);
        window.VictoryOutro.start({
            scene,
            camera,
            deathStarGreebleTex,
            fireGlowTex,
            buildXWing: () => buildSingleXWingMesh(0xa82824, false, false),
            buildFalcon: createMillenniumFalconModel,
            setTrenchVisible: (vis) => {
                trenchSegments.forEach(seg => {
                    seg.visible = !!vis;
                    if (vis) applyTrenchSegmentCurve(seg);
                });
            },
            setCockpitVisible: (vis) => {
                shipGroup.visible = !!vis;
                if (cockpitOverlay) {
                    cockpitOverlay.classList.toggle('intro-hidden', !vis);
                }
            },
            setAmbientVisible: (vis) => {
                if (!vis && window.AmbientBattle) {
                    window.AmbientBattle.stop();
                }
            },
            onCaption: (text, visible) => {
                if (!introCaption) return;
                if (visible && text) {
                    introCaption.textContent = text;
                    introCaption.classList.remove('hidden');
                } else {
                    introCaption.classList.add('hidden');
                }
            },
            onExplosionBoom: () => {
                audio.init();
                audio.playDeathStarExplosion();
                triggerFlash('#fff6d6', 0.85);
            },
            onComplete: () => {
                showVictoryEndScreen();
            }
        });
    } else {
        showVictoryEndScreen();
    }
}

window._triggerVictoryForTest = () => {
    state.explodingDeathStar = false;
    triggerDeathStarDestruction();
};
window._triggerDefeatForTest = () => {
    triggerGameOver();
};

// --- Game Over (DEFEAT ONLY — Goes straight to #end-screen, NEVER plays VictoryOutro!) ---
function triggerGameOver(
    customTitle = '💥 החללית נפגעה! 💥',
    customSubtitle = 'חלליות ה-TIE הרודפות פגעו ב-X-Wing שלך בתעלת כוכב המוות. נסה שוב!'
) {
    state.running = false;
    setSkipIntroVisible(false);
    audio.stopEngine();
    if (window.AmbientBattle) {
        window.AmbientBattle.stop();
    }
    audio.playExplosion(true);
    endTitle.textContent = customTitle;
    endSubtitle.textContent = customSubtitle;
    endStats.innerHTML = `
        <div>ניקוד שהושג: <strong>${state.score}</strong></div>
        <div>מרחק שנותר לפתח הפליטה: <strong>${Math.max(0, Math.round(state.distanceToPort))} מ'</strong></div>
    `;
    endScreen.classList.remove('hidden');
}

// --- Launch Full Opening Space-Battle Intro on START & RESTART, Then Seamless Handoff to 1st-Person Cockpit Gameplay! ---
function startGameWithIntro() {
    audio.init();
    audio.playR2Beep();
    if (state.isMobileMode) {
        requestMobileLandscapeFullscreen();
    }

    startScreen.classList.add('hidden');
    endScreen.classList.add('hidden');
    forceBanner.classList.add('hidden');

    if (window.VictoryOutro) {
        window.VictoryOutro.stopAndHide();
    }
    if (window.AmbientBattle) {
        window.AmbientBattle.stop();
    }

    // Clear any leftover entities from a previous run so Play Again starts with a pristine Yavin 4 scene!
    enemies.forEach(e => scene.remove(e));
    enemies.length = 0;
    playerLasers.forEach(l => scene.remove(l));
    playerLasers.length = 0;
    enemyLasers.forEach(l => scene.remove(l));
    enemyLasers.length = 0;
    bombs.forEach(b => scene.remove(b));
    bombs.length = 0;
    homingMissiles.forEach(m => scene.remove(m));
    homingMissiles.length = 0;
    falconBeams.forEach(fb => scene.remove(fb.mesh));
    falconBeams.length = 0;
    turrets.forEach(t => scene.remove(t));
    turrets.length = 0;
    particles.forEach(p => {
        scene.remove(p);
        if (p.material) p.material.dispose();
    });
    particles.length = 0;
    if (wingmanLeftGroup) wingmanLeftGroup.visible = false;
    if (wingmanRightGroup) wingmanRightGroup.visible = false;
    if (state.falconEvent && state.falconEvent.mesh) {
        scene.remove(state.falconEvent.mesh);
    }
    state.falconEvent = null;
    exhaustPortGroup.visible = false;

    if (window.IntroBattle) {
        state.running = false;
        state.explodingDeathStar = false;
        shipGroup.visible = false;
        if (cockpitOverlay) {
            cockpitOverlay.classList.add('intro-hidden');
        }
        const introDur = window.IntroBattle.DURATION || 14.0;
        setSkipIntroVisible(true);
        window.IntroBattle.start(() => {
            setSkipIntroVisible(false);
            startGame();
        });
        if (window.IntroMusic && audio.ctx) {
            const launchMusic = () => {
                if (window.IntroBattle && window.IntroBattle.isActive()) {
                    window.IntroMusic.play(audio.ctx, introDur);
                }
            };
            if (audio.ctx.state === 'suspended' && typeof audio.ctx.resume === 'function') {
                audio.ctx.resume().then(launchMusic).catch(launchMusic);
            } else {
                launchMusic();
            }
        }
    } else {
        startGame();
    }
}

// --- Skip Opening Intro OR Victory Outro Immediately ---
function skipIntroAnimation() {
    if (state.running) return;
    if (window.VictoryOutro && window.VictoryOutro.isPlaying()) {
        setSkipIntroVisible(false);
        window.VictoryOutro.stopAndHide();
        showVictoryEndScreen();
        return;
    }
    if (!window.IntroBattle || !window.IntroBattle.isActive()) {
        setSkipIntroVisible(false);
        return;
    }
    setSkipIntroVisible(false);
    if (window.IntroMusic) {
        window.IntroMusic.stop();
    }
    window.IntroBattle.stopAndHide();
    startGame();
}

// --- Reset & Start Live First-Person Trench Gameplay ---
function startGame() {
    setSkipIntroVisible(false);
    audio.init();
    audio.playR2Beep();

    // Transition cleanly from 3-act Space-Battle Intro into 1st-person cockpit view!
    if (window.IntroBattle) {
        window.IntroBattle.stopAndHide();
    }
    if (window.IntroMusic) {
        window.IntroMusic.stop();
    }
    if (window.AmbientBattle) {
        window.AmbientBattle.stop();
        window.AmbientBattle.start(audio.ctx);
    }
    trenchSegments.forEach(applyTrenchSegmentCurve);
    shipGroup.visible = true;
    if (cockpitOverlay) {
        cockpitOverlay.classList.remove('intro-hidden');
    }
    if (introCaption) {
        introCaption.classList.add('hidden');
    }
    camera.position.set(0, 0, 10);
    camera.rotation.set(0, 0, 0);
    shipGroup.position.set(0, 0, 0);
    shipGroup.rotation.set(0, 0, 0);

    state.running = true;
    state.explodingDeathStar = false;
    state.bombInFlight = false;
    state.bombsLeft = 1;
    state.missilesLeft = 3;
    state.falconLeft = 1;
    state.evadesLeft = 2;
    state.evadeTimer = 0;
    state.wingmenLeft = 2;
    state.wingmenTimer = 0;
    state.wingmenFireTimer = 0;
    state.wavesTriggered = 0;
    if (shipGroup.userData && shipGroup.userData.auraMesh) {
        shipGroup.userData.auraMesh.visible = false;
    }
    if (shipGroup.userData && shipGroup.userData.xwing) {
        shipGroup.userData.xwing.rotation.z = 0;
    }
    if (wingmanLeftGroup && wingmanRightGroup) {
        wingmanLeftGroup.visible = false;
        wingmanRightGroup.visible = false;
    }
    if (state.falconEvent && state.falconEvent.mesh) {
        scene.remove(state.falconEvent.mesh);
    }
    state.falconEvent = null;
    state.vaderSpawned = false;
    state.score = 0;
    state.shields = 100;
    state.distanceToPort = INITIAL_DISTANCE;
    state.portInRange = false;
    state.speed = 550;
    state.shipX = 0;
    state.shipY = 0;
    state.joystick.active = false;
    state.joystick.x = 0;
    state.joystick.y = 0;
    const knobEl = document.getElementById('joystick-knob');
    if (knobEl) knobEl.style.transform = 'translate3d(0px, 0px, 0)';
    const joystickEl = document.getElementById('mobile-joystick');
    if (joystickEl) joystickEl.classList.remove('dragging');
    state.lastFireTime = 0;
    setFiringDirection('UP');

    enemies.forEach(e => scene.remove(e));
    enemies.length = 0;
    playerLasers.forEach(l => scene.remove(l));
    playerLasers.length = 0;
    enemyLasers.forEach(l => scene.remove(l));
    enemyLasers.length = 0;
    bombs.forEach(b => scene.remove(b));
    bombs.length = 0;
    homingMissiles.forEach(m => scene.remove(m));
    homingMissiles.length = 0;
    falconBeams.forEach(fb => scene.remove(fb.mesh));
    falconBeams.length = 0;
    turrets.forEach(t => scene.remove(t));
    turrets.length = 0;
    particles.forEach(p => scene.remove(p));
    particles.length = 0;
    cockpitAnim.leftAction = null;
    cockpitAnim.leftActionTimer = 0;
    cockpitAnim.fireRecoil = 0;

    exhaustPortGroup.visible = true;
    const resetPortCurve = getTrenchCurveOffset(-500);
    exhaustPortGroup.position.set(0, resetPortCurve.y, -500);
    exhaustPortGroup.rotation.x = resetPortCurve.pitch;

    shieldBar.style.width = '100%';
    shieldText.textContent = '100%';
    if (evadeStatusVal) {
        evadeStatusVal.textContent = '⚡ 2';
    }
    if (shiftBadge) {
        shiftBadge.classList.remove('active');
    }
    if (altBadge) {
        altBadge.classList.remove('active');
    }
    portProgressBar.style.width = '0%';
    distanceVal.textContent = `${INITIAL_DISTANCE.toLocaleString()} מ'`;
    if (missileCountVal) {
        missileCountVal.textContent = '🚀 3';
    }
    if (wingmenCountVal) {
        wingmenCountVal.textContent = '✈️ 2';
    }
    if (falconCountVal) {
        falconCountVal.textContent = '🛸 1';
    }
    if (bombCountVal) {
        bombCountVal.textContent = '💣 1';
    }
    portLockVal.textContent = 'בגישה לתעלה...';
    scoreDisplay.textContent = '0000';
    r2Message.textContent = '🤖 R2-D2: שים לב! חלליות TIE רודפות אחרינו!';
    forceBanner.classList.add('hidden');
    enterBadge.classList.remove('locked');
    computerScreen.classList.remove('locked');
    const wheelBombSlice = document.getElementById('wheel-bomb-slice');
    if (wheelBombSlice) {
        wheelBombSlice.classList.remove('port-locked');
    }
    selectWheelAction('MISSILE');
    updateMobileWheelCounts();
    startScreen.classList.add('hidden');
    endScreen.classList.add('hidden');
}

// --- Mobile Action Wheel & Automatic Device Detection ---
const WHEEL_ACTIONS = {
    MISSILE: { icon: '☢️', label: 'טיל אטום', getCount: () => state.missilesLeft, exec: () => fireHomingMissile() },
    EVADE:   { icon: '⚡', label: 'סילון 3ש\'', getCount: () => state.evadesLeft,   exec: () => activateEvasiveManeuver() },
    WINGMEN: { icon: '✈️', label: '2X-Wing',  getCount: () => state.wingmenLeft,  exec: () => summonWingmenXWings() },
    FALCON:  { icon: '🛸', label: 'פלקון',    getCount: () => state.falconLeft,   exec: () => summonMillenniumFalcon() },
    BOMB:    { icon: '💣', label: 'הטלת פצצה', getCount: () => state.bombsLeft,    exec: () => dropProtonBomb() }
};
state.selectedWheelAction = 'MISSILE';
state.isMobileMode = false;

function updateMobileWheelCounts() {
    Object.keys(WHEEL_ACTIONS).forEach(actionKey => {
        const countEl = document.getElementById(`w-count-${actionKey}`);
        if (countEl) {
            countEl.textContent = String(WHEEL_ACTIONS[actionKey].getCount());
        }
    });
    const currentCfg = WHEEL_ACTIONS[state.selectedWheelAction];
    const execSub = document.getElementById('mob-exec-sub');
    if (currentCfg && execSub) {
        execSub.textContent = `${currentCfg.icon} ${currentCfg.label} (${currentCfg.getCount()})`;
    }
}

function selectWheelAction(actionKey) {
    if (!WHEEL_ACTIONS[actionKey]) return;
    state.selectedWheelAction = actionKey;
    const cfg = WHEEL_ACTIONS[actionKey];

    document.querySelectorAll('.wheel-slice').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-action') === actionKey);
    });
    const hubIcon = document.getElementById('wheel-selected-icon');
    const hubLabel = document.getElementById('wheel-selected-label');
    if (hubIcon) hubIcon.textContent = cfg.icon;
    if (hubLabel) hubLabel.textContent = cfg.label;
    updateMobileWheelCounts();
}

function executeSelectedWheelAction() {
    if (!state.running || state.explodingDeathStar) return;
    const cfg = WHEEL_ACTIONS[state.selectedWheelAction];
    if (cfg) {
        cfg.exec();
        updateMobileWheelCounts();
    }
}

let userDismissedPortrait = false;

function requestMobileLandscapeFullscreen() {
    try {
        const el = document.documentElement;
        if (!document.fullscreenElement && !document.webkitFullscreenElement) {
            if (el.requestFullscreen) {
                const p = el.requestFullscreen();
                if (p && typeof p.catch === 'function') p.catch(() => {});
            } else if (el.webkitRequestFullscreen) {
                el.webkitRequestFullscreen();
            }
        }
    } catch (_) {}
    try {
        if (screen.orientation && typeof screen.orientation.lock === 'function') {
            const lp = screen.orientation.lock('landscape');
            if (lp && typeof lp.catch === 'function') lp.catch(() => {});
        }
    } catch (_) {}
}

function updateMobileOrientationOverlay() {
    const overlay = document.getElementById('rotate-landscape-overlay');
    if (!overlay) return;
    const isPortrait = window.innerHeight > window.innerWidth;
    if (!isPortrait) {
        userDismissedPortrait = false;
    }
    const shouldShow = state.isMobileMode && isPortrait && !userDismissedPortrait;
    overlay.classList.toggle('hidden', !shouldShow);
}

function applyMobileMode(enableMobile) {
    state.isMobileMode = Boolean(enableMobile);
    document.body.classList.toggle('mobile-mode', state.isMobileMode);

    const statusEl = document.getElementById('device-mode-status');
    const toggleBtn = document.getElementById('toggle-device-mode-btn');
    if (statusEl) {
        statusEl.textContent = state.isMobileMode
            ? '📱 מצב טלפון (מגע + גלגל פעולות)'
            : '💻 מצב מחשב (מקלדת)';
    }
    if (toggleBtn) {
        toggleBtn.textContent = state.isMobileMode
            ? 'החלף למצב מחשב 💻'
            : 'החלף למצב טלפון 📱';
    }
    updateMobileOrientationOverlay();
}

function detectAndApplyDeviceMode() {
    const isTouchOrPhone =
        /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') ||
        (navigator.maxTouchPoints && navigator.maxTouchPoints > 1) ||
        window.matchMedia('(pointer: coarse)').matches ||
        window.innerWidth <= 920;
    applyMobileMode(isTouchOrPhone);
}
detectAndApplyDeviceMode();

const enterLandscapeBtn = document.getElementById('enter-landscape-btn');
if (enterLandscapeBtn) {
    enterLandscapeBtn.addEventListener('click', () => {
        requestMobileLandscapeFullscreen();
        // If orientation lock is unsupported (e.g., iOS Safari), let user see game or rotate cleanly
        setTimeout(() => {
            if (window.innerWidth >= window.innerHeight) {
                updateMobileOrientationOverlay();
            }
        }, 250);
    });
}
const dismissRotateBtn = document.getElementById('dismiss-rotate-btn');
if (dismissRotateBtn) {
    dismissRotateBtn.addEventListener('click', () => {
        userDismissedPortrait = true;
        updateMobileOrientationOverlay();
    });
}
if (startScreen) {
    startScreen.addEventListener('pointerdown', () => {
        if (state.isMobileMode) {
            requestMobileLandscapeFullscreen();
        }
    }, { passive: true });
}

const toggleDeviceModeBtn = document.getElementById('toggle-device-mode-btn');
if (toggleDeviceModeBtn) {
    toggleDeviceModeBtn.addEventListener('click', () => {
        applyMobileMode(!state.isMobileMode);
    });
}

// --- Mobile Touch Listeners (Draggable Joystick, Action Wheel, Execute Button, Fire Button, Speed) ---
function setupMobileTouchControls() {
    const joystickEl = document.getElementById('mobile-joystick');
    const knobEl = document.getElementById('joystick-knob');

    if (joystickEl && knobEl) {
        let activeTouchId = null;
        let mouseDragging = false;

        const highlightJoyDir = (dir) => {
            joystickEl.querySelectorAll('.joy-dir').forEach(el => {
                el.classList.toggle('active', el.getAttribute('data-dir') === dir);
            });
        };

        const resetJoystick = () => {
            activeTouchId = null;
            mouseDragging = false;
            state.joystick.active = false;
            state.joystick.x = 0;
            state.joystick.y = 0;
            joystickEl.classList.remove('dragging');
            knobEl.style.transform = 'translate3d(0px, 0px, 0)';
            highlightJoyDir(null);
        };

        const updateJoystickFromPoint = (clientX, clientY) => {
            const rect = joystickEl.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const maxRadius = rect.width * 0.34;

            let dx = clientX - cx;
            let dy = clientY - cy;
            const dist = Math.hypot(dx, dy);

            if (dist > maxRadius && dist > 0) {
                dx = (dx / dist) * maxRadius;
                dy = (dy / dist) * maxRadius;
            }

            knobEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;

            const normX = maxRadius > 0 ? dx / maxRadius : 0;
            const normY = maxRadius > 0 ? -dy / maxRadius : 0; // Up on screen = +Y in 3D

            // Small deadzone to avoid unintended drift
            const deadzone = 0.12;
            const mag = Math.hypot(normX, normY);
            if (mag < deadzone) {
                state.joystick.x = 0;
                state.joystick.y = 0;
                highlightJoyDir(null);
            } else {
                state.joystick.x = normX;
                state.joystick.y = normY;
                const dir = Math.abs(normX) > Math.abs(normY)
                    ? (normX > 0 ? 'RIGHT' : 'LEFT')
                    : (normY > 0 ? 'UP' : 'DOWN');
                setFiringDirection(dir);
                highlightJoyDir(dir);
            }
        };

        joystickEl.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (activeTouchId !== null) return;
            const t = e.changedTouches[0];
            if (!t) return;
            activeTouchId = t.identifier;
            state.joystick.active = true;
            joystickEl.classList.add('dragging');
            updateJoystickFromPoint(t.clientX, t.clientY);
        }, { passive: false });

        window.addEventListener('touchmove', (e) => {
            if (activeTouchId === null) return;
            for (let i = 0; i < e.changedTouches.length; i++) {
                const t = e.changedTouches[i];
                if (t.identifier === activeTouchId) {
                    e.preventDefault();
                    updateJoystickFromPoint(t.clientX, t.clientY);
                    break;
                }
            }
        }, { passive: false });

        const handleTouchRelease = (e) => {
            if (activeTouchId === null) return;
            for (let i = 0; i < e.changedTouches.length; i++) {
                if (e.changedTouches[i].identifier === activeTouchId) {
                    resetJoystick();
                    break;
                }
            }
        };
        window.addEventListener('touchend', handleTouchRelease);
        window.addEventListener('touchcancel', handleTouchRelease);

        joystickEl.addEventListener('mousedown', (e) => {
            e.preventDefault();
            mouseDragging = true;
            state.joystick.active = true;
            joystickEl.classList.add('dragging');
            updateJoystickFromPoint(e.clientX, e.clientY);
        });
        window.addEventListener('mousemove', (e) => {
            if (mouseDragging) updateJoystickFromPoint(e.clientX, e.clientY);
        });
        window.addEventListener('mouseup', () => {
            if (mouseDragging) resetJoystick();
        });
    }

    // Action Wheel Slice Selection (Tap or Drag around the wheel)
    document.querySelectorAll('.wheel-slice').forEach(sliceBtn => {
        const chooseSlice = (e) => {
            e.preventDefault();
            const act = sliceBtn.getAttribute('data-action');
            selectWheelAction(act);
        };
        sliceBtn.addEventListener('touchstart', chooseSlice, { passive: false });
        sliceBtn.addEventListener('click', chooseSlice);
    });

    const actionWheelEl = document.getElementById('mobile-action-wheel');
    if (actionWheelEl) {
        const wheelOrder = ['MISSILE', 'EVADE', 'WINGMEN', 'FALCON', 'BOMB'];
        actionWheelEl.addEventListener('touchmove', (e) => {
            const t = e.targetTouches[0];
            if (!t) return;
            e.preventDefault();
            const rect = actionWheelEl.getBoundingClientRect();
            const dx = t.clientX - (rect.left + rect.width / 2);
            const dy = t.clientY - (rect.top + rect.height / 2);
            if (Math.hypot(dx, dy) < 16) return;
            // Angle from top (0 deg clockwise, 5 slices every 72 deg)
            let deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
            if (deg < 0) deg += 360;
            const idx = Math.floor(((deg + 36) % 360) / 72);
            selectWheelAction(wheelOrder[idx]);
        }, { passive: false });
    }

    // Execute Selected Action Button
    const execBtn = document.getElementById('mobile-exec-btn');
    if (execBtn) {
        const runExec = (e) => {
            e.preventDefault();
            executeSelectedWheelAction();
        };
        execBtn.addEventListener('touchstart', runExec, { passive: false });
        execBtn.addEventListener('click', runExec);
    }

    // Primary Laser Fire Button (Tap or Hold for continuous rapid fire!)
    const fireBtn = document.getElementById('mobile-fire-btn');
    if (fireBtn) {
        const startFire = (e) => {
            e.preventDefault();
            if (!state.running || state.explodingDeathStar) return;
            state.keys.Space = true;
            fireBtn.classList.add('charging');
            firePlayerWeapon();
        };
        const endFire = (e) => {
            if (e) e.preventDefault();
            state.keys.Space = false;
            fireBtn.classList.remove('charging');
        };
        fireBtn.addEventListener('touchstart', startFire, { passive: false });
        fireBtn.addEventListener('touchend', endFire, { passive: false });
        fireBtn.addEventListener('touchcancel', endFire);
        fireBtn.addEventListener('mousedown', startFire);
        fireBtn.addEventListener('mouseup', endFire);
        fireBtn.addEventListener('mouseleave', endFire);
    }

    // Speed Throttle Buttons (🚀 האץ / 🛑 האט)
    const speedUpBtn = document.getElementById('mob-speed-up');
    const speedDownBtn = document.getElementById('mob-speed-down');
    const bindHoldKey = (btn, keyCode) => {
        if (!btn) return;
        const press = (e) => {
            e.preventDefault();
            state.keys[keyCode] = true;
            btn.classList.add('pressed');
        };
        const release = (e) => {
            if (e) e.preventDefault();
            state.keys[keyCode] = false;
            btn.classList.remove('pressed');
        };
        btn.addEventListener('touchstart', press, { passive: false });
        btn.addEventListener('touchend', release, { passive: false });
        btn.addEventListener('touchcancel', release);
        btn.addEventListener('mousedown', press);
        btn.addEventListener('mouseup', release);
        btn.addEventListener('mouseleave', release);
    };
    bindHoldKey(speedUpBtn, 'KeyW');
    bindHoldKey(speedDownBtn, 'KeyS');
}
setupMobileTouchControls();

// --- Input Listeners ---
window.addEventListener('keydown', (e) => {
    if (e.code in state.keys) {
        state.keys[e.code] = true;
    }

    if (e.code === 'ArrowUp') {
        e.preventDefault();
        setFiringDirection('UP');
    } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        setFiringDirection('DOWN');
    } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setFiringDirection('LEFT');
    } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        setFiringDirection('RIGHT');
    } else if (e.code === 'Space') {
        e.preventDefault();
        // Tap or hold Space for continuous rapid-fire green lasers!
        if (state.running && !state.explodingDeathStar) {
            firePlayerWeapon();
        }
    } else if (e.code === 'ControlLeft' || e.code === 'ControlRight' || e.key === 'Control') {
        e.preventDefault();
        if (state.running && !state.explodingDeathStar && !e.repeat) {
            fireHomingMissile();
        }
    } else if (e.code === 'AltLeft' || e.code === 'AltRight' || e.key === 'Alt') {
        e.preventDefault();
        if (state.running && !state.explodingDeathStar && !e.repeat) {
            summonWingmenXWings();
        }
    } else if (e.code === 'Tab') {
        e.preventDefault();
        if (state.running && !state.explodingDeathStar && !e.repeat) {
            summonMillenniumFalcon();
        }
    } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.key === 'Shift') {
        e.preventDefault();
        if (state.running && !state.explodingDeathStar && !e.repeat) {
            activateEvasiveManeuver();
        }
    } else if (e.code === 'Enter' || e.code === 'NumpadEnter') {
        e.preventDefault();
        if (state.running && !state.explodingDeathStar) {
            dropProtonBomb();
        }
    }
});

window.addEventListener('keyup', (e) => {
    if (e.code in state.keys) {
        state.keys[e.code] = false;
    }
});

// Collapsible How-To-Play Tab on Start Screen (Hidden by default, opens on tab click)
const howToPlayTab = document.getElementById('how-to-play-tab');
const howToPlayDrawer = document.getElementById('how-to-play-drawer');
if (howToPlayTab && howToPlayDrawer) {
    howToPlayTab.addEventListener('click', () => {
        const isCollapsed = howToPlayDrawer.classList.toggle('collapsed');
        howToPlayTab.classList.toggle('open', !isCollapsed);
    });
}

// Difficulty selector buttons
document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.difficulty = btn.getAttribute('data-diff') || 'normal';
    });
});

document.getElementById('start-btn').addEventListener('click', startGameWithIntro);
document.getElementById('restart-btn').addEventListener('click', startGameWithIntro);
if (skipIntroBtn) {
    skipIntroBtn.addEventListener('click', skipIntroAnimation);
}

function handleViewportResize() {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    detectAndApplyDeviceMode();
    updateMobileOrientationOverlay();
}

window.addEventListener('resize', handleViewportResize);
window.addEventListener('orientationchange', () => {
    handleViewportResize();
    setTimeout(handleViewportResize, 180);
});

// --- Main Game Loop ---
let lastTime = performance.now();
let spawnTimer = 0;
let barrierTimer = 0;
const mobSpeedReadout = document.getElementById('mob-speed-readout');

function animate(now) {
    requestAnimationFrame(animate);

    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (!state.running && window.IntroBattle && window.IntroBattle.isActive()) {
        // 3-Act Space-Battle Opening Intro (runs right after clicking START with full music + laser battle + Luke's dive into trench!)
        window.IntroBattle.update(dt, now);
    } else if (!state.running && window.VictoryOutro && window.VictoryOutro.isPlaying()) {
        // 6.5s Victory Escape & Death Star Explosion Outro (ONLY on victory!)
        window.VictoryOutro.update(dt, now);
    } else if (!state.running) {
        // Gentle live trench cruise behind the START / END screen
        const idleScroll = 42;
        trenchSegments.forEach(seg => {
            seg.position.z += idleScroll * dt;
            if (seg.position.z > TRENCH_WRAP_Z) {
                seg.position.z -= NUM_SEGMENTS * SEGMENT_LENGTH;
            }
            applyTrenchSegmentCurve(seg);
        });
    }

    if (state.running) {
        if (!state.explodingDeathStar && window.AmbientBattle) {
            window.AmbientBattle.update(dt, now);
        }

        // 1. Speed Control (W / S)
        if (state.keys.KeyW) {
            state.speed = Math.min(state.maxSpeed, state.speed + 420 * dt);
        }
        if (state.keys.KeyS) {
            state.speed = Math.max(state.minSpeed, state.speed - 420 * dt);
        }

        const speedRatio = (state.speed - state.minSpeed) / (state.maxSpeed - state.minSpeed);
        audio.updateEngineSpeed(speedRatio);

        const speedPct = Math.round(((state.speed - 100) / 900) * 100);
        speedBar.style.height = `${Math.min(100, Math.max(12, speedPct))}%`;
        speedValue.textContent = Math.round(state.speed);
        if (mobSpeedReadout) {
            mobSpeedReadout.textContent = `${Math.round(state.speed)} קמ"ש`;
        }

        const isPortrait = window.innerWidth < window.innerHeight;
        const targetFov = (isPortrait ? 74 : 62) + speedRatio * 14;
        if (Math.abs(targetFov - camera.fov) > 0.02) {
            camera.fov = targetFov;
            camera.updateProjectionMatrix();
        }

        // 2. 4-Direction & Analog Joystick Movement (Arrow Keys + Mobile Joystick)
        const moveSpeed = 17.5;
        let moveX = 0;
        let moveY = 0;

        if (state.keys.ArrowUp) moveY += 1;
        if (state.keys.ArrowDown) moveY -= 1;
        if (state.keys.ArrowLeft) moveX -= 1;
        if (state.keys.ArrowRight) moveX += 1;

        if (state.joystick.active) {
            moveX += state.joystick.x;
            moveY += state.joystick.y;
        }

        moveX = THREE.MathUtils.clamp(moveX, -1, 1);
        moveY = THREE.MathUtils.clamp(moveY, -1, 1);

        state.shipX = THREE.MathUtils.clamp(state.shipX + moveX * moveSpeed * dt, -15.5, 15.5);
        state.shipY = THREE.MathUtils.clamp(state.shipY + moveY * moveSpeed * dt, -5.6, 11.5);

        const tiltZ = -moveX * 0.12;

        camera.position.x += (state.shipX - camera.position.x) * 10 * dt;
        camera.position.y += (state.shipY - camera.position.y) * 10 * dt;
        camera.rotation.z += (tiltZ - camera.rotation.z) * 8 * dt;
        camera.rotation.x = 0; // Keep ship & cockpit strictly level (no pitching up/down!)

        shipGroup.position.x = camera.position.x;
        shipGroup.position.y = camera.position.y;
        shipGroup.rotation.z = camera.rotation.z;
        shipGroup.rotation.x = 0;

        cockpitLight.position.set(camera.position.x + 0.1, camera.position.y + 0.45, 9.45);

        // 2a. Animate 3D Pilot Hands & Cockpit Controls in Response to Player Input (with subtle human breathing motion)
        const breathOffset = Math.sin(now * 0.0032) * 0.006;
        if (cockpitAnim.flightStickPivot) {
            const targetStickX = -moveY * 0.28 + cockpitAnim.fireRecoil * 0.08 + breathOffset;
            const targetStickZ = -moveX * 0.34;
            cockpitAnim.flightStickPivot.rotation.x += (targetStickX - cockpitAnim.flightStickPivot.rotation.x) * 14 * dt;
            cockpitAnim.flightStickPivot.rotation.z += (targetStickZ - cockpitAnim.flightStickPivot.rotation.z) * 14 * dt;
        }
        if (cockpitAnim.fireRecoil > 0) {
            cockpitAnim.fireRecoil = Math.max(0, cockpitAnim.fireRecoil - 7.5 * dt);
        }
        if (cannonFlashTimer > 0) {
            cannonFlashTimer = Math.max(0, cannonFlashTimer - dt);
            const alpha = cannonFlashTimer / 0.085;
            playerCannonFlashes.forEach(fl => {
                fl.material.opacity = alpha * 0.95;
            });
        }
        if (cockpitAnim.fireTriggerMesh) {
            cockpitAnim.fireTriggerMesh.material.color.setHex(
                cockpitAnim.fireRecoil > 0.2 ? 0x00e676 : 0xff1744
            );
        }

        // Throttle Lever moves forward/back with ship speed (W / S)
        const throttleAngle = 0.42 - speedRatio * 0.84;
        if (cockpitAnim.throttleLeverPivot) {
            cockpitAnim.throttleLeverPivot.rotation.x += (throttleAngle - cockpitAnim.throttleLeverPivot.rotation.x) * 12 * dt;
        }

        // Left Pilot Hand grips the EXACT throttle handle arc OR reaches smoothly to press the console switch!
        if (cockpitAnim.leftHand) {
            const curAngle = cockpitAnim.throttleLeverPivot ? cockpitAnim.throttleLeverPivot.rotation.x : throttleAngle;
            const restX = -0.56;
            const restY = -0.42 + 0.20 * Math.cos(curAngle) + 0.026;
            const restZ = 9.04 + 0.20 * Math.sin(curAngle) + 0.025;

            let targetLX = restX;
            let targetLY = restY;
            let targetLZ = restZ;
            let targetRotX = curAngle * 0.55;
            let targetRotY = 0;

            if (cockpitAnim.leftActionTimer > 0 && cockpitAnim.leftAction && cockpitAnim.switches[cockpitAnim.leftAction]) {
                cockpitAnim.leftActionTimer = Math.max(0, cockpitAnim.leftActionTimer - dt);
                const sw = cockpitAnim.switches[cockpitAnim.leftAction];
                targetLX = sw.pos.x;
                targetLY = sw.pos.y - 0.015;
                targetLZ = sw.pos.z;
                targetRotX = -0.18;
                targetRotY = -(sw.pos.x - restX) * 0.55;
                sw.mesh.material.color.setHex(0xffffff);
                sw.mesh.position.y = sw.pos.y - 0.068;
            } else {
                Object.keys(cockpitAnim.switches).forEach(k => {
                    const sw = cockpitAnim.switches[k];
                    if (k === 'ENTER' && state.portInRange) {
                        sw.mesh.material.color.setHex(Math.sin(now * 0.015) > 0 ? 0xffffff : 0x00e676);
                    } else {
                        sw.mesh.material.color.setHex(sw.baseColor);
                    }
                    sw.mesh.position.y = sw.pos.y - 0.055;
                });
            }

            cockpitAnim.leftHand.position.x += (targetLX - cockpitAnim.leftHand.position.x) * 16 * dt;
            cockpitAnim.leftHand.position.y += (targetLY - cockpitAnim.leftHand.position.y) * 16 * dt;
            cockpitAnim.leftHand.position.z += (targetLZ - cockpitAnim.leftHand.position.z) * 16 * dt;
            cockpitAnim.leftHand.rotation.x += (targetRotX - cockpitAnim.leftHand.rotation.x) * 14 * dt;
            cockpitAnim.leftHand.rotation.y += (targetRotY - cockpitAnim.leftHand.rotation.y) * 14 * dt;
        }

        // Update unified cockpit's live CRT radar, shield orb, trench wireframe & telemetry screens!
        if (cockpitAnim.updateExtra) {
            cockpitAnim.updateExtra(dt, now, state);
        }

        // 2b. Update 3-Second Laser Evasion Maneuver (SHIFT Key — Blue Jet Stream Around Ship!)
        if (state.evadeTimer > 0) {
            state.evadeTimer = Math.max(0, state.evadeTimer - dt);
            if (shipGroup.userData.xwing) {
                // Smooth cinematic evasion bank in first-person cockpit view
                shipGroup.userData.xwing.rotation.z = Math.sin(now * 0.014) * 0.22;
            }
            if (shipGroup.userData.auraMesh) {
                shipGroup.userData.auraMesh.visible = true;
                shipGroup.userData.auraMesh.scale.z = 1.0 + Math.sin(now * 0.045) * 0.22;
            }
            // Emit glowing blue jet stream sparks behind the ship
            if (Math.random() < 0.7) {
                createExplosion(
                    new THREE.Vector3(
                        state.shipX + (Math.random() - 0.5) * 3.8,
                        state.shipY - 1.5 + (Math.random() - 0.5) * 1.8,
                        3.8
                    ),
                    0x00b0ff,
                    1,
                    0.45
                );
            }
            if (evadeStatusVal) {
                evadeStatusVal.textContent = `⚡ חומק! (${state.evadeTimer.toFixed(1)}ש')`;
            }
            if (state.evadeTimer === 0) {
                if (shipGroup.userData.auraMesh) {
                    shipGroup.userData.auraMesh.visible = false;
                }
                if (shiftBadge) {
                    shiftBadge.classList.remove('active');
                }
                if (evadeStatusVal) {
                    evadeStatusVal.textContent = `⚡ ${state.evadesLeft}`;
                }
            }
        } else if (shipGroup.userData.xwing && Math.abs(shipGroup.userData.xwing.rotation.z) > 0.001) {
            // Smoothly return barrel-roll rotation back to 0 when evasion ends
            const currentRot = shipGroup.userData.xwing.rotation.z % (Math.PI * 2);
            shipGroup.userData.xwing.rotation.z = THREE.MathUtils.lerp(currentRot, 0, 10 * dt);
            if (Math.abs(shipGroup.userData.xwing.rotation.z) < 0.01) {
                shipGroup.userData.xwing.rotation.z = 0;
            }
        }

        // 2c. Continuous Rapid-Fire Laser while SPACE (or Mobile Fire Button) is held down
        if (state.keys.Space && !state.explodingDeathStar) {
            firePlayerWeapon();
        }

        // 2d. Update 2 Allied X-Wing Wingmen Summoned via ALT (10 Seconds, Lasers Deal 2 HP Damage!)
        if (state.wingmenTimer > 0) {
            state.wingmenTimer = Math.max(0, state.wingmenTimer - dt);

            if (wingmanLeftGroup && wingmanRightGroup) {
                wingmanLeftGroup.visible = true;
                wingmanRightGroup.visible = true;

                const targetLeftX = state.shipX - 5.2;
                const targetRightX = state.shipX + 5.2;
                const targetWingY = state.shipY - 0.85 + Math.sin(now * 0.005) * 0.35;

                wingmanLeftGroup.position.x += (targetLeftX - wingmanLeftGroup.position.x) * 9 * dt;
                wingmanLeftGroup.position.y += (targetWingY - wingmanLeftGroup.position.y) * 9 * dt;
                wingmanLeftGroup.position.z = -2.5;
                wingmanLeftGroup.rotation.z = shipGroup.rotation.z;
                wingmanLeftGroup.rotation.x = shipGroup.rotation.x;

                wingmanRightGroup.position.x += (targetRightX - wingmanRightGroup.position.x) * 9 * dt;
                wingmanRightGroup.position.y += (targetWingY - wingmanRightGroup.position.y) * 9 * dt;
                wingmanRightGroup.position.z = -2.5;
                wingmanRightGroup.rotation.z = shipGroup.rotation.z;
                wingmanRightGroup.rotation.x = shipGroup.rotation.x;
            }

            state.wingmenFireTimer -= dt;
            if (state.wingmenFireTimer <= 0 && !state.explodingDeathStar) {
                state.wingmenFireTimer = 0.42;
                fireWingmenLasers();
            }

            if (wingmenCountVal) {
                wingmenCountVal.textContent = `✈️ ${state.wingmenTimer.toFixed(1)}ש'`;
            }

            if (state.wingmenTimer === 0) {
                if (wingmanLeftGroup && wingmanRightGroup) {
                    wingmanLeftGroup.visible = false;
                    wingmanRightGroup.visible = false;
                }
                if (altBadge) {
                    altBadge.classList.remove('active');
                }
                if (wingmenCountVal) {
                    wingmenCountVal.textContent = `✈️ ${state.wingmenLeft}`;
                }
                r2Message.textContent = `🤖 R2-D2: 2 חלליות ה-X-Wing סיימו את סיוע האש שלהן! (נותרו ${state.wingmenLeft} קריאות ב-ALT)`;
            }
        }

        // 3. Move Trench Segments & Starfield
        const worldScrollSpeed = state.speed * 0.22;
        trenchSegments.forEach(seg => {
            seg.position.z += worldScrollSpeed * dt;
            if (seg.position.z > TRENCH_WRAP_Z) {
                seg.position.z -= NUM_SEGMENTS * SEGMENT_LENGTH;
            }
            applyTrenchSegmentCurve(seg);
        });

        const starPos = starGeo.attributes.position.array;
        for (let i = 0; i < starPos.length; i += 3) {
            starPos[i + 2] += worldScrollSpeed * 0.7 * dt;
            if (starPos[i + 2] > 20) {
                starPos[i + 2] = -480;
            }
        }
        starGeo.attributes.position.needsUpdate = true;

        // 3b. Spawn & Update Death Star Trench Turbolaser Cannons (תותחי לייזר — Each Shot Deals 5% Shield Damage!)
        if (!state.explodingDeathStar && !state.bombInFlight) {
            barrierTimer += dt;
            if (barrierTimer >= 1.9) {
                barrierTimer = 0;
                spawnTurret();
            }
        }

        for (let i = turrets.length - 1; i >= 0; i--) {
            const turret = turrets[i];
            const tu = turret.userData;
            turret.position.z += worldScrollSpeed * dt;
            const tCurve = getTrenchCurveOffset(turret.position.z);
            turret.position.y = tu.baseY + tCurve.y;
            turret.rotation.x = tCurve.pitch;

            // Rotate turret head to track Luke's X-Wing
            if (tu.headPivot && turret.position.z < 5) {
                const worldHeadPos = new THREE.Vector3();
                tu.headPivot.getWorldPosition(worldHeadPos);
                const dx = state.shipX - worldHeadPos.x;
                const dz = 10 - worldHeadPos.z;
                tu.headPivot.rotation.y = Math.atan2(dx, dz);
            }

            // Fire heavy turbolaser bolt (5% shield damage on hit!)
            tu.fireTimer -= dt;
            if (tu.fireTimer <= 0 && turret.position.z < -22 && turret.position.z > -220) {
                tu.fireTimer = 1.05 + Math.random() * 0.35;
                audio.playEnemyLaser();

                const worldPos = new THREE.Vector3();
                tu.headPivot.getWorldPosition(worldPos);

                const tBolt = createRealisticLaserBolt(0xff5722, 7.2, 0.11);
                tBolt.position.copy(worldPos);
                const aimPos = new THREE.Vector3(
                    state.shipX + (Math.random() - 0.5) * 1.6,
                    state.shipY + (Math.random() - 0.5) * 1.6,
                    10
                );
                tBolt.lookAt(aimPos);
                const vel = new THREE.Vector3().subVectors(aimPos, worldPos).normalize().multiplyScalar(185);
                tBolt.userData = { velocity: vel, damage: 5, isTurret: true };
                scene.add(tBolt);
                enemyLasers.push(tBolt);
            }

            if (turret.position.z > 25) {
                scene.remove(turret);
                turrets.splice(i, 1);
            }
        }

        // 4. Advance Toward the Thermal Exhaust Port (פתח הפליטה) — capped at normal cruise speed (550) so flying at 1000 km/h takes the same arrival time!
        if (!state.explodingDeathStar && !state.bombInFlight) {
            const effectiveTravelSpeed = Math.min(state.speed, 550);
            state.distanceToPort -= effectiveTravelSpeed * 0.17 * dt;

            // Update progress bar
            const progressPct = Math.min(100, Math.max(0, ((INITIAL_DISTANCE - Math.max(0, state.distanceToPort)) / INITIAL_DISTANCE) * 100));
            portProgressBar.style.width = `${progressPct}%`;
            distanceVal.textContent = `${Math.max(0, Math.round(state.distanceToPort)).toLocaleString()} מ'`;

            // Position the 3D Thermal Exhaust Port in the trench based on remaining distance!
            exhaustPortGroup.position.z = 8 - state.distanceToPort * 0.42;
            const portCurve = getTrenchCurveOffset(exhaustPortGroup.position.z);
            exhaustPortGroup.position.y = portCurve.y;
            exhaustPortGroup.rotation.x = portCurve.pitch;

            // Rotate glowing rings on the Exhaust Port
            if (portRing1 && portBeacon) {
                portRing1.rotation.z += 3.0 * dt;
                portBeacon.rotation.y -= 2.0 * dt;
            }

            // Emit rising reactor sparks from the Exhaust Port when nearby
            if (exhaustPortGroup.position.z > -260 && Math.random() < 0.35) {
                createExplosion(
                    new THREE.Vector3(
                        (Math.random() - 0.5) * 3,
                        -7.0 + portCurve.y,
                        exhaustPortGroup.position.z + (Math.random() - 0.5) * 3
                    ),
                    0x00e5ff,
                    1,
                    0.5
                );
            }

            // Check if the Exhaust Port is in Bomb Drop Lock Range!
            if (state.distanceToPort <= 450 && state.distanceToPort >= -25) {
                if (!state.portInRange) {
                    state.portInRange = true;
                    audio.playR2Beep();
                    forceBanner.innerHTML = state.isMobileMode
                        ? '🎯 "השתמש בכוח, לוק!" — פתח הפליטה בטווח! לחץ על <strong>⚡ הפעל פעולה (💣 פצצה)</strong>! 🎯'
                        : '🎯 "השתמש בכוח, לוק!" — פתח הפליטה בטווח! לחץ <kbd>ENTER</kbd> להטלת הפצצה! 🎯';
                    forceBanner.classList.remove('hidden');
                    enterBadge.classList.add('locked');
                    computerScreen.classList.add('locked');
                    const wheelBombSlice = document.getElementById('wheel-bomb-slice');
                    if (wheelBombSlice) {
                        wheelBombSlice.classList.add('port-locked');
                    }
                    // Automatically select BOMB on the mobile wheel so the player can immediately tap Execute!
                    selectWheelAction('BOMB');
                    portLockVal.textContent = state.isMobileMode
                        ? 'נעול! לחץ הפעל פעולה (💣)!'
                        : 'נעול! לחץ ENTER להטלת פצצה!';
                }

                // Periodic targeting computer beep as you close in
                if (now - state.lastBeepTime > 380) {
                    state.lastBeepTime = now;
                    audio.playTargetLockBeep();
                }
            } else if (state.distanceToPort < -25) {
                // Player flew past the Exhaust Port without dropping the single bomb — disqualified!
                triggerGameOver(
                    '❌ פספסת את פתח הפליטה! ❌',
                    'חלפת על פני פתח הפליטה בלי להטיל את הפצצה היחידה שלך בזמן — נפסלת!'
                );
                return;
            }
        }

        // 5. Update 3D Bombs Dropped via ENTER
        for (let i = bombs.length - 1; i >= 0; i--) {
            const bomb = bombs[i];
            bomb.rotation.z += 4.5 * dt; // Spin stabilizer fins slightly in flight

            // Emit fiery rocket trail sparks behind the bomb
            if (Math.random() < 0.55) {
                createExplosion(bomb.position.clone(), 0xff6d00, 1, 0.45);
            }

            if (bomb.userData.lockedOnPort) {
                const portTarget = new THREE.Vector3(
                    exhaustPortGroup.position.x,
                    -2.5 + exhaustPortGroup.position.y,
                    exhaustPortGroup.position.z
                );

                if (bomb.userData.phase === 'FORWARD') {
                    // Fly toward the space right above the Exhaust Port opening
                    const dir = new THREE.Vector3().subVectors(portTarget, bomb.position);
                    const distXZ = Math.hypot(dir.x, dir.z);

                    if (distXZ < 4.0) {
                        // Reached the opening! Pitch 90 degrees nose-down into the shaft!
                        bomb.userData.phase = 'DIVE_DOWN';
                        bomb.rotation.x = -Math.PI / 2;
                        createExplosion(bomb.position, 0xff9100, 16, 0.85);
                    } else {
                        dir.normalize().multiplyScalar(155 * dt);
                        bomb.position.add(dir);
                        bomb.rotation.x = THREE.MathUtils.lerp(bomb.rotation.x, -0.22, 6 * dt);
                        // Keep the exhaust port steady while the bomb approaches
                        exhaustPortGroup.position.z += worldScrollSpeed * 0.25 * dt;
                        const bombPortCurve = getTrenchCurveOffset(exhaustPortGroup.position.z);
                        exhaustPortGroup.position.y = bombPortCurve.y;
                        exhaustPortGroup.rotation.x = bombPortCurve.pitch;
                    }
                } else if (bomb.userData.phase === 'DIVE_DOWN') {
                    // Plunge nose-first straight down into the Thermal Exhaust Port reactor shaft!
                    bomb.rotation.x = -Math.PI / 2;
                    bomb.position.x = exhaustPortGroup.position.x;
                    bomb.position.z = exhaustPortGroup.position.z;
                    bomb.position.y -= 95 * dt;

                    if (bomb.position.y <= -14 + exhaustPortGroup.position.y) {
                        scene.remove(bomb);
                        bombs.splice(i, 1);
                        triggerDeathStarDestruction();
                        continue;
                    }
                }
            } else {
                // Un-locked bomb arcs downward onto the trench floor -> Missed with the only bomb -> Game Over!
                bomb.position.addScaledVector(bomb.userData.vel, dt);
                bomb.userData.vel.y -= 28 * dt;
                bomb.rotation.x = THREE.MathUtils.lerp(bomb.rotation.x, -0.65, 4 * dt);
                if (bomb.position.y <= -9.0 || bomb.position.z < -300) {
                    audio.playExplosion(true);
                    createExplosion(bomb.position, 0xff6d00, 45, 1.5);
                    scene.remove(bomb);
                    bombs.splice(i, 1);
                    triggerGameOver(
                        '❌ פספסת! הפצצה היחידה התבזבזה! ❌',
                        bomb.userData.missReason || 'הייתה לך רק פצצה אחת ופספסת את פתח הפליטה — נפסלת!'
                    );
                    return;
                }
            }
        }

        // 5b. Update Guaranteed-Hit Atomic Bomb Homing Missiles Launched via CTRL (Deals 2 Hits!)
        for (let i = homingMissiles.length - 1; i >= 0; i--) {
            const missile = homingMissiles[i];

            // Emit radioactive green-yellow trail sparks behind the atomic bomb
            if (Math.random() < 0.75) {
                createExplosion(missile.position.clone(), 0x76ff03, 1, 0.5);
            }

            // Ensure target enemy is still alive; if not, re-lock onto another enemy (or spawn one!)
            if (!missile.userData.target || !enemies.includes(missile.userData.target)) {
                if (enemies.length === 0 && !state.explodingDeathStar) {
                    spawnEnemy();
                }
                missile.userData.target = selectTargetEnemyForMissile();
            }

            const target = missile.userData.target;
            if (target) {
                missile.lookAt(target.position);
                const dir = new THREE.Vector3().subVectors(target.position, missile.position);
                const dist = dir.length();
                const step = missile.userData.speed * dt;

                if (dist <= Math.max(4.5, step)) {
                    // Guaranteed Atomic Hit! Deal 2 full hits of damage to the target enemy!
                    const u = target.userData;
                    u.hp -= 2;
                    updateEnemyHpDisplay(u);

                    triggerFlash('#76ff03', 0.25);

                    if (u.hp <= 0) {
                        audio.playExplosion(true);
                        createExplosion(target.position, 0x76ff03, 45, 1.6);
                        createExplosion(target.position, 0xffea00, 35, 1.35);

                        state.score += u.scoreValue;
                        scoreDisplay.textContent = String(state.score).padStart(4, '0');
                        r2Message.textContent = `☢️ R2-D2: פצצת האטום המתבייתת השמידה את ${u.tierName}! (+${u.scoreValue})`;

                        const idx = enemies.indexOf(target);
                        if (idx !== -1) {
                            scene.remove(target);
                            enemies.splice(idx, 1);
                        }
                    } else {
                        audio.playExplosion(true);
                        createExplosion(target.position, 0x76ff03, 30, 1.3);
                        r2Message.textContent = `☢️ R2-D2: פגיעת אטום מתבייתת ב-${u.tierName} (-2 שריון, נותרו ${u.hp}/${u.maxHp})!`;
                    }

                    scene.remove(missile);
                    homingMissiles.splice(i, 1);
                    continue;
                } else {
                    dir.normalize().multiplyScalar(step);
                    missile.position.add(dir);
                }
            } else {
                scene.remove(missile);
                homingMissiles.splice(i, 1);
            }
        }

        // 5c. Update Millennium Falcon Flyby & Blue Quad-Laser Cannon Barrage (Triggered via TAB!)
        if (state.falconEvent) {
            const fe = state.falconEvent;
            fe.timer += dt;

            if (fe.timer < 0.60) {
                // Swoop in from above-right into a dramatic 3/4 showcase view right ahead of Luke!
                const t = fe.timer / 0.60;
                const ease = 1 - Math.pow(1 - t, 2);
                fe.mesh.position.x = THREE.MathUtils.lerp(8.2, 0.0, ease);
                fe.mesh.position.y = THREE.MathUtils.lerp(6.2, 1.45, ease);
                fe.mesh.position.z = THREE.MathUtils.lerp(16, -15.5, ease);
                fe.mesh.rotation.z = THREE.MathUtils.lerp(0.52, -0.34, ease);
                fe.mesh.rotation.x = THREE.MathUtils.lerp(-0.18, -0.26, ease);
                fe.mesh.rotation.y = THREE.MathUtils.lerp(-0.25, 0.14, ease);
            } else if (!fe.firedBarrage) {
                // Fire thick glowing Blue Laser Beams from the Falcon's dorsal quad-laser turret to EVERY enemy on screen!
                fe.firedBarrage = true;
                triggerFlash('#2979ff', 0.45);
                audio.playExplosion(true);

                const turretOrigin = fe.mesh.position.clone().add(new THREE.Vector3(0, 1.05, -0.2));

                // Clear all enemy lasers too
                enemyLasers.forEach(l => scene.remove(l));
                enemyLasers.length = 0;

                // Wipe out every enemy currently on screen with a blue laser beam from the Falcon!
                let totalBonus = 0;
                for (let k = enemies.length - 1; k >= 0; k--) {
                    const targetEnemy = enemies[k];
                    const targetPos = targetEnemy.position.clone();

                    // Create thick glowing blue laser beam connecting Falcon turret -> enemy
                    const dist = turretOrigin.distanceTo(targetPos);
                    const midpoint = new THREE.Vector3().addVectors(turretOrigin, targetPos).multiplyScalar(0.5);
                    const beamGeo = new THREE.CylinderGeometry(0.28, 0.28, dist, 10);
                    beamGeo.rotateX(Math.PI / 2);
                    const beamMat = new THREE.MeshBasicMaterial({
                        color: 0x00b0ff,
                        transparent: true,
                        opacity: 1.0
                    });
                    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
                    beamMesh.position.copy(midpoint);
                    beamMesh.lookAt(targetPos);
                    scene.add(beamMesh);
                    falconBeams.push({ mesh: beamMesh, life: 0.75 });

                    // Massive blue & orange explosion on each destroyed enemy
                    createExplosion(targetPos, 0x00b0ff, 42, 1.5);
                    createExplosion(targetPos, 0xff9100, 30, 1.25);

                    totalBonus += targetEnemy.userData.scoreValue || 200;
                    scene.remove(targetEnemy);
                }
                enemies.length = 0;

                state.score += totalBonus;
                scoreDisplay.textContent = String(state.score).padStart(4, '0');
                r2Message.textContent = `🛸 המילניום פלקון השמיד בלייזר כחול את כל האויבים על המסך! (+${totalBonus} נק')`;
            } else if (fe.timer < 1.85) {
                // Heroic S-bank cruise showcasing top weathered saucer, 6 vents, turret, cockpit, radar dish & cyan engine!
                const u = fe.timer - 0.60;
                fe.mesh.position.z -= 11.5 * dt;
                fe.mesh.position.x = Math.sin(u * 2.4) * 1.4;
                fe.mesh.position.y = 1.45 + Math.sin(u * 2.0) * 0.45;
                fe.mesh.rotation.z = -0.34 * Math.cos(u * 2.5);
                fe.mesh.rotation.x = -0.25;
                fe.mesh.rotation.y = 0.16 * Math.cos(u * 2.5);
            } else if (fe.timer < 2.85) {
                // Punch sublight engines forward and upward into space!
                fe.mesh.position.z -= 185 * dt;
                fe.mesh.position.y += 28 * dt;
                fe.mesh.rotation.z = THREE.MathUtils.lerp(fe.mesh.rotation.z, 0, 4 * dt);
                fe.mesh.rotation.y = THREE.MathUtils.lerp(fe.mesh.rotation.y, 0, 4 * dt);
                fe.mesh.rotation.x = 0.22;
            } else {
                scene.remove(fe.mesh);
                state.falconEvent = null;
            }
        }

        // Update fading blue laser beams from the Millennium Falcon
        for (let i = falconBeams.length - 1; i >= 0; i--) {
            const fb = falconBeams[i];
            fb.life -= 1.6 * dt;
            fb.mesh.material.opacity = Math.max(0, fb.life);
            if (fb.life <= 0) {
                scene.remove(fb.mesh);
                falconBeams.splice(i, 1);
            }
        }

        // 6. Spawn Enemy Waves by Difficulty (Easy: 1x5, Normal: 2x8, Hard: 3x10) & Regular Chasing Enemies
        const diffCfg = DIFFICULTY_SETTINGS[state.difficulty] || DIFFICULTY_SETTINGS.normal;
        if (!state.explodingDeathStar) {
            if (
                diffCfg.waveDistances &&
                state.wavesTriggered < diffCfg.waveDistances.length &&
                state.distanceToPort <= diffCfg.waveDistances[state.wavesTriggered]
            ) {
                state.wavesTriggered += 1;
                spawnEnemyWave(diffCfg.waveSize, state.wavesTriggered, diffCfg.waveDistances.length);
            }

            spawnTimer += dt;
            const spawnInterval = Math.max(0.65, (1.65 - speedRatio * 0.45) * diffCfg.spawnRateMul);
            if (spawnTimer >= spawnInterval && enemies.length < diffCfg.maxEnemies) {
                spawnTimer = 0;
                spawnEnemy();
            }
        }

        for (let i = enemies.length - 1; i >= 0; i--) {
            const enemy = enemies[i];
            const u = enemy.userData;

            // Phase A: Approach to dogfight range (`chaseZ`), Phase B: Pace the player while chasing & shooting!
            if (enemy.position.z < u.chaseZ) {
                enemy.position.z += worldScrollSpeed * 1.15 * dt;
            } else if (u.chaseTimeRemaining > 0) {
                u.chaseTimeRemaining -= dt;
                // Hover & weave in dogfight range in front of the player
                const desiredZ = u.chaseZ + Math.sin(now * 0.003 + i) * 10;
                enemy.position.z += (desiredZ - enemy.position.z) * 3.5 * dt;
            } else {
                // Final dive toward player!
                enemy.position.z += worldScrollSpeed * 0.9 * dt;
            }

            // Actively chase Luke's X-Wing position!
            const targetChaseX = THREE.MathUtils.clamp(
                state.shipX + u.preferredOffset.x * 0.65,
                -15.5,
                15.5
            );
            const targetChaseY = THREE.MathUtils.clamp(
                state.shipY + u.preferredOffset.y * 0.65,
                -5.8,
                11.5
            );

            const dx = targetChaseX - enemy.position.x;
            const dy = targetChaseY - enemy.position.y;

            enemy.position.x += Math.sign(dx) * Math.min(Math.abs(dx), u.chaseSpeed * dt);
            enemy.position.y += Math.sign(dy) * Math.min(Math.abs(dy), u.chaseSpeed * dt);

            // Bank/roll and slightly yaw the TIE fighter so its 3D hexagonal wings & cockpit are clearly visible
            if (u.tieModel) {
                u.tieModel.rotation.z = THREE.MathUtils.lerp(u.tieModel.rotation.z, -dx * 0.09, 6 * dt);
                u.tieModel.rotation.x = THREE.MathUtils.lerp(u.tieModel.rotation.x, dy * 0.06, 6 * dt);
                const targetYaw = THREE.MathUtils.clamp(dx * 0.06 + Math.sin(now * 0.0025 + i) * 0.28, -0.45, 0.45);
                u.tieModel.rotation.y = THREE.MathUtils.lerp(u.tieModel.rotation.y, targetYaw, 5 * dt);
            }

            // Highlight enemy ring in green if player's active 4-way direction matches the enemy's current direction!
            const currentSector = getSectorForPosition(enemy.position.x, enemy.position.y);
            u.sector = currentSector;
            if (u.ringMesh) {
                u.ringMesh.material.color.setHex(currentSector === state.currentDir ? 0x00e676 : u.bracketColor);
            }

            // Enemy actively shoots dual Imperial lasers at the player every 0.5 seconds!
            u.fireTimer -= dt;
            if (u.fireTimer <= 0 && enemy.position.z < -25 && enemy.position.z > -210) {
                u.fireTimer = u.fireInterval;
                audio.playEnemyLaser();

                // Twin photorealistic plasma laser bolts from the TIE fighter
                [-0.6, 0.6].forEach(offsetX => {
                    const eBolt = createRealisticLaserBolt(0x00e676, 6.2, 0.085); // Iconic Star Wars GREEN Imperial TIE laser!
                    eBolt.position.set(enemy.position.x + offsetX, enemy.position.y - 0.5, enemy.position.z);

                    // Aim slightly ahead of player's current position
                    const playerPos = new THREE.Vector3(
                        state.shipX + (Math.random() - 0.5) * 1.4,
                        state.shipY + (Math.random() - 0.5) * 1.4,
                        8
                    );
                    eBolt.lookAt(playerPos);
                    const vel = new THREE.Vector3().subVectors(playerPos, eBolt.position).normalize().multiplyScalar(175);
                    eBolt.userData = { velocity: vel, damage: u.laserDamage };
                    scene.add(eBolt);
                    enemyLasers.push(eBolt);
                });
            }

            // Check collision with player ship (each hit reduces shields by 5%)
            if (enemy.position.z > 4 && enemy.position.z < 14) {
                const distToShip = Math.hypot(enemy.position.x - state.shipX, enemy.position.y - state.shipY);
                if (distToShip < 3.8) {
                    state.shields = Math.max(0, state.shields - 5);
                    shieldBar.style.width = `${state.shields}%`;
                    shieldText.textContent = `${Math.round(state.shields)}%`;
                    audio.playExplosion(false);
                    createExplosion(enemy.position, 0xff5252, 20, 1);
                    scene.remove(enemy);
                    enemies.splice(i, 1);
                    if (state.shields <= 0) {
                        triggerGameOver();
                        break;
                    }
                    continue;
                }
            }

            if (enemy.position.z > 20) {
                scene.remove(enemy);
                enemies.splice(i, 1);
            }
        }

        // 7. Update Player & Allied Wingmen Lasers & Check Hits on Chasing Enemies (Multi-HP support!)
        for (let i = playerLasers.length - 1; i >= 0; i--) {
            const bolt = playerLasers[i];
            bolt.position.addScaledVector(bolt.userData.velocity, dt);

            let hit = false;
            for (let j = enemies.length - 1; j >= 0; j--) {
                const enemy = enemies[j];
                const u = enemy.userData;
                if (bolt.position.distanceTo(enemy.position) < 4.5) {
                    hit = true;

                    const isWingmanBolt = Boolean(bolt.userData.isWingman);
                    const boltDamage = bolt.userData.damage || 1;
                    const debounceMs = isWingmanBolt ? 35 : 85;

                    // Normal Spacebar 4-bolt volley counts as 1 hit; Wingman X-Wing lasers deal 2 HP damage!
                    if (now - u.lastHitTime > debounceMs) {
                        u.lastHitTime = now;
                        u.hp -= boltDamage;

                        // Update 3D HP bar & numeric counter ("hp/maxHp") above enemy
                        updateEnemyHpDisplay(u);

                        if (u.hp <= 0) {
                            audio.playExplosion(u.tier === 4);
                            createExplosion(enemy.position, u.tier === 4 ? 0xff1744 : 0xff9100, u.tier >= 3 ? 42 : 28, u.tier >= 3 ? 1.5 : 1.2);

                            state.score += u.scoreValue;
                            scoreDisplay.textContent = String(state.score).padStart(4, '0');
                            r2Message.textContent = isWingmanBolt
                                ? `✈️ אקס-וינג מלווה השמיד את ${u.tierName} (-2 חיים)! (+${u.scoreValue})`
                                : `🤖 R2-D2: ${u.tierName} הושמד בכיוון ${DIRECTIONS[u.sector].label}! (+${u.scoreValue})`;

                            scene.remove(enemy);
                            enemies.splice(j, 1);
                        } else {
                            // Spark feedback on armor hit!
                            createExplosion(bolt.position, 0x00e5ff, 8, 0.65);
                            r2Message.textContent = isWingmanBolt
                                ? `✈️ פגיעת אקס-וינג מלווה ב-${u.tierName} (-2 חיים, נותרו ${u.hp}/${u.maxHp})!`
                                : `🤖 R2-D2: פגיעה ב-${u.tierName}! (נותרו ${u.hp}/${u.maxHp} לשריון)`;
                        }
                    }
                    break;
                }
            }

            // Also allow player lasers to destroy Death Star Trench Laser Turrets!
            if (!hit) {
                for (let t = turrets.length - 1; t >= 0; t--) {
                    const turret = turrets[t];
                    if (bolt.position.distanceTo(turret.position) < 4.8) {
                        hit = true;
                        turret.userData.hp -= (bolt.userData.damage || 1);
                        if (turret.userData.hp <= 0) {
                            audio.playExplosion(false);
                            createExplosion(turret.position, 0xff6d00, 32, 1.35);
                            state.score += 200;
                            scoreDisplay.textContent = String(state.score).padStart(4, '0');
                            r2Message.textContent = '💥 R2-D2: השמדת תותח לייזר בתעלה! (+200)';
                            scene.remove(turret);
                            turrets.splice(t, 1);
                        } else {
                            createExplosion(bolt.position, 0xffab00, 8, 0.6);
                        }
                        break;
                    }
                }
            }

            if (hit || bolt.position.z < -360) {
                scene.remove(bolt);
                playerLasers.splice(i, 1);
            }
        }

        // 8. Update Enemy & Turret Lasers (Turret shots = 5% shield damage, TIE Fighter shots = 3% shield damage!)
        for (let i = enemyLasers.length - 1; i >= 0; i--) {
            const eBolt = enemyLasers[i];
            eBolt.position.addScaledVector(eBolt.userData.velocity, dt);

            // If 3-second SHIFT evasion is active, automatically dodge every enemy & turret laser shot!
            if (state.evadeTimer > 0 && eBolt.position.z > 0 && eBolt.position.z < 14) {
                createExplosion(eBolt.position, 0x00e5ff, 6, 0.55);
                scene.remove(eBolt);
                enemyLasers.splice(i, 1);
                continue;
            }

            if (eBolt.position.z > 5 && eBolt.position.z < 13) {
                const dist = Math.hypot(eBolt.position.x - state.shipX, eBolt.position.y - state.shipY);
                if (dist < 2.4) {
                    const shieldDamage = eBolt.userData.isTurret ? 5 : 3;
                    scene.remove(eBolt);
                    enemyLasers.splice(i, 1);
                    if (now - state.lastPlayerHitTime > 120) {
                        state.lastPlayerHitTime = now;
                        state.shields = Math.max(0, state.shields - shieldDamage);
                        shieldBar.style.width = `${state.shields}%`;
                        shieldText.textContent = `${Math.round(state.shields)}%`;
                        if (state.shields <= 0) {
                            triggerGameOver();
                            break;
                        }
                    }
                    continue;
                }
            }

            if (eBolt.position.z > 22) {
                scene.remove(eBolt);
                enemyLasers.splice(i, 1);
            }
        }

        if (state.isMobileMode) {
            updateMobileWheelCounts();
        }
    }

    // 9. Update Volumetric Explosion Fire, Smoke & Spark Particles
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        const u = p.userData;
        p.position.addScaledVector(u.vel, dt);
        if (u.drag) {
            u.vel.multiplyScalar(Math.pow(u.drag, dt * 60));
        }
        if (u.growRate) {
            p.scale.x += u.growRate * dt;
            p.scale.y += u.growRate * dt;
        }
        u.life -= 1.55 * dt;
        p.material.opacity = Math.max(0, u.life);
        if (u.life <= 0) {
            scene.remove(p);
            if (p.material) p.material.dispose();
            particles.splice(i, 1);
        }
    }

    renderer.render(scene, camera);
}

// Pre-warm all GPU shaders once on load so first enemy/laser/explosion never stalls a frame!
try {
    renderer.compile(scene, camera);
} catch (e) {}

requestAnimationFrame(animate);
