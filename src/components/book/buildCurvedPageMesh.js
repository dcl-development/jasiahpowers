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

export function bendPageGeometry(geometry, side, width, height) {
  const positions = geometry.attributes.position
  for (let i = 0; i < positions.count; i += 1) {
    const x = positions.getX(i)
    const u = (x + width / 2) / width
    const fromGutter = side === 'right' ? u : 1 - u
    const bow = fromGutter ** 1.1
    const y = positions.getY(i)
    const z = positions.getZ(i)
    positions.setY(i, y + height * 0.09 * bow)
    positions.setZ(i, z - width * 0.06 * (1 - fromGutter) ** 1.2)
  }
  geometry.computeVertexNormals()
}

export function createPageMesh(texture, side, { width = 1.62, height = 2.08, segmentsX = 64 } = {}) {
  const geometry = new THREE.PlaneGeometry(width, height, segmentsX, 10)
  bendPageGeometry(geometry, side, width, height)
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    side: THREE.DoubleSide,
    roughness: 0.96,
    metalness: 0,
  })
  return new THREE.Mesh(geometry, material)
}