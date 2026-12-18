export const BOOK_OPEN_MS = 920
const OPEN_SPIN = 'rotateY(-22deg)'

function animateSpin(spin, keyframes) {
  if (!spin) return Promise.resolve()
  spin.style.animation = 'none'
  return spin
    .animate(keyframes, {
      duration: BOOK_OPEN_MS,
      fill: 'forwards',
      easing: 'cubic-bezier(.22,.7,.25,1)',
    })
    .finished.then(() => {
      spin.style.transform = keyframes[keyframes.length - 1].transform
    })
}

export function settleSpinForOpen(spin) {
  const from = spin ? getComputedStyle(spin).transform : 'none'
  return animateSpin(spin, [
    { transform: from === 'none' ? 'rotateY(0deg)' : from },
    { transform: OPEN_SPIN },
  ])
}

export function settleSpinForClose(spin) {
  if (!spin) return Promise.resolve()
  const from = getComputedStyle(spin).transform
  return animateSpin(spin, [
    { transform: from === 'none' ? OPEN_SPIN : from },
    { transform: 'rotateY(0deg)' },
  ]).then(() => {
    spin.style.removeProperty('animation')
    spin.style.removeProperty('transform')
  })
}

export function primeSpinForOpen(spin) {
  if (!spin) return
  spin.style.animation = 'none'
  spin.style.transform = OPEN_SPIN
}