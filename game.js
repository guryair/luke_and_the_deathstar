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
    }

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioCtx();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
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
        if (!this.ctx) return;
        const duration = big ? 2.0 : 0.45;
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(big ? 650 : 900, this.ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(55, this.ctx.currentTime + duration);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(big ? 0.48 : 0.22, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        noise.start();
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
        label: 'למעלה ▲',
        aimOffset: { x: 0, y: 7.5 },
        reticleOffset: { x: 0, y: -55 },
        hudId: 'dir-up',
        keyId: 'key-up'
    },
    DOWN: {
        id: 'DOWN',
        label: 'למטה ▼',
        aimOffset: { x: 0, y: -7.5 },
        reticleOffset: { x: 0, y: 55 },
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
    omniBurstsLeft: 2,    // Limited to 2 omnidirectional laser bursts (2s Space hold) per game
    spaceChargeTimer: 0,  // Tracks how long Space has been held down
    spaceChargeFired: false,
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
    fireCooldown: 334, // Max 3 shots per second (~334ms minimum interval)
    shotTimestamps: [], // Tracks shots within the last 1000ms (strictly max 3/sec)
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
const omniStatusVal = document.getElementById('omni-status-val');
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
const startScreen = document.getElementById('start-screen');
const endScreen = document.getElementById('end-screen');
const endTitle = document.getElementById('end-title');
const endSubtitle = document.getElementById('end-subtitle');
const endStats = document.getElementById('end-stats');

// --- Three.js Scene Setup ---
const container = document.getElementById('game-container');
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x040711, 0.0028);

const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 1200);
camera.position.set(0, 0, 10);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
container.appendChild(renderer.domElement);

// Lighting
const ambientLight = new THREE.AmbientLight(0x6688aa, 0.85);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 1.15);
dirLight.position.set(30, 80, 60);
scene.add(dirLight);

const trenchPointLight = new THREE.PointLight(0x00b0ff, 1.2, 95);
trenchPointLight.position.set(0, 2, 0);
scene.add(trenchPointLight);

// --- 3D Objects Collections ---
const playerLasers = [];
const enemyLasers = [];
const enemies = [];
const bombs = [];
const homingMissiles = [];
const falconBeams = [];
const barriers = [];
const particles = [];
const trenchSegments = [];

// --- Build Luke Skywalker's Full 3D X-Wing Starfighter (Red 5) & Allied X-Wing Wingmen ---
const shipGroup = new THREE.Group();
scene.add(shipGroup);
const engineGlowMeshes = [];
let wingmanLeftGroup = null;
let wingmanRightGroup = null;

function buildSingleXWingMesh(stripeHex = 0xd32f2f, trackGlows = false) {
    const xwing = new THREE.Group();

    const hullMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.45 });
    const darkHullMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.6 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: stripeHex, roughness: 0.45 });
    const canopyGlassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.85 });
    const cannonMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.25 });
    const tipGlowMat = new THREE.MeshBasicMaterial({ color: 0x00e676 });

    // 1. Rear Engine Block & Main Fuselage
    const rearBlockGeo = new THREE.BoxGeometry(1.35, 0.95, 2.6);
    const rearBlock = new THREE.Mesh(rearBlockGeo, hullMat);
    rearBlock.position.set(0, 0, 0.6);
    xwing.add(rearBlock);

    // Tapered Hexagonal Nose Fuselage pointing forward (-Z)
    const fuselageGeo = new THREE.CylinderGeometry(0.24, 0.68, 6.2, 6);
    fuselageGeo.rotateX(Math.PI / 2); // Narrow tip at -Z, wider base at +Z!
    const fuselage = new THREE.Mesh(fuselageGeo, hullMat);
    fuselage.position.set(0, -0.04, -3.6);
    xwing.add(fuselage);

    // Dark Nose Tip Cone
    const noseTipGeo = new THREE.ConeGeometry(0.24, 0.9, 6);
    noseTipGeo.rotateX(-Math.PI / 2);
    const noseTip = new THREE.Mesh(noseTipGeo, darkHullMat);
    noseTip.position.set(0, -0.04, -7.1);
    xwing.add(noseTip);

    // Squadron Top Spine Stripe along the nose
    const spineStripeGeo = new THREE.BoxGeometry(0.32, 0.12, 5.6);
    const spineStripe = new THREE.Mesh(spineStripeGeo, stripeMat);
    spineStripe.position.set(0, 0.34, -3.2);
    xwing.add(spineStripe);

    // 2. Armored Cockpit Canopy
    const canopyGeo = new THREE.CylinderGeometry(0.28, 0.52, 2.2, 6);
    canopyGeo.rotateX(Math.PI / 2);
    const canopy = new THREE.Mesh(canopyGeo, canopyGlassMat);
    canopy.position.set(0, 0.48, -0.5);
    xwing.add(canopy);

    // 3. R2-D2 Astromech Droid Dome right behind the cockpit!
    const r2Group = new THREE.Group();
    r2Group.position.set(0, 0.52, 0.95);
    const r2DomeGeo = new THREE.SphereGeometry(0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const r2SilverMat = new THREE.MeshStandardMaterial({ color: 0xe0e0e0, metalness: 0.8, roughness: 0.2 });
    const r2BlueMat = new THREE.MeshBasicMaterial({ color: 0x1565c0 });
    const r2Dome = new THREE.Mesh(r2DomeGeo, r2SilverMat);
    const r2Band = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.32, 0.12, 16), r2BlueMat);
    r2Band.position.y = 0.06;
    r2Group.add(r2Dome, r2Band);
    xwing.add(r2Group);

    // 4. Four S-Foils (Wings in "X" Attack Position) + 4 Engines + 4 Wingtip Laser Cannons
    const wingConfigs = [
        { side: -1, vSign: 1, angle: 0.32 },   // Top-Left Wing
        { side: 1,  vSign: 1, angle: -0.32 },  // Top-Right Wing
        { side: -1, vSign: -1, angle: -0.32 }, // Bottom-Left Wing
        { side: 1,  vSign: -1, angle: 0.32 }   // Bottom-Right Wing
    ];

    wingConfigs.forEach(cfg => {
        const wingPivot = new THREE.Group();
        wingPivot.position.set(cfg.side * 0.55, cfg.vSign * 0.18, 0.8);
        wingPivot.rotation.z = cfg.angle;

        // Wing Blade
        const wingSpan = 3.2;
        const wingGeo = new THREE.BoxGeometry(wingSpan, 0.10, 1.55);
        const wingMesh = new THREE.Mesh(wingGeo, hullMat);
        wingMesh.position.set(cfg.side * (wingSpan / 2), 0, 0);
        wingPivot.add(wingMesh);

        // Squadron Flap Markings on the wing
        const markGeo = new THREE.BoxGeometry(1.1, 0.12, 0.45);
        const markMesh = new THREE.Mesh(markGeo, stripeMat);
        markMesh.position.set(cfg.side * (wingSpan * 0.62), 0, 0.35);
        wingPivot.add(markMesh);

        // Cylindrical Incom 4L4 Fusial Thrust Engine near the wing root
        const engineGeo = new THREE.CylinderGeometry(0.32, 0.32, 2.2, 14);
        engineGeo.rotateX(Math.PI / 2);
        const engineMesh = new THREE.Mesh(engineGeo, darkHullMat);
        engineMesh.position.set(cfg.side * 0.65, cfg.vSign * 0.22, 0.15);
        wingPivot.add(engineMesh);

        // Rear Exhaust Nozzle + Glowing Thruster Core (facing the player camera!)
        const nozzleGeo = new THREE.CylinderGeometry(0.24, 0.30, 0.55, 14);
        nozzleGeo.rotateX(Math.PI / 2);
        const nozzleMesh = new THREE.Mesh(nozzleGeo, cannonMat);
        nozzleMesh.position.set(cfg.side * 0.65, cfg.vSign * 0.22, 1.45);
        wingPivot.add(nozzleMesh);

        const glowGeo = new THREE.CircleGeometry(0.22, 14);
        const glowMat = new THREE.MeshBasicMaterial({ color: 0xff4081 });
        const glowMesh = new THREE.Mesh(glowGeo, glowMat);
        glowMesh.position.set(cfg.side * 0.65, cfg.vSign * 0.22, 1.74);
        wingPivot.add(glowMesh);
        if (trackGlows) {
            engineGlowMeshes.push(glowMesh);
        }

        // Wingtip Laser Cannon Housing & Long Barrel
        const podGeo = new THREE.CylinderGeometry(0.14, 0.14, 1.8, 10);
        podGeo.rotateX(Math.PI / 2);
        const podMesh = new THREE.Mesh(podGeo, darkHullMat);
        podMesh.position.set(cfg.side * wingSpan, 0, -0.1);
        wingPivot.add(podMesh);

        const barrelGeo = new THREE.CylinderGeometry(0.06, 0.09, 3.4, 8);
        barrelGeo.rotateX(Math.PI / 2);
        const barrelMesh = new THREE.Mesh(barrelGeo, cannonMat);
        barrelMesh.position.set(cfg.side * wingSpan, 0, -2.4);
        wingPivot.add(barrelMesh);

        const tipMesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), tipGlowMat);
        tipMesh.position.set(cfg.side * wingSpan, 0, -4.1);
        wingPivot.add(tipMesh);

        xwing.add(wingPivot);
    });

    return xwing;
}

