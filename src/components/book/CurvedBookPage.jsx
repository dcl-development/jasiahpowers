'use client'

import { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import { imageMeta } from '@/lib/image'
import { applyCoverTexture, createPageMesh } from '@/components/book/buildCurvedPageMesh'
import { getCachedBookPageImage, preloadBookPageImage } from '@/components/book/bookPagePhotos'

function disposeMesh(mesh) {
  if (!mesh) return
  mesh.geometry.dispose()
  mesh.material.map?.dispose()
  mesh.material.dispose()
}

export default function CurvedBookPage({ item, side, face = 'front' }) {
  const hostRef = useRef(null)
  const glRef = useRef(null)
  const meshRef = useRef(null)
  const assetRef = item?.image?.asset?._ref

  useLayoutEffect(() => {
    const host = hostRef.current
    if (!host) return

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

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(host)

    glRef.current = { scene, camera, renderer, render, resize }

    return () => {
      resizeObserver.disconnect()
      disposeMesh(meshRef.current)
      meshRef.current = null
      renderer.dispose()
      renderer.domElement.remove()
      glRef.current = null
    }
  }, [side, face])

  useLayoutEffect(() => {
    const gl = glRef.current
    if (!gl || !item?.image?.asset) return

    const meta = imageMeta(item.image)
    let cancelled = false

    const paint = (image) => {
      if (cancelled || !glRef.current || !image) return

      const { scene, render, resize } = glRef.current
      disposeMesh(meshRef.current)
      meshRef.current = null

      const texture = new THREE.Texture(image)
      texture.needsUpdate = true
      const imgW = image.naturalWidth || meta.width || 1200
      const imgH = image.naturalHeight || meta.height || 1600
      applyCoverTexture(texture, imgW, imgH, 1.62, 2.08)
      const mesh = createPageMesh(texture, side)
      scene.add(mesh)
      meshRef.current = mesh
      resize()
      render()
    }

    const cached = getCachedBookPageImage(item)
    if (cached) {
      paint(cached)
      return () => {
        cancelled = true
      }
    }

    void preloadBookPageImage(item).then((image) => paint(image))

    return () => {
      cancelled = true
    }
  }, [assetRef, side, item])

  return (
    <div
      ref={hostRef}
      className={`reader-page-surface reader-page-surface--${side}`}
      data-photo-ref={assetRef || ''}
      role="presentation"
    />
  )
}