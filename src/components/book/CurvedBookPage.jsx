'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { imageMeta, imageSrc } from '@/lib/image'
import { applyCoverTexture, createPageMesh } from '@/components/book/buildCurvedPageMesh'
import { fitPageMeshToFootprint, frameOpenPage, layoutPageCanvas } from '@/components/book/pageScene'

const PHOTO_WIDTH = 1800

export default function CurvedBookPage({ item, side, face = 'front', leaf = false }) {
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

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    host.appendChild(renderer.domElement)

    scene.add(new THREE.AmbientLight(0xfff9f2, 0.72))
    const key = new THREE.DirectionalLight(0xfff4e8, 0.52)
    key.position.set(side === 'right' ? -1.4 : 1.4, 2.4, 2.6)
    const fill = new THREE.DirectionalLight(0xffffff, 0.14)
    fill.position.set(0, -0.6, 2)
    const gutter = new THREE.DirectionalLight(0xe8dfd0, 0.22)
    gutter.position.set(side === 'right' ? 2.4 : -2.4, 0.2, 1.2)
    scene.add(key, fill, gutter)

    let mesh = null

    const render = () => {
      renderer.render(scene, camera)
    }

    const resize = () => {
      const aspect = layoutPageCanvas(host, renderer)
      if (!aspect || !mesh) return
      frameOpenPage(camera, mesh, side, aspect)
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
        mesh = createPageMesh(texture, side, { leaf })
        fitPageMeshToFootprint(mesh)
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
  }, [assetRef, side, face, leaf, item?.image])

  return (
    <div
      ref={hostRef}
      className={`reader-page-surface reader-page-surface--${side}`}
      data-photo-ref={assetRef || ''}
      role="presentation"
    />
  )
}