function createXWingCockpitModels() {
    const xwing = buildSingleXWingMesh(0xd32f2f, true);
    // Place the X-Wing slightly below and in front of the camera so the full ship is clearly visible
    xwing.position.set(0, -1.55, 2.2);

    // Blue Jet Stream Around the Spaceship (סילון כחול מסביב לחללית — visible during 3-second SHIFT evasion!)
    const jetStreamGroup = new THREE.Group();
    const jetOuterMat = new THREE.MeshBasicMaterial({
        color: 0x00b0ff,
        transparent: true,
        opacity: 0.78
    });
    const jetInnerMat = new THREE.MeshBasicMaterial({
        color: 0x80d8ff,
        transparent: true,
        opacity: 0.92
    });
    const jetStreakMat = new THREE.MeshBasicMaterial({
        color: 0x2979ff,
        transparent: true,
        opacity: 0.72
    });

    // 1. 4 Long Blue Jet Flame Plumes shooting backward (+Z) from the 4 X-Wing Engines
    const jetEngineOffsets = [
        { x: -1.15, y: 0.58 },
        { x: 1.15,  y: 0.58 },
        { x: -1.15, y: -0.58 },
        { x: 1.15,  y: -0.58 }
    ];
    jetEngineOffsets.forEach(off => {
        const outerPlumeGeo = new THREE.ConeGeometry(0.42, 5.2, 14);
        outerPlumeGeo.rotateX(Math.PI / 2); // Tip points backward (+Z)
        const outerPlume = new THREE.Mesh(outerPlumeGeo, jetOuterMat);
        outerPlume.position.set(off.x, off.y, 4.3);
        jetStreamGroup.add(outerPlume);

        const innerCoreGeo = new THREE.ConeGeometry(0.22, 3.6, 12);
        innerCoreGeo.rotateX(Math.PI / 2);
        const innerCore = new THREE.Mesh(innerCoreGeo, jetInnerMat);
        innerCore.position.set(off.x, off.y, 3.6);
        jetStreamGroup.add(innerCore);
    });

    // 2. 8 Aerodynamic Blue Jet Slipstream Streaks tightly hugging the fuselage & wings
    for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const rx = Math.cos(angle) * 2.1;
        const ry = Math.sin(angle) * 1.15;
        const streakGeo = new THREE.CylinderGeometry(0.04, 0.16, 8.8, 8);
        streakGeo.rotateX(Math.PI / 2);
        const streak = new THREE.Mesh(streakGeo, i % 2 === 0 ? jetOuterMat : jetStreakMat);
        streak.position.set(rx, ry, -1.2);
        jetStreamGroup.add(streak);
    }

    // 3. 2 Sleek Blue Jet Vortex Rings hugging the nose & fuselage
    [-3.5, 0.2].forEach(zPos => {
        const ringGeo = new THREE.TorusGeometry(1.75, 0.06, 10, 24);
        const ring = new THREE.Mesh(ringGeo, jetInnerMat);
        ring.position.set(0, 0, zPos);
        jetStreamGroup.add(ring);
    });

    jetStreamGroup.visible = false;
    xwing.add(jetStreamGroup);

    shipGroup.userData = { xwing, auraMesh: jetStreamGroup };
    shipGroup.add(xwing);

    // Build 2 Allied X-Wing Wingmen (summoned via ALT for 10 seconds!)
    wingmanLeftGroup = buildSingleXWingMesh(0x2979ff, false);
    wingmanLeftGroup.scale.set(0.68, 0.68, 0.68);
    wingmanLeftGroup.visible = false;
    scene.add(wingmanLeftGroup);

    wingmanRightGroup = buildSingleXWingMesh(0xffab00, false);
    wingmanRightGroup.scale.set(0.68, 0.68, 0.68);
    wingmanRightGroup.visible = false;
    scene.add(wingmanRightGroup);
}
createXWingCockpitModels();

// --- Build Starfield ---
let starGeo, starSystem;
function createStarfield() {
    starGeo = new THREE.BufferGeometry();
    const count = 1200;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 500;
        positions[i * 3 + 1] = (Math.random() - 0.2) * 350;
        positions[i * 3 + 2] = -Math.random() * 500;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.3, transparent: true, opacity: 0.85 });
    starSystem = new THREE.Points(starGeo, starMat);
    scene.add(starSystem);
}
createStarfield();

// --- Build Death Star Trench Segments ---
const TRENCH_WIDTH = 42;
const TRENCH_HEIGHT = 28;
const TRENCH_FLOOR_Y = -10;
const SEGMENT_LENGTH = 25;
const NUM_SEGMENTS = 18;

const wallMat = new THREE.MeshStandardMaterial({
    color: 0x37474f,
    roughness: 0.75,
    metalness: 0.35
});
const panelMat = new THREE.MeshStandardMaterial({
    color: 0x546e7a,
    roughness: 0.6,
    metalness: 0.45
});
const neonStripMat = new THREE.MeshBasicMaterial({ color: 0x29b6f6 });

