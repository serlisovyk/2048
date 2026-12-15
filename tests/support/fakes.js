import { mock } from 'node:test'

export const createFake = (methodNames, properties = {}) => ({
  ...properties,
  ...Object.fromEntries(methodNames.map((name) => [name, mock.fn()])),
})

export const createMediaQuery = (matches) => {
  const query = new EventTarget()

  query.matches = matches

  return query
}

export const answerWith = (confirmDialogView, isConfirmed) => {
  confirmDialogView.ask.mock.mockImplementation(async () => isConfirmed)
}
