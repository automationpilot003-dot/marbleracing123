import { CountryBallConfig, LevelInfo, Marble3DState, ObstacleDef, TrackSegment } from '../types';
import { sound } from '../audio/soundEngine';

export class PhysicsEngine {
  public static readonly MARBLE_RADIUS = 0.5;
  public static readonly GRAVITY = 32.0;

  /**
   * Initializes initial states for all 15 marbles at starting grid
   */
  public static initMarbles(
    countries: CountryBallConfig[],
    startPlatform: TrackSegment,
    favoredCountryId?: string
  ): Marble3DState[] {
    // Shuffle starting grid order (3 rows x 5 columns)
    const shuffled = [...countries].sort(() => Math.random() - 0.5);

    const states: Marble3DState[] = [];
    const rows = 3;
    const cols = 5;
    const startX = startPlatform.startX + 4.0;
    const startY = startPlatform.startY + this.MARBLE_RADIUS + 0.1;

    shuffled.forEach((country, index) => {
      const row = Math.floor(index / cols); // 0, 1, 2
      const col = index % cols; // 0, 1, 2, 3, 4

      const x = startX + row * 2.2 + (Math.random() - 0.5) * 0.4;
      const z = (col - 2) * 1.5 + (Math.random() - 0.5) * 0.3;
      const isFavored = country.id === favoredCountryId;

      states.push({
        id: country.id,
        x,
        y: startY,
        z,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        progress: 0,
        rank: index + 1,
        isEliminated: false,
        isFinished: false,
        finishTime: null,
        finishRank: null,
        eliminatedTime: null,
        speed: 0,
        grounded: true,
        stuckTime: 0,
        isFavored,
        rescuesCount: 0,
      });
    });

    return states;
  }

