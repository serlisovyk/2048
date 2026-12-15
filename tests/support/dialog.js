export const queueDialogCloseEvent = () => {
  const nativeClose = HTMLDialogElement.prototype.close

  HTMLDialogElement.prototype.close = function close(...args) {
    const nativeDispatch = this.dispatchEvent

    this.dispatchEvent = (event) => {
      if (event.type !== 'close') return nativeDispatch.call(this, event)

      setTimeout(() => nativeDispatch.call(this, event), 0)

      return true
    }

    try {
      nativeClose.apply(this, args)
    } finally {
      delete this.dispatchEvent
    }
  }
}
