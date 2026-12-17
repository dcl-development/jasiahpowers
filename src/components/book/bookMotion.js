// The same timing and alignment are used by the reader and the route flight.
export const BOOK_ALIGN_MS = 360
export const BOOK_OPEN_MS = 920

export function captureBookPose(pose, spin) {
  return [pose, spin].map(element => getComputedStyle(element).transform)
}

export function alignBook(pose, spin, matrices) {
  return [pose, spin].map((element, i) => element.animate(
    [{ transform: matrices[i] }, { transform: i === 0 ? 'rotateX(7deg)' : 'rotateY(0deg)' }],
    { duration: BOOK_ALIGN_MS, fill: 'both', easing: 'cubic-bezier(.22,.7,.25,1)' }
  ))
}
