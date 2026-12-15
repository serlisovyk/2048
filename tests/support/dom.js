export const appendElement = (tagName, parent = document.body) => {
  const element = document.createElement(tagName)

  parent.append(element)

  return element
}

export const nextTask = () => new Promise((resolve) => setTimeout(resolve, 0))

export const pressKey = (target, init) => {
  const event = new KeyboardEvent('keydown', {
    bubbles: true,
    cancelable: true,
    ...init,
  })

  target.dispatchEvent(event)

  return event
}

export const dispatchPointer = (target, type, init) => {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      isPrimary: true,
      button: 0,
      pointerId: 1,
      ...init,
    }),
  )
}

export const swipe = (target, deltaX, deltaY, init = {}) => {
  dispatchPointer(target, 'pointerdown', { clientX: 100, clientY: 100, ...init })
  dispatchPointer(target, 'pointerup', {
    clientX: 100 + deltaX,
    clientY: 100 + deltaY,
    ...init,
  })
}
