import { ipcRenderer } from 'electron'
import type { MedalApi } from '../shared/medals'

export const medalApi: MedalApi = {
  getMyMedals: () => ipcRenderer.invoke('medals:get-mine')
}