function createTrenchSegment(zPos) {
    const seg = new THREE.Group();
    seg.position.z = zPos;

    const wallCenterY = TRENCH_FLOOR_Y + TRENCH_HEIGHT / 2;

    // Floor
    const floorGeo = new THREE.BoxGeometry(TRENCH_WIDTH, 1.5, SEGMENT_LENGTH - 0.3);
    const floor = new THREE.Mesh(floorGeo, wallMat);
    floor.position.set(0, TRENCH_FLOOR_Y, 0);
    seg.add(floor);

    // Left Wall
    const wallGeo = new THREE.BoxGeometry(2, TRENCH_HEIGHT, SEGMENT_LENGTH - 0.3);
    const leftWall = new THREE.Mesh(wallGeo, wallMat);
    leftWall.position.set(-TRENCH_WIDTH / 2, wallCenterY, 0);
    seg.add(leftWall);

    // Right Wall
    const rightWall = new THREE.Mesh(wallGeo, wallMat);
    rightWall.position.set(TRENCH_WIDTH / 2, wallCenterY, 0);
    seg.add(rightWall);

    // Structural ribs & guide lights
    for (let side of [-1, 1]) {
        const ribGeo = new THREE.BoxGeometry(1.4, TRENCH_HEIGHT - 2, 3.2);
        const rib = new THREE.Mesh(ribGeo, panelMat);
        rib.position.set(side * (TRENCH_WIDTH / 2 - 1.2), wallCenterY, 0);
        seg.add(rib);

        const lightGeo = new THREE.BoxGeometry(0.25, 0.35, SEGMENT_LENGTH - 2);
        const lightStrip = new THREE.Mesh(lightGeo, neonStripMat);
        lightStrip.position.set(side * (TRENCH_WIDTH / 2 - 1.15), -3, 0);
        seg.add(lightStrip);

        const upperLightStrip = new THREE.Mesh(lightGeo, neonStripMat);
        upperLightStrip.position.set(side * (TRENCH_WIDTH / 2 - 1.15), 8, 0);
        seg.add(upperLightStrip);
    }

    scene.add(seg);
    return seg;
}

for (let i = 0; i < NUM_SEGMENTS; i++) {
    trenchSegments.push(createTrenchSegment(-i * SEGMENT_LENGTH));
}

// --- Build Giant 3D Death Star in the Backdrop ---
const deathStarGroup = new THREE.Group();
scene.add(deathStarGroup);

function createDeathStarBackdrop() {
    const dsGeo = new THREE.SphereGeometry(110, 36, 36);
    const dsMat = new THREE.MeshStandardMaterial({
        color: 0x78909c,
        roughness: 0.65,
        metalness: 0.3
    });
    const dsSphere = new THREE.Mesh(dsGeo, dsMat);
    deathStarGroup.add(dsSphere);

    const eqGeo = new THREE.TorusGeometry(110.4, 1.6, 12, 64);
    eqGeo.rotateX(Math.PI / 2);
    const eqMat = new THREE.MeshBasicMaterial({ color: 0x1c262b });
    const eqRing = new THREE.Mesh(eqGeo, eqMat);
    deathStarGroup.add(eqRing);

    const dishGeo = new THREE.RingGeometry(14, 30, 32);
    const dishMat = new THREE.MeshBasicMaterial({ color: 0x00e676, side: THREE.DoubleSide, transparent: true, opacity: 0.6 });
    const dishRing = new THREE.Mesh(dishGeo, dishMat);
    dishRing.position.set(-34, 38, 98);
    dishRing.lookAt(-50, 60, 150);
    deathStarGroup.add(dishRing);

    deathStarGroup.position.set(0, 34, -490);
}
createDeathStarBackdrop();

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

    exhaustPortGroup.position.set(0, 0, -500);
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
function createHexagonalSolarWing(frameMat, panelMat) {
    const wingGroup = new THREE.Group();

    // True 6-sided TIE Fighter hexagonal wing dimensions (in Y-Z plane)
    const halfH = 3.1;  // Total height = 6.2
    const midZ = 2.2;   // Width at middle = 4.4
    const tipZ = 1.15;  // Width at top/bottom edges = 2.3

    const hexPoints = [
        new THREE.Vector2(tipZ, halfH),
        new THREE.Vector2(midZ, 0),
        new THREE.Vector2(tipZ, -halfH),
        new THREE.Vector2(-tipZ, -halfH),
        new THREE.Vector2(-midZ, 0),
        new THREE.Vector2(-tipZ, halfH)
    ];

    // Dark solar panel core
    const panelShape = new THREE.Shape(hexPoints);
    const panelGeo = new THREE.ExtrudeGeometry(panelShape, { depth: 0.14, bevelEnabled: false });
    panelGeo.center();
    panelGeo.rotateY(Math.PI / 2); // Align to Y-Z plane
    const panelMesh = new THREE.Mesh(panelGeo, panelMat);
    wingGroup.add(panelMesh);

    // Thick metallic outer perimeter frame bars (6 edges of the hexagon)
    for (let i = 0; i < hexPoints.length; i++) {
        const p1 = hexPoints[i];
        const p2 = hexPoints[(i + 1) % hexPoints.length];
        const dz = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const len = Math.hypot(dz, dy);
        const angle = Math.atan2(dy, dz);

        const edgeGeo = new THREE.BoxGeometry(0.32, 0.24, len + 0.18);
        const edgeMesh = new THREE.Mesh(edgeGeo, frameMat);
        edgeMesh.position.set(0, (p1.y + p2.y) / 2, (p1.x + p2.x) / 2);
        edgeMesh.rotation.x = -angle;
        wingGroup.add(edgeMesh);
    }

    // 6 Radial Structural Spokes from center hub to each hex corner + horizontal crossbar
    hexPoints.forEach(corner => {
        const len = Math.hypot(corner.x, corner.y);
        const angle = Math.atan2(corner.y, corner.x);
        const spokeGeo = new THREE.BoxGeometry(0.26, 0.16, len);
        const spoke = new THREE.Mesh(spokeGeo, frameMat);
        spoke.position.set(0, corner.y / 2, corner.x / 2);
        spoke.rotation.x = -angle;
        wingGroup.add(spoke);
    });

    // Central wing hub clamp
    const hubGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.38, 8);
    hubGeo.rotateZ(Math.PI / 2);
    const hub = new THREE.Mesh(hubGeo, frameMat);
    wingGroup.add(hub);

    return wingGroup;
}

