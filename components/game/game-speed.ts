export type SpeedStage = 'Slow' | 'Medium' | 'Fast'

export const START_PROGRESS_SPEED = 8

const PROGRESS_SPEED_INCREASE_PER_SECOND = 0.1
const FAST_STAGE_SPEED = 14
const FAST_PROGRESS_INCREASE_PER_SECOND = 0.25

export function getProgressSpeed(elapsedSeconds: number) {
  const elapsed = Math.max(0, elapsedSeconds)
  const secondsUntilFast = (FAST_STAGE_SPEED - START_PROGRESS_SPEED) / PROGRESS_SPEED_INCREASE_PER_SECOND
  if (elapsed <= secondsUntilFast) {
    return START_PROGRESS_SPEED + elapsed * PROGRESS_SPEED_INCREASE_PER_SECOND
  }
  return FAST_STAGE_SPEED + (elapsed - secondsUntilFast) * FAST_PROGRESS_INCREASE_PER_SECOND
}

export function getSpeedStage(speed: number): SpeedStage {
  if (speed < 11) return 'Slow'
  if (speed < 14) return 'Medium'
  return 'Fast'
}