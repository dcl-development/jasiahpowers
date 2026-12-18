import { imageSrc } from '@/lib/image'

const STRIPS = 13

function stripTransform(index, total, side) {
  const norm = index / (total - 1)
  const fromGutter = side === 'right' ? norm : 1 - norm
  const bow = fromGutter ** 1.22
  const rotateX = -11.5 * bow
  const rotateY = (side === 'right' ? 1 : -1) * (norm - 0.5) * 4.8
  const translateZ = -9 * (1 - fromGutter) ** 1.35
  return `rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(${translateZ}px)`
}

export default function CurvedPage({ item, side }) {
  if (!item?.image?.asset) return null
  const src = imageSrc(item.image, 1600)
  return (
    <div className={`reader-curved-page reader-curved-page--${side}`}>
      {Array.from({ length: STRIPS }, (_, index) => (
        <div
          key={index}
          className="reader-curved-strip"
          style={{ transform: stripTransform(index, STRIPS, side) }}
        >
          <span
            className="reader-curved-slice"
            style={{
              backgroundImage: `url(${src})`,
              '--slice-index': index,
              '--slice-total': STRIPS,
            }}
          />
        </div>
      ))}
    </div>
  )
}