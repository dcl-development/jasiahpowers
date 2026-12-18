import * as THREE from 'three'

const PAGE_WIDTH = 1.62
const PAGE_HEIGHT = 2.08
const VIEW_PAD = 1.28

export function layoutPageCanvas(host, renderer, pad = VIEW_PAD) {
  const w = host.clientWidth
  const h = host.clientHeight
  if (!w || !h) return null
  const rw = Math.max(1, Math.round(w * pad))
  const rh = Math.max(1, Math.round(h * pad))
  renderer.setSize(rw, rh, false)
  const canvas = renderer.domElement
  canvas.style.position = 'absolute'
  canvas.style.width = `${pad * 100}%`
  canvas.style.height = `${pad * 100}%`
  canvas.style.left = `${((1 - pad) / 2) * 100}%`
  canvas.style.top = `${((1 - pad) / 2) * 100}%`
  return w / h
}

export function frameOpenPage(camera, mesh, side, aspect) {
  const box = new THREE.Box3().setFromObject(mesh)
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  const yaw = side === 'right' ? -0.14 : 0.14
  const fitHeight = size.y * 1.08
  const dist = fitHeight / (2 * Math.tan((camera.fov * Math.PI) / 360))
  camera.aspect = aspect
  camera.position.set(center.x + yaw, center.y + size.y * 0.14, center.z + dist)
  camera.lookAt(center.x, center.y + size.y * 0.03, center.z)
  camera.updateProjectionMatrix()
}

export function fitPageMeshToFootprint(mesh) {
  const box = new THREE.Box3().setFromObject(mesh)
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  const scale = Math.min(PAGE_WIDTH / size.x, PAGE_HEIGHT / size.y) * 0.96
  mesh.position.sub(center)
  mesh.scale.setScalar(scale)
}