const ENEMY_TIERS = {
    1: {
        tier: 1,
        name: 'סייר TIE (דרגה 1)',
        hp: 1,
        score: 150,
        chaseSpeed: 6.5,
        fireInterval: 1.25,
        laserDamage: 6,
        hullColor: 0x9aaab8,
        bracketColor: 0x4fc3f7
    },
    2: {
        tier: 2,
        name: 'מיירט TIE מהיר (דרגה 2)',
        hp: 2,
        score: 300,
        chaseSpeed: 10.8,
        fireInterval: 0.88,
        laserDamage: 8,
        hullColor: 0xcfd8dc,
        bracketColor: 0xffd54f
    },
    3: {
        tier: 3,
        name: 'מפציץ TIE משוריין (דרגה 3)',
        hp: 4,
        score: 500,
        chaseSpeed: 5.8,
        fireInterval: 1.0,
        laserDamage: 12,
        hullColor: 0x78909c,
        bracketColor: 0xff7043
    },
    4: {
        tier: 4,
        name: "דארת' ויידר עלית (דרגה 4)",
        hp: 6,
        score: 1000,
        chaseSpeed: 9.6,
        fireInterval: 0.65,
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

function createMovieTIEFighter(tier = 1) {
    const tieGroup = new THREE.Group();
    const cfg = ENEMY_TIERS[tier] || ENEMY_TIERS[1];

    const hullMat = new THREE.MeshStandardMaterial({
        color: cfg.hullColor,
        metalness: 0.68,
        roughness: 0.32
    });
    const darkPanelMat = new THREE.MeshStandardMaterial({
        color: 0x0d131a,
        metalness: 0.3,
        roughness: 0.8
    });
    const glassMat = new THREE.MeshBasicMaterial({ color: tier === 4 ? 0x2a050d : 0x070a0f });

    // 1. Central Cockpit Pod (Double-Pod for Tier 3 TIE Bomber!)
    if (tier === 3) {
        // Twin side-by-side armored pods for the TIE Bomber
        [-0.95, 0.95].forEach(px => {
            const podGeo = new THREE.CylinderGeometry(1.05, 1.05, 3.2, 16);
            podGeo.rotateX(Math.PI / 2);
            const pod = new THREE.Mesh(podGeo, hullMat);
            pod.position.x = px;
            tieGroup.add(pod);

            const capGeo = new THREE.SphereGeometry(1.05, 16, 12);
            const cap = new THREE.Mesh(capGeo, hullMat);
            cap.position.set(px, 0, 1.2);
            tieGroup.add(cap);
        });
    } else {
        const podGeo = new THREE.SphereGeometry(1.32, 20, 20);
        const pod = new THREE.Mesh(podGeo, hullMat);
        tieGroup.add(pod);
    }

    // Rear hyperdrive casing for Tier 4 (Darth Vader TIE Advanced x1)
    if (tier === 4) {
        const rearGeo = new THREE.BoxGeometry(2.3, 1.35, 1.9);
        const rearHull = new THREE.Mesh(rearGeo, hullMat);
        rearHull.position.z = -1.1;
        tieGroup.add(rearHull);
    }

    // 2. Iconic Octagonal Spoked Front Viewport ("Spiderweb Window")
    const viewportGroup = new THREE.Group();
    viewportGroup.position.set(tier === 3 ? -0.95 : 0, 0, tier === 3 ? 2.22 : 1.28);

    const glassGeo = new THREE.CircleGeometry(0.78, 8);
    const glass = new THREE.Mesh(glassGeo, glassMat);
    viewportGroup.add(glass);

    const outerFrameGeo = new THREE.RingGeometry(0.72, 0.86, 8);
    const outerFrame = new THREE.Mesh(outerFrameGeo, hullMat);
    outerFrame.position.z = 0.02;
    viewportGroup.add(outerFrame);

    const innerFrameGeo = new THREE.RingGeometry(0.28, 0.38, 8);
    const innerFrame = new THREE.Mesh(innerFrameGeo, hullMat);
    innerFrame.position.z = 0.03;
    viewportGroup.add(innerFrame);

    for (let i = 0; i < 4; i++) {
        const spokeGeo = new THREE.BoxGeometry(1.52, 0.07, 0.04);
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
    hatch.position.set(tier === 3 ? -0.95 : 0, 1.25, 0);
    tieGroup.add(hatch);

    // 4. Chin Laser Cannons
    const cannonMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });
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

    // 5. Horizontal Wing Pylons / Struts with Conical Collars
    const wingSpanX = tier === 3 ? 3.25 : tier >= 2 ? 2.65 : 2.55;
    const mainStrutGeo = new THREE.CylinderGeometry(0.26, 0.26, wingSpanX * 2, 12);
    mainStrutGeo.rotateZ(Math.PI / 2);
    const mainStrut = new THREE.Mesh(mainStrutGeo, hullMat);
    tieGroup.add(mainStrut);

    [-1, 1].forEach(side => {
        const collarGeo = new THREE.CylinderGeometry(0.58, 0.34, 0.85, 10);
        collarGeo.rotateZ((side * Math.PI) / 2);
        const collar = new THREE.Mesh(collarGeo, hullMat);
        collar.position.x = side * (tier === 3 ? 2.1 : 1.45);
        tieGroup.add(collar);
    });

    // 6. Left & Right Solar Array Wings based on Tier!
    if (tier >= 2) {
        const hasDaggers = tier === 2;
        const leftWing = createBentWingSection(hullMat, darkPanelMat, -1, hasDaggers);
        leftWing.position.x = -wingSpanX;
        const rightWing = createBentWingSection(hullMat, darkPanelMat, 1, hasDaggers);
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
        r2Message.textContent = "⚠️ R2-D2: זהירות! דארת' ויידר (דרגה 4 - 6 פגיעות) רודף אחרינו!";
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

    // Subtle HUD Target Bracket around enemy colored by Tier
    const ringGeo = new THREE.RingGeometry(3.5, 3.8, 4);
    ringGeo.rotateZ(Math.PI / 4);
    const ringMat = new THREE.MeshBasicMaterial({
        color: tierCfg.bracketColor,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    enemyGroup.add(ring);

    // 3D Health Bar above the enemy (visible for multi-HP enemies)
    let hpBarFill = null;
    if (tierCfg.hp > 1) {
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
    }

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
        fireInterval: tierCfg.fireInterval * diffCfg.enemyFireMul,
        bracketColor: tierCfg.bracketColor,
        lastHitTime: 0,
        tieModel,
        hpBarFill,
        preferredOffset: customOffset,
        chaseZ: (customOpts && customOpts.chaseZ !== undefined) ? customOpts.chaseZ : (-52 - Math.random() * 40),
        chaseTimeRemaining: 7.5 + Math.random() * 4.5,
        chaseSpeed: tierCfg.chaseSpeed,
        fireTimer: 0.6 + Math.random() * 0.7,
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

// --- Fire Player Quad Lasers (Spacebar — Single Press Only, Max 3 Shots Per Second) ---
function firePlayerWeapon() {
    const now = performance.now();
    state.shotTimestamps = state.shotTimestamps.filter(t => now - t < 1000);
    if (state.shotTimestamps.length >= 3 || now - state.lastFireTime < state.fireCooldown) return;
    state.lastFireTime = now;
    state.shotTimestamps.push(now);

    audio.playLaser();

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

    // Spawn from the 4 X-Wing S-Foil wingtip laser cannons
    const wingOrigins = [
        new THREE.Vector3(state.shipX - 3.55, state.shipY - 0.35, -1.1),
        new THREE.Vector3(state.shipX + 3.55, state.shipY - 0.35, -1.1),
        new THREE.Vector3(state.shipX - 3.55, state.shipY - 2.65, -1.1),
        new THREE.Vector3(state.shipX + 3.55, state.shipY - 2.65, -1.1)
    ];

    const boltMat = new THREE.MeshBasicMaterial({ color: 0x00e676 });
    const boltGeo = new THREE.CylinderGeometry(0.12, 0.12, 6.5, 6);
    boltGeo.rotateX(Math.PI / 2);

    wingOrigins.forEach(origin => {
        const bolt = new THREE.Mesh(boltGeo, boltMat);
        bolt.position.copy(origin);
        bolt.lookAt(targetVec);
        const velocity = new THREE.Vector3().subVectors(targetVec, origin).normalize().multiplyScalar(320);
        bolt.userData = { velocity, damage: 1 };
        scene.add(bolt);
        playerLasers.push(bolt);
    });
}

// --- Fire Omnidirectional Laser Burst After Holding SPACE for 2 Seconds (Limited to 2 Uses Per Game!) ---
function fireOmniLaserBurst() {
    if (!state.running || state.explodingDeathStar) return;
    if (state.omniBurstsLeft <= 0) {
        audio.playErrorBeep();
        r2Message.textContent = '⚠️ R2-D2: ניצלת כבר את 2 מטחי הלייזר ההיקפיים (2 שניות רווח) במשחק זה!';
        return;
    }

    state.omniBurstsLeft -= 1;
    audio.playLaser();
    audio.playEvadeWhoosh();
    triggerFlash('#00e676', 0.4);

    if (omniStatusVal) {
        omniStatusVal.textContent = `💥 ${state.omniBurstsLeft}`;
    }

    const wingOrigins = [
        new THREE.Vector3(state.shipX - 3.55, state.shipY - 0.35, -1.1),
        new THREE.Vector3(state.shipX + 3.55, state.shipY - 0.35, -1.1),
        new THREE.Vector3(state.shipX - 3.55, state.shipY - 2.65, -1.1),
        new THREE.Vector3(state.shipX + 3.55, state.shipY - 2.65, -1.1)
    ];

    const boltMat = new THREE.MeshBasicMaterial({ color: 0x00e676 });
    const boltGeo = new THREE.CylinderGeometry(0.16, 0.16, 7.5, 8);
    boltGeo.rotateX(Math.PI / 2);

    // 1. Fire in a full 360-degree radial ring (12 directions: UP, DOWN, LEFT, RIGHT & diagonals!)
    const targetPoints = [];
    for (let k = 0; k < 12; k++) {
        const ang = (k / 12) * Math.PI * 2;
        targetPoints.push(
            new THREE.Vector3(
                state.shipX + Math.cos(ang) * 16,
                state.shipY + Math.sin(ang) * 11,
                -140
            )
        );
    }

    // 2. Also lock directly onto EVERY enemy currently in the trench so every direction is covered!
    enemies.forEach(e => {
        if (e.position.z < 5) {
            targetPoints.push(e.position.clone());
        }
    });

    targetPoints.forEach((pt, idx) => {
        const origin = wingOrigins[idx % wingOrigins.length];
        const bolt = new THREE.Mesh(boltGeo, boltMat);
        bolt.position.copy(origin);
        bolt.lookAt(pt);
        const velocity = new THREE.Vector3().subVectors(pt, origin).normalize().multiplyScalar(340);
        bolt.userData = { velocity, damage: 1, isOmni: true };
        scene.add(bolt);
        playerLasers.push(bolt);
    });

    r2Message.textContent = `💥 R2-D2: מטח לייזר לכל כיוון שוגר בהצלחה! (נותרו ${state.omniBurstsLeft} שימושים ב-2 שניות רווח)`;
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
            const bolt = new THREE.Mesh(boltGeo, boltMat);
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

// --- Build a 3D Millennium Falcon Model (YT-1300 Corellian Freighter, Summoned via TAB) ---
function createMillenniumFalconModel() {
    const falcon = new THREE.Group();

    const hullMat = new THREE.MeshStandardMaterial({
        color: 0xd8dee9,
        metalness: 0.5,
        roughness: 0.45
    });
    const darkDetailMat = new THREE.MeshStandardMaterial({
        color: 0x475569,
        metalness: 0.6,
        roughness: 0.4
    });
    const redAccentMat = new THREE.MeshStandardMaterial({
        color: 0xb71c1c,
        roughness: 0.5
    });
    const engineBlueMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
    const turretCannonMat = new THREE.MeshBasicMaterial({ color: 0x2979ff });

    // 1. Main Circular Saucer Disc Hull
    const saucerGeo = new THREE.CylinderGeometry(4.2, 4.4, 0.85, 32);
    const saucer = new THREE.Mesh(saucerGeo, hullMat);
    falcon.add(saucer);

    // Central raised dorsal dome & Quad Laser Turret mount on top & bottom
    const domeGeo = new THREE.CylinderGeometry(1.4, 2.1, 0.48, 20);
    const dome = new THREE.Mesh(domeGeo, hullMat);
    dome.position.y = 0.52;
    falcon.add(dome);

    // Central Quad Laser Turret with glowing blue cannon barrels
    const turretPod = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.55, 12), darkDetailMat);
    turretPod.position.y = 0.9;
    falcon.add(turretPod);

    [-0.22, 0.22].forEach(bx => {
        const barrelGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.35, 8);
        barrelGeo.rotateX(Math.PI / 2);
        const barrel = new THREE.Mesh(barrelGeo, turretCannonMat);
        barrel.position.set(bx, 1.05, -0.55);
        falcon.add(barrel);
    });

    // 2. Two Iconic Forward Mandibles (המלקחיים הקדמיים של המילניום פלקון pointing to -Z)
    [-1.15, 1.15].forEach(mx => {
        const mandibleGeo = new THREE.BoxGeometry(1.35, 0.55, 4.2);
        const mandible = new THREE.Mesh(mandibleGeo, hullMat);
        mandible.position.set(mx, 0, -4.4);
        mandible.rotation.y = mx < 0 ? -0.11 : 0.11;
        falcon.add(mandible);

        // Red Rebel markings on the mandibles
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.58, 1.5), redAccentMat);
        stripe.position.set(mx * 0.95, 0, -4.6);
        falcon.add(stripe);
    });

    // 3. Side Docking Rings (Left & Right)
    [-4.1, 4.1].forEach(sx => {
        const dockGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.7, 12);
        dockGeo.rotateZ(Math.PI / 2);
        const dock = new THREE.Mesh(dockGeo, darkDetailMat);
        dock.position.set(sx, 0, -0.2);
        falcon.add(dock);
    });

    // 4. Iconic Offset Starboard Cockpit & Angled Corridor on the Right Side (+X)
    const corridorGeo = new THREE.CylinderGeometry(0.48, 0.52, 2.8, 12);
    corridorGeo.rotateZ(Math.PI / 2);
    const corridor = new THREE.Mesh(corridorGeo, hullMat);
    corridor.position.set(3.8, 0.05, -1.6);
    corridor.rotation.y = 0.42;
    falcon.add(corridor);

    const cockpitGeo = new THREE.CylinderGeometry(0.38, 0.55, 2.1, 12);
    cockpitGeo.rotateX(Math.PI / 2);
    const cockpit = new THREE.Mesh(cockpitGeo, darkDetailMat);
    cockpit.position.set(4.85, 0.05, -2.85);
    falcon.add(cockpit);

    // 5. Sensor Dish on Port Side (-X)
    const dishGeo = new THREE.CylinderGeometry(0.65, 0.15, 0.3, 14);
    const dish = new THREE.Mesh(dishGeo, darkDetailMat);
    dish.position.set(-2.2, 0.65, -1.5);
    dish.rotation.x = -0.5;
    falcon.add(dish);

    // 6. Six Dark Circular Exhaust Vents on the Rear Deck
    [
        { x: -1.3, z: 1.8 }, { x: 0, z: 1.8 }, { x: 1.3, z: 1.8 },
        { x: -1.1, z: 2.85 }, { x: 0, z: 2.85 }, { x: 1.1, z: 2.85 }
    ].forEach(v => {
        const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.9, 12), darkDetailMat);
        vent.position.set(v.x, 0.02, v.z);
        falcon.add(vent);
    });

    // 7. Wide Glowing Blue Hyperdrive Sublight Engine Strip along the rear (+Z)
    const engineArcGeo = new THREE.CylinderGeometry(4.28, 4.28, 0.52, 24, 1, true, -Math.PI * 0.32, Math.PI * 0.64);
    const engineArc = new THREE.Mesh(engineArcGeo, engineBlueMat);
    falcon.add(engineArc);

    return falcon;
}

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

