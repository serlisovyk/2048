import { SAVED_GAME_VERSION, STORAGE_KEYS } from '../constants.js'

export class SavedGameController {
  static #SAVE_UPGRADES = Object.freeze({})

  #storage
  #upgrades

  constructor({ storage, upgrades = SavedGameController.#SAVE_UPGRADES }) {
    this.#storage = storage
    this.#upgrades = upgrades
  }

  read() {
    let saved = this.#storage.getJson(STORAGE_KEYS.SAVED_GAME)

    while (SavedGameController.#isOlder(saved)) {
      const upgrade = this.#upgrades[saved.version]

      if (!upgrade) return null

      saved = upgrade(saved)
    }

    if (saved?.version !== SAVED_GAME_VERSION) return null

    return saved
  }

  save(state) {
    this.#storage.setJson(STORAGE_KEYS.SAVED_GAME, {
      version: SAVED_GAME_VERSION,
      ...state,
    })
  }

  clear() {
    this.#storage.remove(STORAGE_KEYS.SAVED_GAME)
  }

  static #isOlder(saved) {
    return Number.isInteger(saved?.version) && saved.version < SAVED_GAME_VERSION
  }
}
