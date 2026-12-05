export const LANE_X = [-3, 0, 3] as const
export const PLAYER_Z = 4.5
export const PLAYER_PROGRESS = 77
export const ROAD_ITEM_Z_PER_PROGRESS = 0.48

type RoadObject = {
  lane: number
  progress: number
  kind: 'coin' | 'cone'
}

const CAR_HALF_LENGTH = 1.425
const CAR_HALF_WIDTH = 0.7

export function itemTouchesCar(item: RoadObject, carLane: number) {
  const laneCenter = LANE_X[item.lane]
  const carLaneCenter = LANE_X[carLane]
  if (laneCenter === undefined || carLaneCenter === undefined) return false

  const itemHalfWidth = item.kind === 'coin' ? 0.47 : 0.55
  const itemHalfLength = item.kind === 'coin' ? 0.47 : 0.48
  const itemXDistance = Math.abs(laneCenter - carLaneCenter)
  const itemZ = PLAYER_Z + (item.progress - PLAYER_PROGRESS) * ROAD_ITEM_Z_PER_PROGRESS
  const itemZDistance = Math.abs(itemZ - PLAYER_Z)

  return itemXDistance <= CAR_HALF_WIDTH + itemHalfWidth
    && itemZDistance <= CAR_HALF_LENGTH + itemHalfLength
}