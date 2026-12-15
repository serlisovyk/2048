export const readJson = (key) => JSON.parse(localStorage.getItem(key))

export const writeJson = (key, value) => {
  localStorage.setItem(key, JSON.stringify(value))
}
