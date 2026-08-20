import * as THREE from 'three';
import { CameraMode, Marble3DState } from '../types';

export class CameraController {
  private camera: THREE.PerspectiveCamera;
  private currentMode: CameraMode = 'BROADCAST';
  private targetPos = new THREE.Vector3();
  private targetLookAt = new THREE.Vector3();
  private currentLookAt = new THREE.Vector3();

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;
    this.camera.position.set(0, 8, 16);
    this.currentLookAt.set(8, 2, 0);
  }

  public setMode(mode: CameraMode) {
    this.currentMode = mode;
  }

  public getMode(): CameraMode {
    return this.currentMode;
  }

  public update(
    marbles: Marble3DState[],
    dt: number,
    isWinnerPhase: boolean,
    winnerMarbleId: string | null
  ) {
    // 1. Determine focal point
    let leader = marbles.find((m) => m.rank === 1);
    if (!leader || leader.isEliminated) {
      leader = marbles.find((m) => !m.isEliminated) || marbles[0];
    }

    if (isWinnerPhase && winnerMarbleId) {
      const winner = marbles.find((m) => m.id === winnerMarbleId);
      if (winner) leader = winner;
    }

    if (!leader) return;

    // Calculate bounding box / spread of top 5 active marbles
    const activeMarbles = marbles.filter((m) => !m.isEliminated);
    let avgX = leader.x;
    let avgY = leader.y;
    let spread = 4.0;

    if (activeMarbles.length > 0) {
      const topCount = Math.min(activeMarbles.length, 5);
      const topMarbles = activeMarbles.slice(0, topCount);
      avgX = topMarbles.reduce((acc, m) => acc + m.x, 0) / topCount;
      avgY = topMarbles.reduce((acc, m) => acc + m.y, 0) / topCount;

      const minX = Math.min(...topMarbles.map((m) => m.x));
      const maxX = Math.max(...topMarbles.map((m) => m.x));
      spread = Math.max(maxX - minX, 4.0);
    }

    switch (this.currentMode) {
      case 'BROADCAST': {
        // TV Broadcast Side-Oblique View
        // Smoothly framed ahead of leader
        const offsetX = 3.0;
        const offsetY = 6.5 + Math.min(spread * 0.15, 3.5);
        const offsetZ = 13.5 + Math.min(spread * 0.35, 6.0);

        this.targetPos.set(avgX + offsetX, avgY + offsetY, offsetZ);
        this.targetLookAt.set(avgX + 4.0, avgY + 0.8, 0);

        if (isWinnerPhase) {
          // Cinematic winner focus
          this.targetPos.set(leader.x - 2.5, leader.y + 2.5, 6.0);
          this.targetLookAt.set(leader.x, leader.y + 0.5, leader.z);
        }
        break;
      }

      case 'CHASE_LEAD': {
        // Chase behind leading marble
        this.targetPos.set(leader.x - 6.5, leader.y + 3.8, leader.z);
        this.targetLookAt.set(leader.x + 8.0, leader.y + 0.5, leader.z);
        break;
      }

      case 'TOP_DOWN': {
        // Tactical Top-Down View
        this.targetPos.set(avgX + 4.0, avgY + 22.0, 0.1);
        this.targetLookAt.set(avgX + 4.0, avgY, 0);
        break;
      }

      case 'ORBIT': {
        // Isometric Orbit
        this.targetPos.set(leader.x + 8.0, leader.y + 10.0, 10.0);
        this.targetLookAt.set(leader.x, leader.y, leader.z);
        break;
      }
    }

    // Smooth Lerp for Broadcast Camera feel
    const lerpSpeed = isWinnerPhase ? 4.5 * dt : 3.8 * dt;
    this.camera.position.lerp(this.targetPos, Math.min(lerpSpeed, 0.2));
    this.currentLookAt.lerp(this.targetLookAt, Math.min(lerpSpeed * 1.2, 0.25));
    this.camera.lookAt(this.currentLookAt);
  }
}