// --- Build & Spawn 3D Trench Obstacles / Barriers to Dodge ---
function spawnBarrier() {
    // Don't spawn barriers right on top of the Thermal Exhaust Port at the end
    if (state.distanceToPort < 550) return;

    const types = ['TOP', 'BOTTOM', 'LEFT', 'RIGHT'];
    const type = types[Math.floor(Math.random() * types.length)];

    const barrierGroup = new THREE.Group();
    const girderMat = new THREE.MeshStandardMaterial({
        color: 0x37474f,
        metalness: 0.7,
        roughness: 0.35,
        transparent: true,
        opacity: 0.78
    });
    const hazardYellowMat = new THREE.MeshBasicMaterial({ color: 0xffea00 });
    const laserGateMat = new THREE.MeshBasicMaterial({
        color: 0xff3d00,
        transparent: true,
        opacity: 0.78
    });

    if (type === 'TOP' || type === 'BOTTOM') {
        // Horizontal barrier blocking only a quarter (1/4) of the trench height
        const beamH = TRENCH_HEIGHT / 4; // 7.0 units (quarter of 28)
        const yCenter = type === 'TOP'
            ? (TRENCH_FLOOR_Y + TRENCH_HEIGHT - beamH / 2 - 1.0)
            : (TRENCH_FLOOR_Y + 0.75 + beamH / 2);

        // Main armored blast wall
        const mainWall = new THREE.Mesh(new THREE.BoxGeometry(TRENCH_WIDTH - 2.4, beamH, 2.2), girderMat);
        mainWall.position.set(0, yCenter, 0);
        barrierGroup.add(mainWall);

        // Glowing warning edge bar along the inner passable edge
        const edgeY = type === 'TOP' ? yCenter - beamH / 2 : yCenter + beamH / 2;
        const hazardBar = new THREE.Mesh(new THREE.BoxGeometry(TRENCH_WIDTH - 2.2, 0.55, 2.5), hazardYellowMat);
        hazardBar.position.set(0, edgeY, 0);
        barrierGroup.add(hazardBar);

        const laserStrip = new THREE.Mesh(new THREE.BoxGeometry(TRENCH_WIDTH - 2.2, 0.35, 2.7), laserGateMat);
        laserStrip.position.set(0, edgeY + (type === 'TOP' ? -0.45 : 0.45), 0);
        barrierGroup.add(laserStrip);
    } else {
        // Vertical barrier blocking only a quarter (1/4) of the trench width
        const innerHalfW = TRENCH_WIDTH / 2 - 1.2;
        const beamW = (TRENCH_WIDTH - 2.4) / 4;
        const xCenter = type === 'LEFT' ? -(innerHalfW - beamW / 2) : (innerHalfW - beamW / 2);
        const wallCenterY = TRENCH_FLOOR_Y + TRENCH_HEIGHT / 2;

        const mainWall = new THREE.Mesh(new THREE.BoxGeometry(beamW, TRENCH_HEIGHT - 1.5, 2.2), girderMat);
        mainWall.position.set(xCenter, wallCenterY, 0);
        barrierGroup.add(mainWall);

        // Glowing warning edge bar along the inner passable edge
        const edgeX = type === 'LEFT' ? xCenter + beamW / 2 : xCenter - beamW / 2;
        const hazardBar = new THREE.Mesh(new THREE.BoxGeometry(0.55, TRENCH_HEIGHT - 1.4, 2.5), hazardYellowMat);
        hazardBar.position.set(edgeX, wallCenterY, 0);
        barrierGroup.add(hazardBar);

        const laserStrip = new THREE.Mesh(new THREE.BoxGeometry(0.35, TRENCH_HEIGHT - 1.4, 2.7), laserGateMat);
        laserStrip.position.set(edgeX + (type === 'LEFT' ? 0.45 : -0.45), wallCenterY, 0);
        barrierGroup.add(laserStrip);
    }

    barrierGroup.position.set(0, 0, -290);
    barrierGroup.userData = { type };
    scene.add(barrierGroup);
    barriers.push(barrierGroup);
}

