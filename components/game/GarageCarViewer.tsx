'use client'

import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { createCarModel } from './carModel'

type GarageCarViewerProps = {
  carName: string
  bodyColor: string
  trimColor: string
  glassColor: string
  wheelStyle: string
  sticker: string
  accessory: string
}

const TURN_STEP = Math.PI / 3
const TILT_STEP = 0.32
type ViewAxis = 'horizontal' | 'vertical'

export default function GarageCarViewer({
  carName,
  bodyColor,
  trimColor,
  glassColor,
  wheelStyle,
  sticker,
  accessory,
}: GarageCarViewerProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const moveViewRef = useRef<(axis: ViewAxis, direction: -1 | 1) => void>(() => {})
  const [viewAngle, setViewAngle] = useState({ horizontal: 0, vertical: 0 })

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100)
    camera.position.set(0, 3.2, 9.5)
    const cameraTarget = new THREE.Vector3(0, 0.92, 0)
    camera.lookAt(cameraTarget)
    const cameraOffset = camera.position.clone().sub(cameraTarget)
    const cameraDistance = cameraOffset.length()
    const startingPolarAngle = Math.acos(cameraOffset.y / cameraDistance)

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.setClearColor(0x000000, 0)
    renderer.domElement.className = 'garage-car-canvas'
    renderer.domElement.setAttribute('role', 'img')
    renderer.domElement.setAttribute('aria-label', `Interactive 3D model of ${carName}`)
    host.appendChild(renderer.domElement)

    scene.add(new THREE.HemisphereLight(0xfff8dc, 0x688c62, 2.2))
    const sunlight = new THREE.DirectionalLight(0xffffff, 3.1)
    sunlight.position.set(-4, 8, 6)
    sunlight.castShadow = true
    sunlight.shadow.mapSize.set(1024, 1024)
    sunlight.shadow.camera.left = -5
    sunlight.shadow.camera.right = 5
    sunlight.shadow.camera.top = 5
    sunlight.shadow.camera.bottom = -5
    scene.add(sunlight)

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(14, 64),
      new THREE.MeshStandardMaterial({ color: '#b5db82', roughness: 1 }),
    )
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -0.035
    ground.receiveShadow = true
    scene.add(ground)

    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(2.15, 2.35, 0.18, 64),
      new THREE.MeshStandardMaterial({ color: '#fff2bf', roughness: 0.78 }),
    )
    platform.position.y = 0.08
    platform.receiveShadow = true
    platform.castShadow = true
    scene.add(platform)

    const car = createCarModel({ bodyColor, trimColor, glassColor, wheelStyle, sticker, accessory })
    scene.add(car)

    let targetAzimuth = Math.atan2(cameraOffset.x, cameraOffset.z)
    let currentAzimuth = targetAzimuth
    let targetPolarAngle = startingPolarAngle
    let currentPolarAngle = targetPolarAngle
    let frameId = 0
    let pointerX: number | null = null
    let pointerY: number | null = null
    const minPolarAngle = 0.42
    const maxPolarAngle = 1.52

    const moveView = (axis: ViewAxis, direction: -1 | 1) => {
      if (axis === 'horizontal') {
        targetAzimuth += TURN_STEP * direction
        setViewAngle((value) => ({ ...value, horizontal: value.horizontal + TURN_STEP * direction }))
        return
      }
      targetPolarAngle = THREE.MathUtils.clamp(
        targetPolarAngle - TILT_STEP * direction,
        minPolarAngle,
        maxPolarAngle,
      )
      setViewAngle((value) => ({ ...value, vertical: startingPolarAngle - targetPolarAngle }))
    }

    const resize = () => {
      const { width, height } = host.getBoundingClientRect()
      if (width <= 0 || height <= 0) return
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height)
    }
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(host)
    resize()

    const animate = () => {
      frameId = window.requestAnimationFrame(animate)
      currentAzimuth += (targetAzimuth - currentAzimuth) * 0.13
      currentPolarAngle += (targetPolarAngle - currentPolarAngle) * 0.13
      camera.position.set(
        cameraTarget.x + cameraDistance * Math.sin(currentPolarAngle) * Math.sin(currentAzimuth),
        cameraTarget.y + cameraDistance * Math.cos(currentPolarAngle),
        cameraTarget.z + cameraDistance * Math.sin(currentPolarAngle) * Math.cos(currentAzimuth),
      )
      camera.lookAt(cameraTarget)
      car.position.y = 0.1 + Math.sin(performance.now() * 0.0014) * 0.035
      renderer.render(scene, camera)
    }
    animate()

    const handlePointerDown = (event: PointerEvent) => {
      pointerX = event.clientX
      pointerY = event.clientY
      host.setPointerCapture(event.pointerId)
      host.classList.add('is-dragging')
    }
    const handlePointerMove = (event: PointerEvent) => {
      if (pointerX === null || pointerY === null) return
      const horizontalDistance = event.clientX - pointerX
      const verticalDistance = event.clientY - pointerY
      targetAzimuth += horizontalDistance * 0.012
      targetPolarAngle = THREE.MathUtils.clamp(
        targetPolarAngle + verticalDistance * 0.008,
        minPolarAngle,
        maxPolarAngle,
      )
      setViewAngle((value) => ({
        horizontal: value.horizontal + horizontalDistance * 0.012,
        vertical: startingPolarAngle - targetPolarAngle,
      }))
      pointerX = event.clientX
      pointerY = event.clientY
    }
    const handlePointerUp = () => {
      pointerX = null
      pointerY = null
      host.classList.remove('is-dragging')
    }
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault()
      const step = Math.sign(event.deltaY || event.deltaX) * 0.34
      targetAzimuth += step
      setViewAngle((value) => ({ ...value, horizontal: value.horizontal + step }))
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      const directions: Record<string, { axis: ViewAxis; direction: -1 | 1 }> = {
        ArrowLeft: { axis: 'horizontal', direction: -1 },
        ArrowRight: { axis: 'horizontal', direction: 1 },
        ArrowUp: { axis: 'vertical', direction: 1 },
        ArrowDown: { axis: 'vertical', direction: -1 },
      }
      const movement = directions[event.key]
      if (!movement) return
      event.preventDefault()
      moveView(movement.axis, movement.direction)
    }
    moveViewRef.current = moveView

    host.addEventListener('pointerdown', handlePointerDown)
    host.addEventListener('pointermove', handlePointerMove)
    host.addEventListener('pointerup', handlePointerUp)
    host.addEventListener('pointercancel', handlePointerUp)
    host.addEventListener('wheel', handleWheel, { passive: false })
    host.addEventListener('keydown', handleKeyDown)

    return () => {
      window.cancelAnimationFrame(frameId)
      resizeObserver.disconnect()
      host.removeEventListener('pointerdown', handlePointerDown)
      host.removeEventListener('pointermove', handlePointerMove)
      host.removeEventListener('pointerup', handlePointerUp)
      host.removeEventListener('pointercancel', handlePointerUp)
      host.removeEventListener('wheel', handleWheel)
      host.removeEventListener('keydown', handleKeyDown)
      moveViewRef.current = () => {}
      renderer.dispose()
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose()
          const materials = Array.isArray(object.material) ? object.material : [object.material]
          materials.forEach((material) => material.dispose())
        }
      })
      renderer.domElement.remove()
    }
  }, [accessory, bodyColor, carName, glassColor, sticker, trimColor, wheelStyle])

  function moveView(axis: ViewAxis, direction: -1 | 1) {
    moveViewRef.current(axis, direction)
  }

  const facing = Math.abs(Math.sin(viewAngle.horizontal)) > 0.72 ? 'front or back' : 'side'
  const viewLabel = viewAngle.vertical > 0.18
    ? 'Looking from above'
    : viewAngle.vertical < -0.22
      ? 'Looking from below'
      : viewAngle.horizontal === 0 ? 'Side view' : `Looking at the ${facing}`

  return (
    <div className="relative mt-5 overflow-hidden rounded-[26px] border-4 border-[#f1d991] bg-[linear-gradient(180deg,#bcecf2_0%,#f8f2d5_69%,#9bd27d_69%,#7dbb69_100%)] shadow-[0_12px_30px_rgba(54,91,67,0.14)]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[68%] overflow-hidden" aria-hidden="true">
        <span className="absolute left-[12%] top-8 text-4xl opacity-70">☁️</span>
        <span className="absolute right-[13%] top-5 text-4xl opacity-80">☀️</span>
        <span className="absolute bottom-1 left-[7%] text-3xl">🌼</span>
        <span className="absolute bottom-1 right-[8%] text-3xl">🌷</span>
      </div>
      <div className="garage-display-platform pointer-events-none absolute bottom-[17%] left-1/2 z-0 h-7 w-[min(74%,520px)] -translate-x-1/2 rounded-[50%] bg-[#57796c]/25" />
      <div
        ref={hostRef}
        className="garage-car-viewer relative z-10 h-[250px] w-full cursor-grab touch-none sm:h-[310px]"
        tabIndex={0}
        aria-label={`Look around ${carName}. Drag left or right to turn. Drag up to see the roof.`}
      />
      <div className="relative z-20 flex flex-wrap items-center justify-center gap-2 border-t border-white/60 bg-white/45 px-3 py-3 sm:px-5">
        <button
          type="button"
          onClick={() => moveView('horizontal', -1)}
          aria-label="Look left around the car"
          title="Look left"
          className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-[#b8cdb8] bg-white text-2xl font-bold text-[#315e4f] shadow-sm transition hover:bg-[#edf5e9] focus:outline-none focus:ring-4 focus:ring-[#527c63]/25 active:scale-95 sm:size-14"
        >
          <span aria-hidden="true">←</span>
        </button>
        <button
          type="button"
          onClick={() => moveView('vertical', 1)}
          aria-label="Look above the car"
          title="Look from above"
          className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-[#b8cdb8] bg-white text-2xl font-bold text-[#315e4f] shadow-sm transition hover:bg-[#edf5e9] focus:outline-none focus:ring-4 focus:ring-[#527c63]/25 active:scale-95 sm:size-14"
        >
          <span aria-hidden="true">↑</span>
        </button>
        <button
          type="button"
          onClick={() => moveView('vertical', -1)}
          aria-label="Return to side view"
          title="Look at the car from the side"
          className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-[#b8cdb8] bg-white text-2xl font-bold text-[#315e4f] shadow-sm transition hover:bg-[#edf5e9] focus:outline-none focus:ring-4 focus:ring-[#527c63]/25 active:scale-95 sm:size-14"
        >
          <span aria-hidden="true">↓</span>
        </button>
        <button
          type="button"
          onClick={() => moveView('horizontal', 1)}
          aria-label="Look right around the car"
          title="Look right"
          className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-[#b8cdb8] bg-white text-2xl font-bold text-[#315e4f] shadow-sm transition hover:bg-[#edf5e9] focus:outline-none focus:ring-4 focus:ring-[#527c63]/25 active:scale-95 sm:size-14"
        >
          <span aria-hidden="true">→</span>
        </button>
        <p aria-live="polite" className="basis-full text-center text-sm font-bold text-[#355547] sm:text-base">
          {viewLabel}
          <span className="block text-xs font-medium text-[#526b5c]">Swipe up to see the roof</span>
        </p>
      </div>
    </div>
  )
}
