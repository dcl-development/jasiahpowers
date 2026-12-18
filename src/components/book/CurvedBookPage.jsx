'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { imageMeta, imageSrc } from '@/lib/image'
import { applyCoverTexture, createPageMesh } from '@/components/book/buildCurvedPageMesh'

const PHOTO_WIDTH = 1800

export default function CurvedBookPage({ item, side, face = 'front' }) {
  const hostRef = useRef(null)
  const assetRef = item?.image?.asset?._ref

  useEffect(() => {
    const host = hostRef.current
    if (!host || !item?.image?.asset) return

    const src = imageSrc(item.image, PHOTO_WIDTH)
    const meta = imageMeta(item.image)
    let disposed = false

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 20)
    camera.position.set(0, 0.04, 2.65)
    camera.lookAt(0, 0.03, 0)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    host.appendChild(renderer.domElement)

    scene.add(new THREE.AmbientLight(0xffffff, 0.9))
    const key = new THREE.DirectionalLight(0xfff8ef, 0.28)
    key.position.set(side === 'right' ? -2.2 : 2.2, 1.6, 2.8)
    const rim = new THREE.DirectionalLight(0xffffff, 0.12)
    rim.position.set(0, 0.5, -1.5)
    scene.add(key, rim)

    let mesh = null

    const render = () => {
      renderer.render(scene, camera)
    }

    const resize = () => {
      const w = host.clientWidth
      const h = host.clientHeight
      if (!w || !h) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      render()
    }

    const loader = new THREE.TextureLoader()
    loader.load(
      src,
      (texture) => {
        if (disposed) {
          texture.dispose()
          return
        }
        const imgW = texture.image?.naturalWidth || meta.width || 1200
        const imgH = texture.image?.naturalHeight || meta.height || 1600
        applyCoverTexture(texture, imgW, imgH, 1.62, 2.08)
        mesh = createPageMesh(texture, side)
        if (face === 'back') mesh.rotation.y = Math.PI
        scene.add(mesh)
        resize()
      },
      undefined,
      () => {
        if (!disposed) render()
      }
    )

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(host)

    return () => {
      disposed = true
      resizeObserver.disconnect()
      if (mesh) {
        mesh.geometry.dispose()
        mesh.material.map?.dispose()
        mesh.material.dispose()
      }
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [assetRef, side, face, item?.image])

  return (
    <div
      ref={hostRef}
      className={`reader-page-surface reader-page-surface--${side}`}
      data-photo-ref={assetRef || ''}
      role="presentation"
    />
  )
}