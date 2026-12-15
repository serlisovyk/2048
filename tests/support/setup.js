import { register } from 'node:module'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import { queueDialogCloseEvent } from './dialog.js'

register('./css-stub.js', import.meta.url)

GlobalRegistrator.register()

queueDialogCloseEvent()