// --- Create 3D Explosion Particles ---
function createExplosion(pos, color = 0xff9100, count = 28, scale = 1) {
    const geo = new THREE.BoxGeometry(0.45 * scale, 0.45 * scale, 0.45 * scale);
    for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? color : 0xffea00,
            transparent: true,
            opacity: 1
        });
        const p = new THREE.Mesh(geo, mat);
        p.position.copy(pos);
        p.userData = {
            vel: new THREE.Vector3(
                (Math.random() - 0.5) * 42 * scale,
                (Math.random() - 0.5) * 42 * scale,
                (Math.random() - 0.5) * 42 * scale
            ),
            life: 1.0
        };
        scene.add(p);
        particles.push(p);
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

// --- Epic Death Star Destruction Sequence (After Bomb Enters the Port!) ---
function triggerDeathStarDestruction() {
    if (state.explodingDeathStar) return;
    state.explodingDeathStar = true;

    audio.playExplosion(true);
    audio.playR2Beep();
    r2Message.textContent = '🤖 R2-D2: פגיעה מדויקת בפתח הפליטה! הליבה קורסת!';
    forceBanner.textContent = '💥 בום! הפצצה נכנסה לפתח הפליטה ופוצצה את כוכב המוות! 💥';
    forceBanner.classList.remove('hidden');

    // Destroy all remaining chasing TIE fighters
    enemies.forEach(e => {
        createExplosion(e.position, 0xff5252, 18, 1.2);
        scene.remove(e);
    });
    enemies.length = 0;

    // Massive eruption out of the exhaust port shaft first
    const portPos = exhaustPortGroup.position.clone();
    portPos.y = -5;
    createExplosion(portPos, 0x00e5ff, 80, 2.8);
    triggerFlash('#00e5ff', 0.75);

    // Then the giant Death Star explodes in space!
    setTimeout(() => {
        const dsPos = deathStarGroup.position.clone();
        dsPos.z += 70;
        audio.playExplosion(true);
        createExplosion(dsPos, 0xff1744, 120, 4.5);
        createExplosion(portPos, 0xffea00, 90, 3.5);
        triggerFlash('#ffffff', 0.9);
        deathStarGroup.visible = false;
        exhaustPortGroup.visible = false;
    }, 650);

    setTimeout(() => {
        state.running = false;
        audio.stopEngine();
        endTitle.textContent = '🏆 ניצחון בגלקסיה! 🏆';
        endSubtitle.textContent = 'כמו בסרט האמיתי! קלעת את הפצצה ישירות לתוך פתח הפליטה התרמי והשמדת את כוכב המוות!';
        endStats.innerHTML = `
            <div>ניקוד סופי: <strong>${state.score + 2000}</strong></div>
            <div>מגיני חללית שנותרו: <strong>${Math.ceil(state.shields)}%</strong></div>
            <div>סטטוס משימה: <strong>פצצת הפרוטון חדרה לפתח והשמידה את כוכב המוות 💥</strong></div>
        `;
        endScreen.classList.remove('hidden');
    }, 2500);
}

