import * as THREE from 'three';
import { COUNTRIES } from '../constants/countries';
import { CameraMode, CountryBallConfig, GamePhase, LevelInfo, Marble3DState, ObstacleDef, TrackSegment } from '../types';
import { LevelGenerator } from './levelGenerator';
import { PhysicsEngine } from './physics';
import { TextureFactory } from './textures';
import { CameraController } from './cameraController';
import { ParticleManager } from './particles';
import { sound } from '../audio/soundEngine';

export interface GameEngineCallbacks {
  onPhaseChange: (phase: GamePhase) => void;
  onCountdownTick: (count: string) => void;
  onLeaderboardUpdate: (marbles: Marble3DState[]) => void;
  onWinnerDeclared: (winner: CountryBallConfig, finishTime: number, level: number) => void;
  onLevelChange: (levelInfo: LevelInfo) => void;
  onTimerTick: (time: number) => void;
}

export class GameEngine {
  private container: HTMLElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private cameraController: CameraController;
  private particleManager: ParticleManager;

  private countriesMap: Map<string, CountryBallConfig> = new Map();
  private marbleMeshes: Map<string, THREE.Mesh> = new Map();
  private marbleShadows: Map<string, THREE.Mesh> = new Map();
  private obstacleMeshes: Map<string, THREE.Object3D> = new Map();
  private trackMeshes: THREE.Object3D[] = [];
  private sceneryMeshes: THREE.Object3D[] = [];

  private currentLevel: LevelInfo | null = null;
  private currentLevelNumber: number = 1;
  private marbles: Marble3DState[] = [];
  private phase: GamePhase = 'INTRO';
  private phaseTimer: number = 0;
  private raceTime: number = 0;
  private isPaused: boolean = false;
  private speedMultiplier: number = 1.0;
  private winnerMarbleId: string | null = null;
  private animationFrameId: number | null = null;

  private dirLight: THREE.DirectionalLight | null = null;
  private hemiLight: THREE.HemisphereLight | null = null;
  private callbacks: GameEngineCallbacks;

  constructor(container: HTMLElement, callbacks: GameEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    COUNTRIES.forEach((c) => this.countriesMap.set(c.id, c));

    // Three.js Scene & Camera
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0xbae6fd, 0.008);

    const aspect = container.clientWidth / container.clientHeight || 16 / 9;
    this.camera = new THREE.PerspectiveCamera(50, aspect, 0.1, 800);
    this.cameraController = new CameraController(this.camera);

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(this.renderer.domElement);
    this.particleManager = new ParticleManager(this.scene);

    this.setupLighting();
    this.startLevel(this.currentLevelNumber);

