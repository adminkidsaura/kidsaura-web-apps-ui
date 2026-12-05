'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { LANE_X, PLAYER_PROGRESS, PLAYER_Z, ROAD_ITEM_Z_PER_PROGRESS } from './collision'
import { createCarModel } from './carModel'

type DrivingItem = {
  id: number
  lane: number
  y: number
  kind: 'coin' | 'cone'
  state: 'moving' | 'collected' | 'hit'
  effectAt: number
}

type DrivingSceneProps = {
  carName: string
  bodyColor: string
  trimColor: string
  glassColor: string
  wheelStyle: string
  sticker: string
  accessory: string
  lane: number
  items: DrivingItem[]
  bumping: boolean
  progressSpeed: number
  className: string
}

const ROAD_START_Z = -40
const ROAD_END_Z = 17

function disposeObject(object: THREE.Object3D) {
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return
    child.geometry.dispose()
    const materials = Array.isArray(child.material) ? child.material : [child.material]
    materials.forEach((material) => material.dispose())
  })
}

function createRoadsideTree(scene: THREE.Scene, x: number, z: number, scale: number) {
  const tree = new THREE.Group()
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.2, 1.15, 7),
    new THREE.MeshStandardMaterial({ color: '#805637', roughness: 1 }),
  )
  trunk.position.y = 0.52
  trunk.castShadow = true
  tree.add(trunk)

  const foliage = [
    { radius: 0.9, height: 1.5, y: 1.35, color: '#43885c' },
    { radius: 0.68, height: 1.25, y: 2.15, color: '#5aa36a' },
    { radius: 0.45, height: 1, y: 2.8, color: '#78b66e' },
  ]
  for (const layer of foliage) {
    const leaves = new THREE.Mesh(
      new THREE.ConeGeometry(layer.radius, layer.height, 7),
      new THREE.MeshStandardMaterial({ color: layer.color, roughness: 0.9 }),
    )
    leaves.position.y = layer.y
    leaves.castShadow = true
    tree.add(leaves)
  }
  tree.position.set(x, 0, z)
  tree.scale.setScalar(scale)
  scene.add(tree)
}

function createRoadsideFlowers(scene: THREE.Scene, x: number, z: number, color: string) {
  const flower = new THREE.Group()
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.04, 0.38, 6),
    new THREE.MeshStandardMaterial({ color: '#477e4c' }),
  )
  stem.position.y = 0.19
  flower.add(stem)
  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 8, 8),
    new THREE.MeshStandardMaterial({ color: '#f5bc3d' }),
  )
  center.position.y = 0.43
  flower.add(center)
  const petalMaterial = new THREE.MeshStandardMaterial({ color, roughness: 0.8 })
  for (let petal = 0; petal < 5; petal += 1) {
    const angle = (petal / 5) * Math.PI * 2
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), petalMaterial)
    bloom.position.set(Math.cos(angle) * 0.14, 0.43, Math.sin(angle) * 0.14)
    flower.add(bloom)
  }
  flower.position.set(x, 0, z)
  scene.add(flower)
}

function createRoadItem(item: DrivingItem) {
  const group = new THREE.Group()
  if (item.kind === 'coin') {
    const coin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.47, 0.47, 0.16, 24),
      new THREE.MeshStandardMaterial({
        color: '#ffd94d',
        emissive: '#9e6210',
        emissiveIntensity: 0.18,
        metalness: 0.48,
        roughness: 0.34,
      }),
    )
    coin.rotation.x = Math.PI / 2
    coin.castShadow = true
    group.add(coin)
    const center = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.19, 0.18, 12),
      new THREE.MeshStandardMaterial({ color: '#f6a723', metalness: 0.35, roughness: 0.4 }),
    )
    center.rotation.x = Math.PI / 2
    group.add(center)
  } else {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.48, 1.1, 8),
      new THREE.MeshStandardMaterial({ color: '#f07837', roughness: 0.72 }),
    )
    cone.position.y = 0.57
    cone.castShadow = true
    group.add(cone)
    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(0.34, 0.41, 0.13, 8),
      new THREE.MeshStandardMaterial({ color: '#fff1cf', roughness: 0.8 }),
    )
    stripe.position.y = 0.5
    group.add(stripe)
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.14, 0.7),
      new THREE.MeshStandardMaterial({ color: '#d95832', roughness: 0.8 }),
    )
    base.position.y = 0.07
    base.castShadow = true
    group.add(base)
  }
  return group
}

