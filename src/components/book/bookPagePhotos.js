import { imageSrc } from '@/lib/image'

export const BOOK_PAGE_PHOTO_WIDTH = 1800

const imagePromises = new Map()
const loadedBySrc = new Map()

export function bookPagePhotoSrc(image) {
  return imageSrc(image, BOOK_PAGE_PHOTO_WIDTH)
}

export function getCachedBookPageImage(item) {
  if (!item?.image?.asset) return null
  const src = bookPagePhotoSrc(item.image)
  const image = loadedBySrc.get(src)
  if (image?.complete && image.naturalWidth) return image
  return null
}

export function preloadBookPageImage(item) {
  if (!item?.image?.asset) return Promise.resolve(null)
  const src = bookPagePhotoSrc(item.image)
  const ready = loadedBySrc.get(src)
  if (ready?.complete && ready.naturalWidth) return Promise.resolve(ready)
  let promise = imagePromises.get(src)
  if (!promise) {
    promise = new Promise((resolve) => {
      const image = new window.Image()
      image.crossOrigin = 'anonymous'
      const finish = () => {
        clearTimeout(timeout)
        image.onload = null
        image.onerror = null
        loadedBySrc.set(src, image)
        resolve(image)
      }
      const timeout = setTimeout(finish, 1200)
      image.onload = finish
      image.onerror = finish
      image.src = src
    })
    imagePromises.set(src, promise)
  }
  return promise
}

export function preloadBookSpread(layout) {
  return Promise.all([layout.left, layout.right].filter(Boolean).map((item) => preloadBookPageImage(item)))
}