    window.addEventListener('resize', this.onResize);
    this.startLoop();
  }

  private setupLighting() {
    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0x854d0e, 0.7);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfffbeb, 1.25);
    this.dirLight.position.set(25, 45, 30);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 2048;
    this.dirLight.shadow.mapSize.height = 2048;
    this.dirLight.shadow.camera.near = 1;
    this.dirLight.shadow.camera.far = 120;
    this.dirLight.shadow.camera.left = -35;
    this.dirLight.shadow.camera.right = 35;
    this.dirLight.shadow.camera.top = 35;
    this.dirLight.shadow.camera.bottom = -35;
    this.dirLight.shadow.bias = -0.0005;
    this.scene.add(this.dirLight);
  }

  /**
   * Builds and starts a brand new level
   */
  public startLevel(levelNum: number) {
    this.currentLevelNumber = levelNum;
    this.cleanupCurrentLevel();

    this.currentLevel = LevelGenerator.generateLevel(levelNum);
    this.callbacks.onLevelChange(this.currentLevel);

    // Apply Theme Colors
    const theme = this.currentLevel.theme;
    this.scene.background = new THREE.Color(theme.skyTop);
    if (this.scene.fog) {
      this.scene.fog.color = new THREE.Color(theme.fogColor);
    }
    if (this.hemiLight) {
      this.hemiLight.color.set(theme.ambientLight);
      this.hemiLight.groundColor.set(theme.dirtColor);
    }
    if (this.dirLight) {
      this.dirLight.color.set(theme.dirLight);
    }

    sound.setMood(theme.musicMood);
    sound.startMusic(theme.musicMood);

    // Build World Elements
    this.buildTrack(this.currentLevel);
    this.buildScenery(this.currentLevel);
    this.buildObstacles(this.currentLevel);
    this.buildMarbles(this.currentLevel);

    // Reset State
    this.raceTime = 0;
    this.winnerMarbleId = null;
    this.setPhase('INTRO');
    this.phaseTimer = 2.2;
  }

  private setPhase(newPhase: GamePhase) {
    this.phase = newPhase;
    this.callbacks.onPhaseChange(newPhase);
  }

  private cleanupCurrentLevel() {
    this.trackMeshes.forEach((mesh) => {
      this.scene.remove(mesh);
    });
    this.trackMeshes = [];

    this.sceneryMeshes.forEach((mesh) => {
      this.scene.remove(mesh);
    });
    this.sceneryMeshes = [];

    this.obstacleMeshes.forEach((mesh) => {
      this.scene.remove(mesh);
    });
    this.obstacleMeshes.clear();

    this.marbleMeshes.forEach((mesh) => {
      this.scene.remove(mesh);
    });
    this.marbleMeshes.clear();

    this.marbleShadows.forEach((mesh) => {
      this.scene.remove(mesh);
    });
    this.marbleShadows.clear();

    this.particleManager.dispose();
  }

  // --- 3D WORLD BUILDERS ---

  private buildTrack(level: LevelInfo) {
    const theme = level.theme;
    const grassMat = new THREE.MeshStandardMaterial({
      map: TextureFactory.getGrassTexture(theme.grassColor),
      roughness: 0.7,
      metalness: 0.1,
    });
    const dirtMat = new THREE.MeshStandardMaterial({
      map: TextureFactory.getDirtTexture(theme.dirtColor),
      roughness: 0.9,
      metalness: 0.05,
    });

    level.segments.forEach((seg) => {
      const length = seg.endX - seg.startX;
      const height = 4.0;
      const width = seg.width;

      if (seg.type === 'SLOPE_RAMP') {
        const rampRise = seg.endY - seg.startY;
        const rampHyp = Math.sqrt(length * length + rampRise * rampRise);
        const rampGeom = new THREE.BoxGeometry(rampHyp, 1.2, width);

        const materials = [dirtMat, dirtMat, grassMat, dirtMat, dirtMat, dirtMat];
        const rampMesh = new THREE.Mesh(rampGeom, materials);

        rampMesh.position.set(
          seg.startX + length / 2,
          seg.startY + rampRise / 2 - 0.4,
          0
        );
        rampMesh.rotation.z = Math.atan2(rampRise, length);
        rampMesh.receiveShadow = true;
        rampMesh.castShadow = true;
        this.scene.add(rampMesh);
        this.trackMeshes.push(rampMesh);
        return;
      }

      // Regular Platform
      const geom = new THREE.BoxGeometry(length, height, width);
      const materials = [dirtMat, dirtMat, grassMat, dirtMat, dirtMat, dirtMat];
      const mesh = new THREE.Mesh(geom, materials);

      mesh.position.set(
        seg.startX + length / 2,
        seg.startY - height / 2,
        0
      );
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      this.scene.add(mesh);
      this.trackMeshes.push(mesh);

      // Start Banner or Finish Arch
      if (seg.type === 'START_PLATFORM') {
        this.createStartBanner(seg.startX + 2.0, seg.startY, width);
      }
      if (seg.type === 'FINISH_PLATFORM') {
        this.createFinishArch(seg.startX + 6.0, seg.startY, width);
      }
    });
  }

  private createStartBanner(x: number, y: number, trackWidth: number) {
    const postGeom = new THREE.CylinderGeometry(0.2, 0.2, 5.0, 16);
    const postMat = new THREE.MeshStandardMaterial({ color: 0xca8a04, metalness: 0.6, roughness: 0.3 });

    const post1 = new THREE.Mesh(postGeom, postMat);
    post1.position.set(x, y + 2.5, -trackWidth / 2 - 0.3);
    post1.castShadow = true;
    this.scene.add(post1);
    this.trackMeshes.push(post1);

    const post2 = new THREE.Mesh(postGeom, postMat);
    post2.position.set(x, y + 2.5, trackWidth / 2 + 0.3);
    post2.castShadow = true;
    this.scene.add(post2);
    this.trackMeshes.push(post2);

    const bannerGeom = new THREE.BoxGeometry(0.3, 1.2, trackWidth + 0.8);
    const bannerMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, metalness: 0.3, roughness: 0.4 });
    const banner = new THREE.Mesh(bannerGeom, bannerMat);
    banner.position.set(x, y + 4.5, 0);
    this.scene.add(banner);
    this.trackMeshes.push(banner);
  }

  private createFinishArch(x: number, y: number, trackWidth: number) {
    const postGeom = new THREE.CylinderGeometry(0.25, 0.25, 6.0, 16);
    const postMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.8, roughness: 0.2 });

    const post1 = new THREE.Mesh(postGeom, postMat);
    post1.position.set(x, y + 3.0, -trackWidth / 2 - 0.4);
    post1.castShadow = true;
    this.scene.add(post1);
    this.trackMeshes.push(post1);

    const post2 = new THREE.Mesh(postGeom, postMat);
    post2.position.set(x, y + 3.0, trackWidth / 2 + 0.4);
    post2.castShadow = true;
    this.scene.add(post2);
    this.trackMeshes.push(post2);

    // Checkered Arch Header
    const archGeom = new THREE.BoxGeometry(0.6, 1.6, trackWidth + 1.2);
    const checkMat = new THREE.MeshStandardMaterial({
      map: TextureFactory.getCheckeredTexture(),
      roughness: 0.4,
    });
    const arch = new THREE.Mesh(archGeom, checkMat);
    arch.position.set(x, y + 5.2, 0);
    this.scene.add(arch);
    this.trackMeshes.push(arch);

    // Floor Checkered Strip
    const floorCheckGeom = new THREE.PlaneGeometry(3.5, trackWidth);
    const floorMesh = new THREE.Mesh(floorCheckGeom, checkMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(x, y + 0.02, 0);
    floorMesh.receiveShadow = true;
    this.scene.add(floorMesh);
    this.trackMeshes.push(floorMesh);
  }

  private buildScenery(level: LevelInfo) {
    const totalLen = level.totalLength;
    const theme = level.theme;

    // Distant Rolling Mountains (Background Layer Far)
    for (let i = 0; i < 18; i++) {
      const mSize = 25 + (i % 5) * 12;
      const mGeom = new THREE.ConeGeometry(mSize, mSize * 1.2, 7);
      const mMat = new THREE.MeshStandardMaterial({
        color: theme.dirtColor,
        roughness: 0.9,
        flatShading: true,
      });
      const mountain = new THREE.Mesh(mGeom, mMat);
      mountain.position.set(
        (i * (totalLen / 12)) - 20,
        -10 + (i % 3) * 4,
        -65 - (i % 4) * 15
      );
      this.scene.add(mountain);
      this.sceneryMeshes.push(mountain);
    }

    // Floating Clouds (Background Layer Mid)
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.5,
      transparent: true,
      opacity: 0.88,
    });

    for (let i = 0; i < 22; i++) {
      const cloudGroup = new THREE.Group();
      const puffs = 4;
      for (let p = 0; p < puffs; p++) {
        const pGeom = new THREE.SphereGeometry(2.5 + Math.random() * 2.0, 10, 10);
        const pMesh = new THREE.Mesh(pGeom, cloudMat);
        pMesh.position.set(p * 2.2, (Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 1.5);
        cloudGroup.add(pMesh);
      }
      cloudGroup.position.set(
        (i * (totalLen / 15)) - 10,
        15 + (i % 4) * 5,
        -30 - (i % 3) * 12
      );
      this.scene.add(cloudGroup);
      this.sceneryMeshes.push(cloudGroup);
    }
  }

  private buildObstacles(level: LevelInfo) {
    const theme = level.theme;

    level.segments.forEach((seg) => {
      seg.obstacles.forEach((obs) => {
        switch (obs.type) {
          case 'ROTATING_BAR': {
            const group = new THREE.Group();
            group.position.set(obs.x, obs.y, obs.z);

            // Center spindle
            const hubGeom = new THREE.CylinderGeometry(0.5, 0.5, 1.2, 16);
            const hubMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.8, roughness: 0.2 });
            const hub = new THREE.Mesh(hubGeom, hubMat);
            group.add(hub);

            // Rotating crossbar
            const barGeom = new THREE.BoxGeometry(obs.width, obs.height, obs.depth);
            const barMat = new THREE.MeshStandardMaterial({
              color: theme.hazardColor,
              roughness: 0.3,
              metalness: 0.4,
            });
            const bar = new THREE.Mesh(barGeom, barMat);
            bar.castShadow = true;
            bar.name = 'rotating_bar_mesh';
            group.add(bar);

            this.scene.add(group);
            this.obstacleMeshes.set(obs.id, group);
            break;
          }

          case 'BOUNCE_PAD': {
            const padGeom = new THREE.CylinderGeometry(obs.width / 2, obs.width / 2 + 0.2, 0.4, 32);
            const padMat = new THREE.MeshStandardMaterial({
              map: TextureFactory.getBouncePadTexture(),
              roughness: 0.4,
              metalness: 0.1,
            });
            const padMesh = new THREE.Mesh(padGeom, padMat);
            padMesh.position.set(obs.x, obs.y, obs.z);
            padMesh.receiveShadow = true;
            padMesh.castShadow = true;
            this.scene.add(padMesh);
            this.obstacleMeshes.set(obs.id, padMesh);
            break;
          }

          case 'MOVING_PLATFORM': {
            const geom = new THREE.BoxGeometry(obs.width, obs.height, obs.depth);
            const mat = new THREE.MeshStandardMaterial({
              map: TextureFactory.getGrassTexture(theme.accentColor),
              roughness: 0.6,
            });
            const platMesh = new THREE.Mesh(geom, mat);
            platMesh.position.set(obs.x, obs.y, obs.z);
            platMesh.castShadow = true;
            platMesh.receiveShadow = true;
            this.scene.add(platMesh);
            this.obstacleMeshes.set(obs.id, platMesh);
            break;
          }

          case 'PENDULUM': {
            const group = new THREE.Group();
            group.position.set(obs.x, obs.y, obs.z);

            const rodGeom = new THREE.CylinderGeometry(0.12, 0.12, 4.0, 12);
            const rodMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.3 });
            const rod = new THREE.Mesh(rodGeom, rodMat);
            rod.position.y = -2.0;
            group.add(rod);

            const hammerGeom = new THREE.SphereGeometry(obs.width / 2, 16, 16);
            const hammerMat = new THREE.MeshStandardMaterial({ color: theme.hazardColor, metalness: 0.6, roughness: 0.2 });
            const hammer = new THREE.Mesh(hammerGeom, hammerMat);
            hammer.position.y = -4.0;
            hammer.castShadow = true;
            group.add(hammer);

            this.scene.add(group);
            this.obstacleMeshes.set(obs.id, group);
            break;
          }
        }
      });
    });
  }

  private buildMarbles(level: LevelInfo) {
    const startSegment = level.segments[0];
    this.marbles = PhysicsEngine.initMarbles(COUNTRIES, startSegment, level.favoredCountryId);

    const marbleGeom = new THREE.SphereGeometry(PhysicsEngine.MARBLE_RADIUS, 32, 24);
    const shadowGeom = new THREE.PlaneGeometry(0.9, 0.9);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.32,
    });

    this.marbles.forEach((m) => {
      const country = this.countriesMap.get(m.id)!;
      const texture = TextureFactory.getCountryBallTexture(country);

      const marbleMat = new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.18,
        metalness: 0.15,
        roughnessMap: null,
      });

      const mesh = new THREE.Mesh(marbleGeom, marbleMat);
      mesh.position.set(m.x, m.y, m.z);
      mesh.castShadow = true;
      this.scene.add(mesh);
      this.marbleMeshes.set(m.id, mesh);

      // Contact Shadow
      const shadowMesh = new THREE.Mesh(shadowGeom, shadowMat);
      shadowMesh.rotation.x = -Math.PI / 2;
      shadowMesh.position.set(m.x, m.y - PhysicsEngine.MARBLE_RADIUS + 0.02, m.z);
      this.scene.add(shadowMesh);
      this.marbleShadows.set(m.id, shadowMesh);
    });
  }

  // --- GAME LOOP & LIFECYCLE ---

  private startLoop() {
    let lastTime = performance.now();

    const animate = (currentTime: number) => {
      this.animationFrameId = requestAnimationFrame(animate);

      const dt = Math.min((currentTime - lastTime) / 1000, 0.1) * (this.isPaused ? 0 : this.speedMultiplier);
      lastTime = currentTime;

      if (!this.isPaused && dt > 0) {
        this.update(dt);
      }

      this.renderer.render(this.scene, this.camera);
    };

    this.animationFrameId = requestAnimationFrame(animate);
  }

  private update(dt: number) {
    if (!this.currentLevel) return;

    this.phaseTimer -= dt;

    // 1. STATE MACHINE TRANSITIONS
    switch (this.phase) {
      case 'INTRO': {
        if (this.phaseTimer <= 0) {
          this.setPhase('COUNTDOWN');
          this.phaseTimer = 3.2; // 3, 2, 1, GO
          sound.playCountdownBeep(false);
          this.callbacks.onCountdownTick('3');
        }
        break;
      }

      case 'COUNTDOWN': {
        if (this.phaseTimer > 2.2) {
          this.callbacks.onCountdownTick('3');
        } else if (this.phaseTimer > 1.2) {
          if (this.phaseTimer <= 2.2 && this.phaseTimer > 2.15) sound.playCountdownBeep(false);
          this.callbacks.onCountdownTick('2');
        } else if (this.phaseTimer > 0.2) {
          if (this.phaseTimer <= 1.2 && this.phaseTimer > 1.15) sound.playCountdownBeep(false);
          this.callbacks.onCountdownTick('1');
        } else if (this.phaseTimer <= 0.2 && this.phaseTimer > 0.0) {
          if (this.phaseTimer <= 0.2 && this.phaseTimer > 0.15) sound.playCountdownBeep(true);
          this.callbacks.onCountdownTick('GO!');
        } else {
          this.setPhase('RACING');
          this.callbacks.onCountdownTick('');
        }
        break;
      }

      case 'RACING': {
        this.raceTime += dt;
        this.callbacks.onTimerTick(this.raceTime);

        // Check Winner
        const finishedMarble = this.marbles.find((m) => m.isFinished);
        if (finishedMarble && !this.winnerMarbleId) {
          this.winnerMarbleId = finishedMarble.id;
          const winnerConfig = this.countriesMap.get(finishedMarble.id)!;

          sound.playWinnerFanfare();
          this.particleManager.triggerWinnerConfetti();
          this.callbacks.onWinnerDeclared(winnerConfig, this.raceTime, this.currentLevelNumber);
          this.setPhase('WINNER');
          this.phaseTimer = 4.5; // Celebration duration
        }

        // Check All Eliminated
        const activeCount = this.marbles.filter((m) => !m.isEliminated).length;
        if (activeCount === 0) {
          this.setPhase('ALL_ELIMINATED');
          this.phaseTimer = 2.5;
        }
        break;
      }

      case 'WINNER': {
        if (this.phaseTimer <= 0) {
          this.setPhase('TRANSITION');
          this.phaseTimer = 1.0;
        }
        break;
      }

      case 'ALL_ELIMINATED': {
        if (this.phaseTimer <= 0) {
          // Restart same level with fresh layout
          this.startLevel(this.currentLevelNumber);
        }
        break;
      }

      case 'TRANSITION': {
        if (this.phaseTimer <= 0) {
          // Progress to Next Infinite Level
          this.startLevel(this.currentLevelNumber + 1);
        }
        break;
      }
    }

    // 2. RUN PHYSICS SIMULATION
    const isRacing = this.phase === 'RACING' || this.phase === 'WINNER';
    PhysicsEngine.stepSimulation(
      this.marbles,
      this.countriesMap,
      this.currentLevel,
      dt,
      this.raceTime,
      isRacing,
      (rx, ry, rz) => {
        this.particleManager.spawnGoldenBurst(rx, ry, rz);
      }
    );

    // 3. UPDATE 3D MARBLE MESHES & SHADOWS
    this.marbles.forEach((m) => {
      const mesh = this.marbleMeshes.get(m.id);
      const shadow = this.marbleShadows.get(m.id);

      if (mesh) {
        mesh.position.set(m.x, m.y, m.z);
        mesh.rotation.x = m.rx;
        mesh.rotation.z = m.rz;

        if (m.isEliminated) {
          mesh.scale.setScalar(Math.max(0, mesh.scale.x - dt * 2.0));
        }

        // Dust particle trail when grounded and moving fast
        if (m.grounded && m.speed > 5.0) {
          this.particleManager.spawnDust(m.x, m.y, m.z);
        }
      }

      if (shadow) {
        shadow.position.set(m.x, m.y - PhysicsEngine.MARBLE_RADIUS + 0.02, m.z);
        shadow.visible = !m.isEliminated && m.grounded;
      }
    });

    // 4. ANIMATE DYNAMIC OBSTACLES
    this.animateObstacles(dt);

    // 5. UPDATE PARTICLES & CAMERA
    this.particleManager.update(dt);
    this.cameraController.update(
      this.marbles,
      dt,
      this.phase === 'WINNER',
      this.winnerMarbleId
    );

    // 6. UPDATE BROADCAST HUD
    this.callbacks.onLeaderboardUpdate([...this.marbles]);
  }

  private animateObstacles(dt: number) {
    if (!this.currentLevel) return;

    this.currentLevel.segments.forEach((seg) => {
      seg.obstacles.forEach((obs) => {
        const obj = this.obstacleMeshes.get(obs.id);
        if (!obj) return;

        switch (obs.type) {
          case 'ROTATING_BAR': {
            const barMesh = obj.getObjectByName('rotating_bar_mesh');
            if (barMesh) {
              barMesh.rotation.y += (obs.speed || 2.0) * dt;
            }
            break;
          }

          case 'MOVING_PLATFORM': {
            const offset = Math.sin(this.raceTime * (obs.speed || 1.5)) * (obs.range || 2.0);
            if (obs.axis === 'y') {
              obj.position.y = obs.y + offset;
            } else if (obs.axis === 'z') {
              obj.position.z = obs.z + offset;
            }
            break;
          }

          case 'PENDULUM': {
            const penAngle = Math.sin(this.raceTime * (obs.speed || 2.5)) * (obs.range ? obs.range * 0.15 : 0.6);
            obj.rotation.x = penAngle;
            break;
          }
        }
      });
    });
  }

  // --- CONTROLS API ---

  public setPaused(paused: boolean) {
    this.isPaused = paused;
  }

  public getPaused(): boolean {
    return this.isPaused;
  }

  public setSpeed(speed: number) {
    this.speedMultiplier = speed;
  }

  public getSpeed(): number {
    return this.speedMultiplier;
  }

  public setCameraMode(mode: CameraMode) {
    this.cameraController.setMode(mode);
  }

  public getCameraMode(): CameraMode {
    return this.cameraController.getMode();
  }

  public skipToNextLevel() {
    this.startLevel(this.currentLevelNumber + 1);
  }

  public restartCurrentLevel() {
    this.startLevel(this.currentLevelNumber);
  }

  private onResize = () => {
    if (!this.container) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  public destroy() {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
    }
    window.removeEventListener('resize', this.onResize);
    this.cleanupCurrentLevel();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
    }
    sound.stopMusic();
  }
}
