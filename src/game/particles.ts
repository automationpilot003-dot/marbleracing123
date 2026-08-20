import * as THREE from 'three';
import confetti from 'canvas-confetti';

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  rotSpeed: number;
}

export class ParticleManager {
  private scene: THREE.Scene;
  private particles: Particle[] = [];
  private pool: THREE.Mesh[] = [];
  private sparkMaterial: THREE.MeshBasicMaterial;
  private dustMaterial: THREE.MeshBasicMaterial;
  private sparkGeometry: THREE.SphereGeometry;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.sparkGeometry = new THREE.SphereGeometry(0.12, 6, 6);
    this.sparkMaterial = new THREE.MeshBasicMaterial({ color: 0xffdd44 });
    this.dustMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.6,
    });
  }

  public spawnSparks(x: number, y: number, z: number, count: number = 6) {
    for (let i = 0; i < count; i++) {
      const mesh = this.getMesh(this.sparkMaterial);
      mesh.position.set(x, y, z);
      mesh.scale.set(1, 1, 1);
      this.scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const speed = 2.0 + Math.random() * 4.0;

      this.particles.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: 2.0 + Math.random() * 3.0,
        vz: Math.sin(angle) * speed,
        life: 0.4 + Math.random() * 0.3,
        maxLife: 0.7,
        rotSpeed: Math.random() * 5,
      });
    }
  }

  public spawnGoldenBurst(x: number, y: number, z: number, count: number = 14) {
    for (let i = 0; i < count; i++) {
      const mesh = this.getMesh(this.sparkMaterial);
      mesh.position.set(x, y, z);
      mesh.scale.set(1.4, 1.4, 1.4);
      this.scene.add(mesh);

      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const speed = 3.5 + Math.random() * 3.5;

      this.particles.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: 3.0 + Math.random() * 4.0,
        vz: Math.sin(angle) * speed,
        life: 0.6 + Math.random() * 0.4,
        maxLife: 1.0,
        rotSpeed: Math.random() * 8,
      });
    }
  }

  public spawnDust(x: number, y: number, z: number) {
    if (Math.random() > 0.35) return;
    const mesh = this.getMesh(this.dustMaterial);
    mesh.position.set(x + (Math.random() - 0.5) * 0.3, y - 0.35, z + (Math.random() - 0.5) * 0.3);
    mesh.scale.set(0.6, 0.6, 0.6);
    this.scene.add(mesh);

    this.particles.push({
      mesh,
      vx: (Math.random() - 0.5) * 0.8,
      vy: 0.8 + Math.random() * 0.8,
      vz: (Math.random() - 0.5) * 0.8,
      life: 0.35,
      maxLife: 0.35,
      rotSpeed: 0,
    });
  }

  public triggerWinnerConfetti() {
    try {
      confetti({
        particleCount: 140,
        spread: 90,
        origin: { y: 0.6 },
        colors: ['#22c55e', '#eab308', '#3b82f6', '#ef4444', '#a855f7', '#ec4899', '#f97316'],
      });
      setTimeout(() => {
        confetti({
          particleCount: 80,
          angle: 60,
          spread: 70,
          origin: { x: 0.1, y: 0.7 },
        });
        confetti({
          particleCount: 80,
          angle: 120,
          spread: 70,
          origin: { x: 0.9, y: 0.7 },
        });
      }, 350);
    } catch {
      // Fallback
    }
  }

  private getMesh(material: THREE.Material): THREE.Mesh {
    if (this.pool.length > 0) {
      const mesh = this.pool.pop()!;
      mesh.material = material;
      return mesh;
    }
    return new THREE.Mesh(this.sparkGeometry, material);
  }

  public update(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;

      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.pool.push(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }

      p.vy -= 9.8 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;

      const progress = p.life / p.maxLife;
      p.mesh.scale.setScalar(progress);
    }
  }

  public dispose() {
    this.particles.forEach((p) => this.scene.remove(p.mesh));
    this.particles = [];
    this.pool.forEach((m) => {
      m.geometry.dispose();
    });
    this.pool = [];
  }
}