  /**
   * Main Physics Tick (Fixed or Delta Time)
   */
  public static stepSimulation(
    marbles: Marble3DState[],
    countries: Map<string, CountryBallConfig>,
    level: LevelInfo,
    dt: number,
    time: number,
    isRacing: boolean,
    onRescue?: (x: number, y: number, z: number) => void
  ) {
    const radius = this.MARBLE_RADIUS;
    const finishX = level.totalLength - 18;
    const activeMarbles = marbles.filter((m) => !m.isEliminated);
    const activeCount = activeMarbles.length;

    for (let i = 0; i < marbles.length; i++) {
      const m = marbles[i];
      if (m.isEliminated) continue;

      const cfg = countries.get(m.id);
      const personality = cfg?.personality || {
        speedMultiplier: 1.0,
        accelMultiplier: 1.0,
        bounceFactor: 0.5,
        weightMultiplier: 1.0,
        agility: 1.0,
        stability: 1.0,
      };

      const isFavoredOrLastSurvivor = m.isFavored || (activeCount === 1 && !m.isFinished);

      // 1. AUTONOMOUS AI FORWARD PROPULSION
      if (isRacing && !m.isFinished) {
        const speedBonus = isFavoredOrLastSurvivor ? 1.15 : 1.0;
        const accelBonus = isFavoredOrLastSurvivor ? 1.25 : 1.0;
        const targetForwardSpeed = 12.5 * personality.speedMultiplier * speedBonus;
        const forwardForce = 18.0 * personality.accelMultiplier * accelBonus;

        // Forward propulsion
        if (m.vx < targetForwardSpeed) {
          m.vx += forwardForce * dt;
        }

        // Lateral steering (Stay centered on track, avoid falling)
        const centerPullStrength = isFavoredOrLastSurvivor ? 4.2 : 1.8;
        const centerPull = -m.z * centerPullStrength * personality.agility;
        m.vz += centerPull * dt;

        // AI Micro-adjustments (random slight lane wandering)
        m.vz += (Math.sin(time * 3 + i * 2) * (isFavoredOrLastSurvivor ? 0.35 : 0.8)) * dt;

        // Anti-stuck recovery (rapid boost for favored / last survivor)
        const stuckThreshold = isFavoredOrLastSurvivor ? 0.35 : 0.8;
        if (Math.abs(m.vx) < 1.2 && Math.abs(m.vy) < 1.2) {
          m.stuckTime += dt;
          if (m.stuckTime > stuckThreshold) {
            m.vx += isFavoredOrLastSurvivor ? 11.0 : 7.0;
            m.vy += isFavoredOrLastSurvivor ? 8.0 : 6.5;
            m.stuckTime = 0;
          }
        } else {
          m.stuckTime = Math.max(0, m.stuckTime - dt * 2);
        }
      }

      // 2. APPLY GRAVITY & DAMPING
      m.vy -= this.GRAVITY * dt;
      m.vx *= Math.pow(0.992, dt * 60);
      m.vz *= Math.pow(isFavoredOrLastSurvivor ? 0.96 : 0.985, dt * 60);

      // 3. INTEGRATE POSITION
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.z += m.vz * dt;

      // 4. INTEGRATE ROLLING ROTATION (Sphere roll)
      m.rz -= (m.vx / radius) * dt;
      m.rx += (m.vz / radius) * dt;

      m.speed = Math.sqrt(m.vx * m.vx + m.vy * m.vy + m.vz * m.vz);
      m.grounded = false;

      // 5. TRACK & SEGMENT COLLISIONS
      this.resolveTrackCollisions(m, level.segments, personality.bounceFactor);

      // 6. DYNAMIC OBSTACLES COLLISIONS
      for (const seg of level.segments) {
        for (const obs of seg.obstacles) {
          this.resolveObstacleCollision(m, obs, time, personality.bounceFactor);
        }
      }

      // 7. FINISH LINE TRIGGER
      if (m.x >= finishX && !m.isFinished && !m.isEliminated) {
        m.isFinished = true;
        m.finishTime = time;
        // Slow down smoothly after finish
        m.vx *= 0.6;
      }

      // 8. GUARDIAN FALL RESCUE FOR FAVORED / SOLE SURVIVOR MARBLES
      // Guarantees every round has at least one winner and never eliminates everyone
      if (isFavoredOrLastSurvivor && !m.isFinished && isRacing) {
        const isOffTrack = m.y < -3.5 || Math.abs(m.z) > 5.5;
        if (isOffTrack) {
          // Find nearest valid segment at or ahead of current X
          let targetSeg = level.segments.find(
            (seg) => m.x >= seg.startX - 3.0 && m.x <= seg.endX + 3.0
          );
          if (!targetSeg) {
            targetSeg =
              level.segments.find((seg) => seg.startX >= m.x) ||
              level.segments[level.segments.length - 1];
          }

          // Safely place on segment centerline with forward speed
          m.x = Math.max(m.x, targetSeg.startX + 2.5);
          m.y = targetSeg.startY + 1.8;
          m.z = 0;
          m.vx = Math.max(m.vx, 10.0);
          m.vy = 4.0;
          m.vz = 0;
          m.rescuesCount = (m.rescuesCount || 0) + 1;

          sound.playRescueChime();
          if (onRescue) {
            onRescue(m.x, m.y, m.z);
          }
        }
      }

      // 9. ELIMINATION CHECK FOR NON-FAVORED MARBLES
      if (m.y < -12.0 && !m.isEliminated && !m.isFinished) {
        // If there are other active marbles, eliminate this marble
        if (!isFavoredOrLastSurvivor) {
          m.isEliminated = true;
          m.eliminatedTime = time;
          sound.playElimination();
        } else {
          // Fail-safe rescue to prevent elimination
          m.x = Math.max(m.x, 6.0);
          m.y = 3.0;
          m.z = 0;
          m.vx = 11.0;
          m.vy = 5.0;
          m.vz = 0;
          m.rescuesCount = (m.rescuesCount || 0) + 1;
          sound.playRescueChime();
          if (onRescue) {
            onRescue(m.x, m.y, m.z);
          }
        }
      }

      // 10. PROGRESS CALCULATION (0.0 to 1.0)
      m.progress = Math.min(Math.max((m.x - 4.0) / (finishX - 4.0), 0.0), 1.0);
    }

    // 11. MARBLE-TO-MARBLE COLLISIONS
    for (let i = 0; i < marbles.length; i++) {
      for (let j = i + 1; j < marbles.length; j++) {
        const m1 = marbles[i];
        const m2 = marbles[j];
        if (m1.isEliminated || m2.isEliminated) continue;

        this.resolveMarbleMarbleCollision(m1, m2, countries);
      }
    }

    // 12. UPDATE REAL-TIME RANKINGS
    this.updateRankings(marbles);
  }

