import * as THREE from 'three'

export type CarModelOptions = {
  bodyColor: string
  trimColor: string
  glassColor: string
  wheelStyle: string
  sticker: string
  accessory: string
}

export function createCarModel({
  bodyColor,
  trimColor,
  glassColor,
  wheelStyle,
  sticker,
  accessory,
}: CarModelOptions) {
  const car = new THREE.Group()
  const bodyMaterial = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.38, metalness: 0.04 })
  const trimMaterial = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.52 })
  const darkMaterial = new THREE.MeshStandardMaterial({ color: '#263641', roughness: 0.84 })
  const headlightMaterial = new THREE.MeshStandardMaterial({ color: '#fff0a6', emissive: '#d99b37', emissiveIntensity: 0.22 })

  function box(
    width: number,
    height: number,
    depth: number,
    position: [number, number, number],
    material: THREE.Material,
  ) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material)
    mesh.position.set(...position)
    mesh.castShadow = true
    mesh.receiveShadow = true
    car.add(mesh)
    return mesh
  }

  box(2.85, 0.68, 1.35, [0, 0.76, 0], bodyMaterial)
  box(2.5, 0.13, 1.38, [0, 0.42, 0], trimMaterial)
  box(1.48, 0.74, 1.05, [-0.08, 1.36, 0], bodyMaterial)
  box(1.24, 0.47, 1.08, [-0.08, 1.39, 0], new THREE.MeshStandardMaterial({ color: glassColor, roughness: 0.2, metalness: 0.06 }))
  box(0.13, 0.58, 1.4, [-0.88, 0.85, 0], trimMaterial)
  box(0.14, 0.58, 1.4, [0.83, 0.85, 0], trimMaterial)
  box(0.24, 0.24, 0.16, [1.46, 0.85, 0], headlightMaterial)
  box(0.18, 0.2, 0.14, [-1.46, 0.82, 0], new THREE.MeshStandardMaterial({ color: '#fa8062' }))
  box(0.14, 0.24, 0.62, [1.49, 0.66, 0], darkMaterial)

  const wheelGeometry = new THREE.CylinderGeometry(0.42, 0.42, 0.24, 32)
  const hubGeometry = new THREE.CylinderGeometry(0.22, 0.22, 0.255, 24)
  const wheelMaterial = new THREE.MeshStandardMaterial({ color: wheelStyle === 'flower' ? '#d65e8c' : '#28313b', roughness: 0.92 })
  const hubMaterial = new THREE.MeshStandardMaterial({ color: wheelStyle === 'rainbow' ? '#a477d1' : '#fff1be', roughness: 0.52 })
  for (const x of [-0.92, 0.92]) {
    for (const z of [-0.7, 0.7]) {
      const tire = new THREE.Mesh(wheelGeometry, wheelMaterial)
      tire.rotation.x = Math.PI / 2
      tire.position.set(x, 0.49, z)
      tire.castShadow = true
      car.add(tire)

      const hub = new THREE.Mesh(hubGeometry, hubMaterial)
      hub.rotation.x = Math.PI / 2
      hub.position.set(x, 0.49, z * 1.025)
      hub.castShadow = true
      car.add(hub)

      if (wheelStyle === 'sparkle' || wheelStyle === 'flower') {
        const detail = new THREE.Mesh(
          new THREE.SphereGeometry(0.09, 12, 12),
          new THREE.MeshStandardMaterial({
            color: wheelStyle === 'sparkle' ? '#ffdb69' : '#fff1be',
            emissive: wheelStyle === 'sparkle' ? '#a56716' : '#000000',
          }),
        )
        detail.position.set(x, 0.49, z * 1.08)
        car.add(detail)
      }
    }
  }

  for (const side of [-1, 1]) {
    const windowPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.31, 0.035),
      new THREE.MeshStandardMaterial({ color: glassColor, roughness: 0.23 }),
    )
    windowPanel.position.set(-0.09, 1.43, side * 0.55)
    windowPanel.castShadow = true
    car.add(windowPanel)

    const windscreen = new THREE.Mesh(
      new THREE.BoxGeometry(0.055, 0.39, 0.93),
      new THREE.MeshStandardMaterial({ color: '#f8f6df', roughness: 0.55 }),
    )
    windscreen.position.set(0.64, 1.42, 0)
    windscreen.rotation.z = -0.12
    car.add(windscreen)

    if (sticker !== 'none') {
      const badge = new THREE.Mesh(
        new THREE.SphereGeometry(0.17, 6, 5),
        new THREE.MeshStandardMaterial({
          color: sticker === 'star' ? '#ffd047' : sticker === 'flower' ? '#fa93b9' : '#8b74cc',
          emissive: sticker === 'rainbow' ? '#392967' : '#000000',
          emissiveIntensity: 0.22,
        }),
      )
      badge.position.set(0.22, 0.78, side * 0.7)
      badge.scale.set(1, 0.84, 0.18)
      car.add(badge)
    }
  }

  if (accessory === 'bow') {
    const bowMaterial = new THREE.MeshStandardMaterial({ color: '#f47ea5', roughness: 0.52 })
    for (const direction of [-1, 1]) {
      const bow = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), bowMaterial)
      bow.position.set(-0.08 + direction * 0.18, 1.82, 0)
      bow.scale.set(1, 0.72, 0.6)
      car.add(bow)
    }
  } else if (accessory === 'flag' || accessory === 'antenna') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.42, 12), darkMaterial)
    pole.position.set(-0.35, 1.82, 0)
    car.add(pole)
    if (accessory === 'flag') {
      const flag = new THREE.Mesh(
        new THREE.BoxGeometry(0.34, 0.2, 0.05),
        new THREE.MeshStandardMaterial({ color: '#fa8062', roughness: 0.5 }),
      )
      flag.position.set(-0.19, 1.95, 0)
      car.add(flag)
    } else {
      const antennaTop = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), headlightMaterial)
      antennaTop.position.set(-0.35, 2.05, 0)
      car.add(antennaTop)
    }
  }

  return car
}
