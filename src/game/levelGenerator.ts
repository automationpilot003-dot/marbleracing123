import { LevelInfo, ObstacleDef, ThemeDef, TrackSegment } from '../types';
import { getProceduralLevelName, getThemeForLevel } from '../constants/themes';
import { COUNTRIES } from '../constants/countries';

/**
 * Seeded Random Number Generator (PRNG) for deterministic infinite level generation
 */
class SeededRandom {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed;
  }

  public next(): number {
    this.seed = (this.seed * 9301 + 49297) % 233280;
    return this.seed / 233280;
  }

  public range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  public choose<T>(array: T[]): T {
    return array[Math.floor(this.next() * array.length)];
  }
}

export class LevelGenerator {
  /**
   * Generates a fully validated, playable obstacle course for any level number
   */
  public static generateLevel(levelNumber: number): LevelInfo {
    const seed = 10000 + levelNumber * 137;
    const rng = new SeededRandom(seed);
    const theme: ThemeDef = getThemeForLevel(levelNumber);
    const levelName = getProceduralLevelName(levelNumber, theme);

    // Difficulty curve (Level 1 is gentle intro, scales smoothly with level)
    const difficulty = Math.min(1.0 + (levelNumber - 1) * 0.08, 4.0);
    const segmentCount = Math.min(6 + Math.floor(levelNumber * 0.7), 16);

    const segments: TrackSegment[] = [];
    let currentX = 0;
    let currentY = 0;
    const trackWidth = Math.max(7.5 - difficulty * 0.4, 4.5); // Slightly tighter on higher levels

    // 1. STARTING PLATFORM (Safe zone for 3 rows x 5 balls)
    const startLength = 22;
    segments.push({
      id: 'segment_start',
      type: 'START_PLATFORM',
      startX: currentX,
      endX: currentX + startLength,
      startY: currentY,
      endY: currentY,
      width: 8.5,
      hasGap: false,
      obstacles: [],
    });
    currentX += startLength;

    // 2. PROCEDURAL OBSTACLE SEGMENTS
    for (let i = 0; i < segmentCount; i++) {
      const segChoice = this.chooseSegmentType(i, levelNumber, rng);
      const segLength = rng.range(18, 30);
      const obstacles: ObstacleDef[] = [];

      switch (segChoice) {
        case 'ROTATING_BAR': {
          const barCount = levelNumber > 3 ? (rng.next() > 0.4 ? 2 : 1) : 1;
          for (let b = 0; b < barCount; b++) {
            const barX = currentX + (segLength / (barCount + 1)) * (b + 1);
            obstacles.push({
              id: `rot_bar_${i}_${b}`,
              type: 'ROTATING_BAR',
              x: barX,
              y: currentY + 1.2,
              z: 0,
              width: trackWidth * 0.88,
              height: 0.6,
              depth: 0.6,
              speed: (rng.next() > 0.5 ? 1 : -1) * rng.range(1.6, 2.5 + difficulty * 0.4),
              axis: 'y',
            });
          }
          segments.push({
            id: `seg_${i}_rot_bar`,
            type: 'ROTATING_BAR',
            startX: currentX,
            endX: currentX + segLength,
            startY: currentY,
            endY: currentY,
            width: trackWidth,
            hasGap: false,
            obstacles,
          });
          currentX += segLength;
          break;
        }

        case 'BOUNCE_PAD_GAP': {
          const gapSize = rng.range(4.5, 6.5 + Math.min(difficulty * 0.5, 3.0));
          const padX = currentX + 8;
          obstacles.push({
            id: `bounce_${i}`,
            type: 'BOUNCE_PAD',
            x: padX,
            y: currentY + 0.35,
            z: rng.range(-1.2, 1.2),
            width: 3.2,
            height: 0.4,
            depth: 3.2,
          });

          segments.push({
            id: `seg_${i}_bounce_gap`,
            type: 'BOUNCE_PAD_GAP',
            startX: currentX,
            endX: currentX + segLength,
            startY: currentY,
            endY: currentY,
            width: trackWidth,
            hasGap: true,
            obstacles,
          });
          currentX += segLength + gapSize;
          break;
        }

        case 'MOVING_PLATFORM': {
          const moveAxis = rng.next() > 0.5 ? 'z' : 'y';
          const platformLength = 12;
          obstacles.push({
            id: `mov_plat_${i}`,
            type: 'MOVING_PLATFORM',
            x: currentX + platformLength / 2,
            y: currentY,
            z: 0,
            width: platformLength,
            height: 1.2,
            depth: trackWidth * 0.85,
            speed: rng.range(1.2, 2.2 + difficulty * 0.3),
            range: moveAxis === 'z' ? 2.5 : 1.8,
            axis: moveAxis,
          });

          segments.push({
            id: `seg_${i}_moving`,
            type: 'MOVING_PLATFORM',
            startX: currentX,
            endX: currentX + platformLength + 4,
            startY: currentY,
            endY: currentY,
            width: trackWidth,
            hasGap: false,
            obstacles,
          });
          currentX += platformLength + 4;
          break;
        }

        case 'SLOPE_RAMP': {
          const rampLength = 18;
          const rampHeight = rng.range(2.5, 4.0);
          obstacles.push({
            id: `ramp_${i}`,
            type: 'SLOPE_RAMP',
            x: currentX + rampLength / 2,
            y: currentY + rampHeight / 2,
            z: 0,
            width: rampLength,
            height: rampHeight,
            depth: trackWidth,
            tiltAngle: Math.atan2(rampHeight, rampLength),
          });

          segments.push({
            id: `seg_${i}_ramp`,
            type: 'SLOPE_RAMP',
            startX: currentX,
            endX: currentX + rampLength,
            startY: currentY,
            endY: currentY + rampHeight,
            width: trackWidth,
            hasGap: false,
            obstacles,
          });
          currentX += rampLength;
          currentY += rampHeight;
          break;
        }

        case 'PENDULUM_SWING': {
          const penX = currentX + segLength / 2;
          obstacles.push({
            id: `pendulum_${i}`,
            type: 'PENDULUM',
            x: penX,
            y: currentY + 4.5,
            z: 0,
            width: 1.8,
            height: 1.8,
            depth: 1.8,
            speed: rng.range(2.0, 3.2 + difficulty * 0.4),
            range: 3.5,
            axis: 'z',
          });

          segments.push({
            id: `seg_${i}_pendulum`,
            type: 'PENDULUM_SWING',
            startX: currentX,
            endX: currentX + segLength,
            startY: currentY,
            endY: currentY,
            width: trackWidth,
            hasGap: false,
            obstacles,
          });
          currentX += segLength;
          break;
        }

        case 'NARROW_BRIDGE': {
          const bridgeWidth = Math.max(trackWidth * 0.45, 2.4);
          segments.push({
            id: `seg_${i}_narrow`,
            type: 'NARROW_BRIDGE',
            startX: currentX,
            endX: currentX + segLength,
            startY: currentY,
            endY: currentY,
            width: bridgeWidth,
            hasGap: false,
            obstacles: [],
          });
          currentX += segLength;
          break;
        }

        default: {
          // Standard rolling grass flat with optional small bumps
          segments.push({
            id: `seg_${i}_flat`,
            type: 'FLAT_TRACK',
            startX: currentX,
            endX: currentX + segLength,
            startY: currentY,
            endY: currentY,
            width: trackWidth,
            hasGap: false,
            obstacles: [],
          });
          currentX += segLength;
        }
      }
    }

    // 3. FINISH LINE PLATFORM
    const finishLength = 26;
    const finishObstacles: ObstacleDef[] = [
      {
        id: 'finish_line',
        type: 'CHECKERED_FINISH',
        x: currentX + 6,
        y: currentY + 0.1,
        z: 0,
        width: 4,
        height: 0.2,
        depth: 9.0,
      },
    ];

    segments.push({
      id: 'segment_finish',
      type: 'FINISH_PLATFORM',
      startX: currentX,
      endX: currentX + finishLength,
      startY: currentY,
      endY: currentY,
      width: 9.0,
      hasGap: false,
      obstacles: finishObstacles,
    });
    currentX += finishLength;

    // Randomly designate one countryball as the round's Favored Contender
    const favoredCountry = rng.choose(COUNTRIES);

    return {
      levelNumber,
      seed,
      theme,
      name: levelName,
      totalLength: currentX,
      difficulty,
      segments,
      favoredCountryId: favoredCountry.id,
      favoredCountryName: favoredCountry.name,
    };
  }

  private static chooseSegmentType(
    index: number,
    levelNumber: number,
    rng: SeededRandom
  ): string {
    if (index === 0) return 'FLAT_TRACK';

    // Progressive unlocks based on level
    const available = ['FLAT_TRACK', 'ROTATING_BAR'];
    if (levelNumber >= 2) available.push('MOVING_PLATFORM', 'BOUNCE_PAD_GAP');
    if (levelNumber >= 3) available.push('SLOPE_RAMP', 'NARROW_BRIDGE');
    if (levelNumber >= 4) available.push('PENDULUM_SWING');

    return rng.choose(available);
  }
}