export default function DrivingScene({
  carName,
  bodyColor,
  trimColor,
  glassColor,
  wheelStyle,
  sticker,
  accessory,
  lane,
  items,
  bumping,
  progressSpeed,
  className,
}: DrivingSceneProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const stateRef = useRef({ lane, items, bumping, progressSpeed })

  useEffect(() => {
    stateRef.current = { lane, items, bumping, progressSpeed }
  }, [bumping, items, lane, progressSpeed])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#bfe9f3')
    scene.fog = new THREE.Fog('#bfe9f3', 40, 82)

    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 110)
    camera.position.set(0, 13, 16)
    camera.lookAt(0, 1, -1)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.setClearColor('#bfe9f3', 1)
    renderer.domElement.className = 'driving-scene-canvas'
    host.appendChild(renderer.domElement)

    scene.add(new THREE.HemisphereLight(0xe4f8ff, 0x56794d, 2.2))
    const sun = new THREE.DirectionalLight(0xfff4d5, 2.7)
    sun.position.set(-5, 12, 8)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.camera.left = -14
    sun.shadow.camera.right = 14
    sun.shadow.camera.top = 18
    sun.shadow.camera.bottom = -18
    scene.add(sun)

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 110),
      new THREE.MeshStandardMaterial({ color: '#8acb75', roughness: 1 }),
    )
    ground.rotation.x = -Math.PI / 2
    ground.position.set(0, -0.22, -9)
    ground.receiveShadow = true
    scene.add(ground)

    const road = new THREE.Mesh(
      new THREE.BoxGeometry(10.2, 0.18, ROAD_END_Z - ROAD_START_Z),
      new THREE.MeshStandardMaterial({ color: '#505d67', roughness: 0.94 }),
    )
    road.position.set(0, -0.08, (ROAD_START_Z + ROAD_END_Z) / 2)
    road.receiveShadow = true
    scene.add(road)

    for (const edgeX of [-5.2, 5.2]) {
      const edge = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.12, ROAD_END_Z - ROAD_START_Z),
        new THREE.MeshStandardMaterial({ color: '#f3d982', roughness: 0.75 }),
      )
      edge.position.set(edgeX, 0.03, (ROAD_START_Z + ROAD_END_Z) / 2)
      edge.receiveShadow = true
      scene.add(edge)
    }

    const roadDashes: THREE.Mesh[] = []
    const dashMaterial = new THREE.MeshStandardMaterial({ color: '#fff9e8', roughness: 0.78 })
    const dashSpacing = 3.6
    for (const x of [-1.7, 1.7]) {
      for (let index = 0; index < 19; index += 1) {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.045, 1.9), dashMaterial)
        dash.position.set(x, 0.045, ROAD_START_Z + index * dashSpacing)
        roadDashes.push(dash)
        scene.add(dash)
      }
    }

    for (let index = 0; index < 8; index += 1) {
      const z = ROAD_START_Z + index * 8 + 4
      createRoadsideTree(scene, index % 2 ? -7.7 : -8.1, z, 0.85 + (index % 3) * 0.11)
      createRoadsideTree(scene, index % 2 ? 8.1 : 7.7, z + 3, 0.88 + ((index + 1) % 3) * 0.1)
      createRoadsideFlowers(scene, index % 2 ? -5.9 : -6.2, z + 2, '#f08091')
      createRoadsideFlowers(scene, index % 2 ? 6.1 : 5.9, z + 6, '#fff4df')
    }

    const car = createCarModel({ bodyColor, trimColor, glassColor, wheelStyle, sticker, accessory })
    car.rotation.y = Math.PI / 2
    car.position.z = PLAYER_Z
    scene.add(car)

    const roadItems = new Map<number, THREE.Group>()
    let lanePosition = LANE_X[stateRef.current.lane] ?? 0
    let roadOffset = 0
    let lastTime = 0
    let frameId = 0

    const resize = () => {
      const { width, height } = host.getBoundingClientRect()
      if (!width || !height) return
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height)
    }
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(host)
    resize()

    const animate = (time: number) => {
      frameId = window.requestAnimationFrame(animate)
      const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0
      lastTime = time
      const current = stateRef.current
      const targetLane = LANE_X[current.lane] ?? 0
      lanePosition += (targetLane - lanePosition) * Math.min(delta * 12, 1)
      car.position.x = lanePosition
      car.position.y = 0.025 + Math.sin(time * 0.006) * 0.035
      car.rotation.z = current.bumping ? Math.sin(time * 0.055) * 0.075 : 0

      const worldSpeed = current.progressSpeed * ROAD_ITEM_Z_PER_PROGRESS
      roadOffset = (roadOffset + worldSpeed * delta) % dashSpacing
      roadDashes.forEach((dash, index) => {
        const baseZ = ROAD_START_Z + (index % 19) * dashSpacing
        const offset = index < 19 ? 0 : dashSpacing / 2
        let z = baseZ + roadOffset + offset
        if (z > ROAD_END_Z) z -= ROAD_END_Z - ROAD_START_Z
        dash.position.z = z
      })

      const activeItems = new Map(current.items.map((item) => [item.id, item]))
      for (const [id, group] of roadItems) {
        if (activeItems.has(id)) continue
        scene.remove(group)
        disposeObject(group)
        roadItems.delete(id)
      }
      for (const item of current.items) {
        let group = roadItems.get(item.id)
        if (!group) {
          group = createRoadItem(item)
          roadItems.set(item.id, group)
          scene.add(group)
        }
        const x = LANE_X[item.lane] ?? 0
        const z = PLAYER_Z + (item.y - PLAYER_PROGRESS) * ROAD_ITEM_Z_PER_PROGRESS
        group.position.set(x, 0.02, z)
        if (item.kind === 'coin') {
          group.position.y = 0.86 + Math.sin(time * 0.004 + item.id) * 0.1
          group.rotation.y = time * 0.002
        }
        if (item.state !== 'moving') {
          const fade = THREE.MathUtils.clamp(1 - (time - item.effectAt) / 360, 0, 1)
          group.scale.setScalar(0.75 + fade * 0.25)
          group.visible = fade > 0.02
        } else {
          group.scale.setScalar(1)
          group.visible = true
        }
      }

      renderer.render(scene, camera)
    }
    animate(0)

    return () => {
      window.cancelAnimationFrame(frameId)
      resizeObserver.disconnect()
      renderer.dispose()
      disposeObject(scene)
      renderer.domElement.remove()
    }
  }, [accessory, bodyColor, carName, glassColor, sticker, trimColor, wheelStyle])

  return (
    <div
      ref={hostRef}
      className={className}
      role="img"
      aria-label={`3D road game. Looking over the back of your ${carName} car in the ${['left', 'middle', 'right'][lane]} lane.`}
    />
  )
}