  /**
   * Resolves collision with static and slope track segments
   */
  private static resolveTrackCollisions(
    m: Marble3DState,
    segments: TrackSegment[],
    bounceFactor: number
  ) {
    const r = this.MARBLE_RADIUS;

    for (const seg of segments) {
      if (m.x + r < seg.startX || m.x - r > seg.endX) continue;

      const halfWidth = seg.width / 2;
      // Check lateral track boundary
      if (Math.abs(m.z) > halfWidth + r) {
        continue; // Off the side
      }

      // If segment is a slope ramp
      if (seg.type === 'SLOPE_RAMP') {
        const t = Math.min(Math.max((m.x - seg.startX) / (seg.endX - seg.startX), 0), 1);
        const rampY = seg.startY + t * (seg.endY - seg.startY);

        if (m.y - r <= rampY && m.y + r >= rampY - 1.0 && Math.abs(m.z) <= halfWidth) {
          m.y = rampY + r;
          if (m.vy < 0) {
            m.vy = 0;
            m.grounded = true;
          }
          // Add ramp boost
          m.vx += 3.0 * (1 / 60);
          continue;
        }
      }

      // Regular flat platform top
      const platTop = seg.startY;
      if (m.y - r <= platTop && m.y + r >= platTop - 1.2 && Math.abs(m.z) <= halfWidth) {
        m.y = platTop + r;
        if (m.vy < 0) {
          if (Math.abs(m.vy) > 3.0) {
            m.vy = -m.vy * bounceFactor * 0.4;
            sound.playCollision(Math.min(Math.abs(m.vy) / 10, 0.7));
          } else {
            m.vy = 0;
          }
          m.grounded = true;
        }
      }
    }
  }

  /**
   * Resolves collision with dynamic obstacles
   */
  private static resolveObstacleCollision(
    m: Marble3DState,
    obs: ObstacleDef,
    time: number,
    bounceFactor: number
  ) {
    const r = this.MARBLE_RADIUS;

    switch (obs.type) {
      case 'ROTATING_BAR': {
        // Rotating horizontal bar
        const angle = time * (obs.speed || 2.0);
        const barHalfW = obs.width / 2;
        const barHalfH = obs.height / 2;

        const dx = m.x - obs.x;
        const dy = m.y - obs.y;
        const dz = m.z - obs.z;

        // Transform into bar local coords rotated around Y
        const localX = dx * Math.cos(-angle) - dz * Math.sin(-angle);
        const localZ = dx * Math.sin(-angle) + dz * Math.cos(-angle);

        if (
          Math.abs(localX) < barHalfW + r &&
          Math.abs(localZ) < obs.depth / 2 + r &&
          Math.abs(dy) < barHalfH + r
        ) {
          // Collision with spinning bar! Bat the marble away
          const tangentialSpeed = (obs.speed || 2.0) * localX * 1.5;
          m.vx += Math.cos(angle + Math.PI / 2) * tangentialSpeed * 0.4 + 4.0;
          m.vz += Math.sin(angle + Math.PI / 2) * tangentialSpeed * 0.4;
          m.vy += 4.0;
          sound.playCollision(0.85);
        }
        break;
      }

      case 'BOUNCE_PAD': {
        const dx = m.x - obs.x;
        const dz = m.z - obs.z;
        const padRadius = obs.width / 2;

        if (
          Math.sqrt(dx * dx + dz * dz) < padRadius + r &&
          m.y - r <= obs.y + 0.2 &&
          m.y >= obs.y - 0.5
        ) {
          // BOING! Super launch
          m.vy = 22.0 * (1.0 + bounceFactor * 0.3);
          m.vx += 5.0;
          sound.playBounce();
        }
        break;
      }

      case 'MOVING_PLATFORM': {
        const offset = Math.sin(time * (obs.speed || 1.5)) * (obs.range || 2.0);
        const platY = obs.axis === 'y' ? obs.y + offset : obs.y;
        const platZ = obs.axis === 'z' ? obs.z + offset : obs.z;

        const halfX = obs.width / 2;
        const halfZ = obs.depth / 2;

        if (
          Math.abs(m.x - obs.x) <= halfX + r &&
          Math.abs(m.z - platZ) <= halfZ + r &&
          m.y - r <= platY &&
          m.y + r >= platY - 1.0
        ) {
          m.y = platY + r;
          if (m.vy < 0) {
            m.vy = 0;
            m.grounded = true;
          }
          // Transmit moving platform velocity
          if (obs.axis === 'z') {
            const vPlatZ = Math.cos(time * (obs.speed || 1.5)) * (obs.range || 2.0) * (obs.speed || 1.5);
            m.vz += vPlatZ * 0.2;
          }
        }
        break;
      }

      case 'PENDULUM': {
        const penAngle = Math.sin(time * (obs.speed || 2.5)) * (obs.range ? obs.range * 0.15 : 0.6);
        const penLength = 4.0;
        const ballZ = obs.z + Math.sin(penAngle) * penLength;
        const ballY = obs.y - Math.cos(penAngle) * penLength;

        const dx = m.x - obs.x;
        const dy = m.y - ballY;
        const dz = m.z - ballZ;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

        if (dist < obs.width / 2 + r) {
          const force = 9.0;
          m.vx += dx * force + 2.0;
          m.vz += dz * force;
          m.vy += 5.0;
          sound.playCollision(0.9);
        }
        break;
      }
    }
  }

