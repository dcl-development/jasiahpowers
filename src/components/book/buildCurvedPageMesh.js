import * as THREE from 'three'

export function applyCoverTexture(texture, imageWidth, imageHeight, planeWidth, planeHeight) {
  const imageAspect = imageWidth / imageHeight
  const planeAspect = planeWidth / planeHeight
  texture.wrapS = THREE.ClampToEdgeWrapping
  texture.wrapT = THREE.ClampToEdgeWrapping
  texture.colorSpace = THREE.SRGBColorSpace
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.generateMipmaps = true
  if (imageAspect > planeAspect) {
    const repeatX = planeAspect / imageAspect
    texture.repeat.set(repeatX, 1)
    texture.offset.set((1 - repeatX) / 2, 0)
  } else {
    const repeatY = imageAspect / planeAspect
    texture.repeat.set(1, repeatY)
    texture.offset.set(0, (1 - repeatY) / 2)
  }
}

export function bendPageGeometry(geometry, side, width, height, { leaf = false } = {}) {
  const positions = geometry.attributes.position
  const maxAngle = (leaf ? 0.54 : 0.5) * Math.PI
  const radius = width / Math.sin(maxAngle)
  const dipAmp = height * (leaf ? 0.09 : 0.075)
  const gutterX = side === 'right' ? -width / 2 : width / 2

  for (let i = 0; i < positions.count; i += 1) {
    const x = positions.getX(i)
    const y = positions.getY(i)
    const dist =
      side === 'right' ? Math.max(0, x - gutterX) : Math.max(0, gutterX - x)
    const t = Math.min(1, dist / width)
    const angle = maxAngle * Math.pow(t, 0.84)
    const lifted =
      side === 'right'
        ? gutterX + radius * Math.sin(angle)
        : gutterX - radius * Math.sin(angle)
    const zBow = radius * (1 - Math.cos(angle))
    const yArch = height * 0.19 * Math.pow(t, 1.05)
    const yDip = dipAmp * Math.exp(-t * 11)

    positions.setX(i, lifted)
    positions.setY(i, y + yArch - yDip)
    positions.setZ(i, zBow)
  }
  geometry.computeVertexNormals()
}

export function createPageMesh(
  texture,
  side,
  { width = 1.62, height = 2.08, segmentsX = 96, segmentsY = 22, leaf = false } = {}
) {
  const geometry = new THREE.PlaneGeometry(width, height, segmentsX, segmentsY)
  bendPageGeometry(geometry, side, width, height, { leaf })
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    side: THREE.DoubleSide,
    roughness: 0.94,
    metalness: 0,
  })
  return new THREE.Mesh(geometry, material)
}