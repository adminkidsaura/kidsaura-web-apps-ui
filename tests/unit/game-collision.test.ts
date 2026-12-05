import { describe, expect, it } from 'vitest'
import { itemTouchesCar } from '../../components/game/collision'
import { getProgressSpeed, getSpeedStage, START_PROGRESS_SPEED } from '../../components/game/game-speed'

describe('itemTouchesCar', () => {
  it('collects an item only while its 3D bounds overlap the car', () => {
    expect(itemTouchesCar({ lane: 1, progress: 80, kind: 'coin' }, 1)).toBe(true)
    expect(itemTouchesCar({ lane: 1, progress: 82, kind: 'coin' }, 1)).toBe(false)
  })

  it('requires an obstacle to overlap the car in both lane and depth', () => {
    expect(itemTouchesCar({ lane: 1, progress: 80, kind: 'cone' }, 1)).toBe(true)
    expect(itemTouchesCar({ lane: 0, progress: 77, kind: 'cone' }, 1)).toBe(false)
  })
})

describe('driving speed ramp', () => {
  it('starts slowly and increases continuously over time', () => {
    expect(getProgressSpeed(0)).toBe(START_PROGRESS_SPEED)
    expect(getProgressSpeed(30)).toBeGreaterThan(getProgressSpeed(15))
    expect(getProgressSpeed(15)).toBeGreaterThan(getProgressSpeed(0))
  })

  it('keeps accelerating after the speed label reaches Fast', () => {
    expect(getSpeedStage(getProgressSpeed(60))).toBe('Fast')
    expect(getProgressSpeed(61) - getProgressSpeed(60)).toBe(0.25)
    expect(getProgressSpeed(1000)).toBeGreaterThan(getProgressSpeed(80))
  })

  it('keeps the speed label in sync with the continuous ramp', () => {
    expect(getSpeedStage(getProgressSpeed(0))).toBe('Slow')
    expect(getSpeedStage(getProgressSpeed(40))).toBe('Medium')
    expect(getSpeedStage(getProgressSpeed(80))).toBe('Fast')
  })
})