// --- Game Over ---
function triggerGameOver(
    customTitle = '💥 החללית נפגעה! 💥',
    customSubtitle = 'חלליות ה-TIE הרודפות פגעו ב-X-Wing שלך בתעלת כוכב המוות. נסה שוב!'
) {
    state.running = false;
    audio.stopEngine();
    audio.playExplosion(true);
    endTitle.textContent = customTitle;
    endSubtitle.textContent = customSubtitle;
    endStats.innerHTML = `
        <div>ניקוד שהושג: <strong>${state.score}</strong></div>
        <div>מרחק שנותר לפתח הפליטה: <strong>${Math.max(0, Math.round(state.distanceToPort))} מ'</strong></div>
    `;
    endScreen.classList.remove('hidden');
}

// --- Reset & Start Game ---
function startGame() {
    audio.init();
    audio.playR2Beep();

    state.running = true;
    state.explodingDeathStar = false;
    state.bombInFlight = false;
    state.bombsLeft = 1;
    state.missilesLeft = 3;
    state.falconLeft = 1;
    state.evadesLeft = 2;
    state.evadeTimer = 0;
    state.omniBurstsLeft = 2;
    state.spaceChargeTimer = 0;
    state.spaceChargeFired = false;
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
    state.shotTimestamps = [];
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
    barriers.forEach(b => scene.remove(b));
    barriers.length = 0;
    particles.forEach(p => scene.remove(p));
    particles.length = 0;

    deathStarGroup.visible = true;
    exhaustPortGroup.visible = true;
    exhaustPortGroup.position.set(0, 0, -500);

    shieldBar.style.width = '100%';
    shieldText.textContent = '100%';
    if (evadeStatusVal) {
        evadeStatusVal.textContent = '⚡ 2';
    }
    if (omniStatusVal) {
        omniStatusVal.textContent = '💥 2';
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
    OMNI:    { icon: '💥', label: 'לייזר היקפי', getCount: () => state.omniBurstsLeft, exec: () => fireOmniLaserBurst() },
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
        const wheelOrder = ['MISSILE', 'EVADE', 'WINGMEN', 'FALCON', 'OMNI', 'BOMB'];
        actionWheelEl.addEventListener('touchmove', (e) => {
            const t = e.targetTouches[0];
            if (!t) return;
            e.preventDefault();
            const rect = actionWheelEl.getBoundingClientRect();
            const dx = t.clientX - (rect.left + rect.width / 2);
            const dy = t.clientY - (rect.top + rect.height / 2);
            if (Math.hypot(dx, dy) < 16) return;
            // Angle from top (0 deg clockwise)
            let deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
            if (deg < 0) deg += 360;
            const idx = Math.floor(((deg + 30) % 360) / 60);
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

    // Primary Laser Fire Button (Single tap = normal laser, 2s hold = Omni Laser Burst!)
    const fireBtn = document.getElementById('mobile-fire-btn');
    if (fireBtn) {
        const startFire = (e) => {
            e.preventDefault();
            if (!state.running || state.explodingDeathStar) return;
            state.keys.Space = true;
            state.spaceChargeTimer = 0;
            state.spaceChargeFired = false;
            fireBtn.classList.add('charging');
            firePlayerWeapon();
        };
        const endFire = (e) => {
            if (e) e.preventDefault();
            state.keys.Space = false;
            state.spaceChargeTimer = 0;
            state.spaceChargeFired = false;
            fireBtn.classList.remove('charging');
            if (omniStatusVal) {
                omniStatusVal.textContent = `💥 ${state.omniBurstsLeft}`;
            }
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
        // Single press fires normal laser; holding for 2 seconds charges Omnidirectional Laser Burst!
        if (state.running && !state.explodingDeathStar && !e.repeat) {
            state.spaceChargeTimer = 0;
            state.spaceChargeFired = false;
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
    if (e.code === 'Space') {
        state.spaceChargeTimer = 0;
        state.spaceChargeFired = false;
        if (omniStatusVal) {
            omniStatusVal.textContent = `💥 ${state.omniBurstsLeft}`;
        }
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

document.getElementById('start-btn').addEventListener('click', startGame);
document.getElementById('restart-btn').addEventListener('click', startGame);

window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    detectAndApplyDeviceMode();
});

// --- Main Game Loop ---
let lastTime = performance.now();
let spawnTimer = 0;
let barrierTimer = 0;
const mobSpeedReadout = document.getElementById('mob-speed-readout');

function animate(now) {
    requestAnimationFrame(animate);

    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;

    if (state.running) {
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
        camera.fov = (isPortrait ? 74 : 62) + speedRatio * 14;
        camera.updateProjectionMatrix();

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

        const tiltX = moveY * 0.08;
        const tiltZ = -moveX * 0.14;

        camera.position.x += (state.shipX - camera.position.x) * 10 * dt;
        camera.position.y += (state.shipY - camera.position.y) * 10 * dt;
        camera.rotation.z += (tiltZ - camera.rotation.z) * 8 * dt;
        camera.rotation.x += (tiltX - camera.rotation.x) * 8 * dt;

        shipGroup.position.x = camera.position.x;
        shipGroup.position.y = camera.position.y;
        shipGroup.rotation.z = camera.rotation.z * 1.25;
        shipGroup.rotation.x = camera.rotation.x * 1.25;

        // 2b. Update 3-Second Laser Evasion Maneuver (SHIFT Key — Blue Jet Stream Around Ship!)
        if (state.evadeTimer > 0) {
            state.evadeTimer = Math.max(0, state.evadeTimer - dt);
            if (shipGroup.userData.xwing) {
                shipGroup.userData.xwing.rotation.z += 11.5 * dt;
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

        // 2c. Update 2-Second SPACE Hold for Omnidirectional Laser Burst (Limited to 2 Per Game!)
        if (state.keys.Space && !state.spaceChargeFired && !state.explodingDeathStar) {
            if (state.omniBurstsLeft > 0) {
                state.spaceChargeTimer += dt;
                if (state.spaceChargeTimer > 0.25 && omniStatusVal) {
                    omniStatusVal.textContent = `💥 טוען (${state.spaceChargeTimer.toFixed(1)}/2ש')`;
                }
                if (state.spaceChargeTimer >= 2.0) {
                    state.spaceChargeFired = true;
                    fireOmniLaserBurst();
                }
            }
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
            if (seg.position.z > 25) {
                seg.position.z -= NUM_SEGMENTS * SEGMENT_LENGTH;
            }
        });

        const starPos = starGeo.attributes.position.array;
        for (let i = 0; i < starPos.length; i += 3) {
            starPos[i + 2] += worldScrollSpeed * 0.7 * dt;
            if (starPos[i + 2] > 20) {
                starPos[i + 2] = -480;
            }
        }
        starGeo.attributes.position.needsUpdate = true;

        // 3b. Spawn & Update Trench Barriers / Obstacles (מחסומים)
        if (!state.explodingDeathStar && !state.bombInFlight) {
            barrierTimer += dt;
            if (barrierTimer >= 2.35) {
                barrierTimer = 0;
                spawnBarrier();
            }
        }

        for (let i = barriers.length - 1; i >= 0; i--) {
            const barrier = barriers[i];
            barrier.position.z += worldScrollSpeed * dt;

            // Check collision when barrier passes through Luke's X-Wing Z zone (-1.8 to +3.5)
            if (!barrier.userData.hitChecked && barrier.position.z > -1.8 && barrier.position.z < 3.5) {
                const bType = barrier.userData.type;
                let hitBarrier = false;
                if (bType === 'TOP' && state.shipY > 8.2) hitBarrier = true;
                if (bType === 'BOTTOM' && state.shipY < -1.8) hitBarrier = true;
                if (bType === 'LEFT' && state.shipX < -9.2) hitBarrier = true;
                if (bType === 'RIGHT' && state.shipX > 9.2) hitBarrier = true;

                if (hitBarrier) {
                    barrier.userData.hitChecked = true;
                    state.shields = 0;
                    shieldBar.style.width = '0%';
                    shieldText.textContent = '0%';
                    triggerFlash('#ff1744', 0.65);
                    audio.playExplosion(true);
                    createExplosion(new THREE.Vector3(state.shipX, state.shipY - 1.2, 2.0), 0xff6d00, 45, 1.5);
                    triggerGameOver(
                        '💥 התנגשת בקיר המחסום — נפסלת! 💥',
                        'פגעת בקיר המחסום בתעלת כוכב המוות ונפסלת! השתמש במקשי החצים כדי להתחמק מהקירות!'
                    );
                    return;
                }
            }

            if (barrier.position.z > 25) {
                scene.remove(barrier);
                barriers.splice(i, 1);
            }
        }

        // 4. Advance Toward the Thermal Exhaust Port (פתח הפליטה)
        if (!state.explodingDeathStar && !state.bombInFlight) {
            state.distanceToPort -= state.speed * 0.17 * dt;

            // Update progress bar
            const progressPct = Math.min(100, Math.max(0, ((INITIAL_DISTANCE - Math.max(0, state.distanceToPort)) / INITIAL_DISTANCE) * 100));
            portProgressBar.style.width = `${progressPct}%`;
            distanceVal.textContent = `${Math.max(0, Math.round(state.distanceToPort)).toLocaleString()} מ'`;

            // Position the 3D Thermal Exhaust Port in the trench based on remaining distance!
            exhaustPortGroup.position.z = 8 - state.distanceToPort * 0.42;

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
                        -7.0,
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
                    -2.5,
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
                    }
                } else if (bomb.userData.phase === 'DIVE_DOWN') {
                    // Plunge nose-first straight down into the Thermal Exhaust Port reactor shaft!
                    bomb.rotation.x = -Math.PI / 2;
                    bomb.position.x = exhaustPortGroup.position.x;
                    bomb.position.z = exhaustPortGroup.position.z;
                    bomb.position.y -= 95 * dt;

                    if (bomb.position.y <= -14) {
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

                    if (u.hpBarFill && u.maxHp > 1) {
                        const hpRatio = Math.max(0, u.hp / u.maxHp);
                        u.hpBarFill.scale.x = hpRatio;
                        u.hpBarFill.position.x = -1.8 * (1 - hpRatio);
                    }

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

            if (fe.timer < 0.55) {
                // Swoop in from above-right into the center-top of the trench right ahead of Luke!
                const t = fe.timer / 0.55;
                fe.mesh.position.x = THREE.MathUtils.lerp(7.5, 0, t);
                fe.mesh.position.y = THREE.MathUtils.lerp(6.5, 2.8, t);
                fe.mesh.position.z = THREE.MathUtils.lerp(16, -15, t);
                fe.mesh.rotation.z = THREE.MathUtils.lerp(0.45, 0.08, t);
                fe.mesh.rotation.x = THREE.MathUtils.lerp(-0.2, 0.0, t);
            } else if (!fe.firedBarrage) {
                // Fire thick glowing Blue Laser Beams from the Falcon's cannon to EVERY enemy on screen!
                fe.firedBarrage = true;
                triggerFlash('#2979ff', 0.45);
                audio.playExplosion(true);

                const turretOrigin = fe.mesh.position.clone().add(new THREE.Vector3(0, 1.0, -0.5));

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
            } else if (fe.timer < 1.55) {
                // Hold position while banking slightly as blue lasers finish firing
                fe.mesh.position.z -= 18 * dt;
                fe.mesh.rotation.z = Math.sin(fe.timer * 5) * 0.14;
            } else if (fe.timer < 2.5) {
                // Zoom off forward and upward into space!
                fe.mesh.position.z -= 185 * dt;
                fe.mesh.position.y += 28 * dt;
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

            // Enemy actively shoots dual Imperial lasers at the player!
            u.fireTimer -= dt;
            if (u.fireTimer <= 0 && enemy.position.z < -25 && enemy.position.z > -210) {
                u.fireTimer = u.fireInterval + Math.random() * 0.45;
                audio.playEnemyLaser();

                const eBoltGeo = new THREE.CylinderGeometry(0.14, 0.14, 5.5, 6);
                eBoltGeo.rotateX(Math.PI / 2);
                const eBoltMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });

                // Twin laser bolts from the TIE fighter
                [-0.6, 0.6].forEach(offsetX => {
                    const eBolt = new THREE.Mesh(eBoltGeo, eBoltMat);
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
                    triggerFlash('#ff1744', 0.45);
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
                    const isOmniBolt = Boolean(bolt.userData.isOmni);
                    const boltDamage = bolt.userData.damage || 1;
                    const debounceMs = (isWingmanBolt || isOmniBolt) ? 35 : 95;

                    // Normal Spacebar 4-bolt volley counts as 1 hit; Wingman X-Wing lasers deal 2 HP damage!
                    if (now - u.lastHitTime > debounceMs) {
                        u.lastHitTime = now;
                        u.hp -= boltDamage;

                        // Update 3D HP bar above enemy
                        if (u.hpBarFill && u.maxHp > 1) {
                            const hpRatio = Math.max(0, u.hp / u.maxHp);
                            u.hpBarFill.scale.x = hpRatio;
                            u.hpBarFill.position.x = -1.8 * (1 - hpRatio);
                        }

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

            if (hit || bolt.position.z < -360) {
                scene.remove(bolt);
                playerLasers.splice(i, 1);
            }
        }

        // 8. Update Enemy Lasers (each hit reduces shields by exactly 5%, or is dodged if SHIFT evasion is active!)
        for (let i = enemyLasers.length - 1; i >= 0; i--) {
            const eBolt = enemyLasers[i];
            eBolt.position.addScaledVector(eBolt.userData.velocity, dt);

            // If 3-second SHIFT evasion is active, automatically dodge every enemy laser shot!
            if (state.evadeTimer > 0 && eBolt.position.z > 0 && eBolt.position.z < 14) {
                createExplosion(eBolt.position, 0x00e5ff, 6, 0.55);
                scene.remove(eBolt);
                enemyLasers.splice(i, 1);
                continue;
            }

            if (eBolt.position.z > 5 && eBolt.position.z < 13) {
                const dist = Math.hypot(eBolt.position.x - state.shipX, eBolt.position.y - state.shipY);
                if (dist < 2.3) {
                    scene.remove(eBolt);
                    enemyLasers.splice(i, 1);
                    if (now - state.lastPlayerHitTime > 120) {
                        state.lastPlayerHitTime = now;
                        state.shields = Math.max(0, state.shields - 5);
                        shieldBar.style.width = `${state.shields}%`;
                        shieldText.textContent = `${Math.round(state.shields)}%`;
                        triggerFlash('#ff1744', 0.35);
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

    // 9. Update Explosion Particles
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.position.addScaledVector(p.userData.vel, dt);
        p.userData.life -= 1.4 * dt;
        p.material.opacity = Math.max(0, p.userData.life);
        if (p.userData.life <= 0) {
            scene.remove(p);
            particles.splice(i, 1);
        }
    }

    renderer.render(scene, camera);
}

requestAnimationFrame(animate);