  /**
   * Elastic collision between two Countryball marbles
   */
  private static resolveMarbleMarbleCollision(
    m1: Marble3DState,
    m2: Marble3DState,
    countries: Map<string, CountryBallConfig>
  ) {
    const dx = m2.x - m1.x;
    const dy = m2.y - m1.y;
    const dz = m2.z - m1.z;
    const distSq = dx * dx + dy * dy + dz * dz;
    const minDist = this.MARBLE_RADIUS * 2;

    if (distSq < minDist * minDist && distSq > 0.0001) {
      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const ny = dy / dist;
      const nz = dz / dist;

      // Separate spheres
      const overlap = (minDist - dist) * 0.5;
      m1.x -= nx * overlap;
      m1.y -= ny * overlap;
      m1.z -= nz * overlap;

      m2.x += nx * overlap;
      m2.y += ny * overlap;
      m2.z += nz * overlap;

      // Relative velocity
      const rvx = m2.vx - m1.vx;
      const rvy = m2.vy - m1.vy;
      const rvz = m2.vz - m1.vz;

      const velAlongNormal = rvx * nx + rvy * ny + rvz * nz;
      if (velAlongNormal > 0) return; // Moving apart

      const w1 = countries.get(m1.id)?.personality.weightMultiplier || 1.0;
      const w2 = countries.get(m2.id)?.personality.weightMultiplier || 1.0;
      const totalMass = w1 + w2;

      const restitution = 0.55;
      const impulse = (-(1 + restitution) * velAlongNormal) / totalMass;

      m1.vx -= (impulse * w2 * nx);
      m1.vy -= (impulse * w2 * ny);
      m1.vz -= (impulse * w2 * nz);

      m2.vx += (impulse * w1 * nx);
      m2.vy += (impulse * w1 * ny);
      m2.vz += (impulse * w1 * nz);

      if (Math.abs(velAlongNormal) > 1.5) {
        sound.playCollision(Math.min(Math.abs(velAlongNormal) / 8, 0.8));
      }
    }
  }

  /**
   * Computes dynamic rankings based on progress, finished status, and elimination
   */
  private static updateRankings(marbles: Marble3DState[]) {
    const sorted = [...marbles].sort((a, b) => {
      // 1. Finished marbles take top rank by finish time
      if (a.isFinished && b.isFinished) {
        return (a.finishTime || 0) - (b.finishTime || 0);
      }
      if (a.isFinished) return -1;
      if (b.isFinished) return 1;

      // 2. Active marbles sorted by X progress
      if (!a.isEliminated && !b.isEliminated) {
        return b.x - a.x;
      }

      // 3. Active marbles beat eliminated marbles
      if (!a.isEliminated && b.isEliminated) return -1;
      if (a.isEliminated && !b.isEliminated) return 1;

      // 4. Both eliminated: sorted by elimination time / furthest distance reached
      return b.x - a.x;
    });

    sorted.forEach((m, idx) => {
      m.rank = idx + 1;
    });
  }
}
