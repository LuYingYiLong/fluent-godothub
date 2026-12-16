import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import png2icons from 'png2icons'

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url))
const projectDirectory = path.resolve(scriptDirectory, '..')
const source = fs.readFileSync(path.join(projectDirectory, 'resources/icon.png'))
const outputDirectory = path.join(projectDirectory, 'build')

const icns = png2icons.createICNS(source, png2icons.BICUBIC, 0)
const ico = png2icons.createICO(source, png2icons.BICUBIC, 0, false, true)

if (!icns || !ico) {
  throw new Error('Icon conversion failed, please check the source PNG')
}

fs.writeFileSync(path.join(outputDirectory, 'icon.icns'), icns)
fs.writeFileSync(path.join(outputDirectory, 'icon.ico'), ico)
console.log('build/icon.icns and build/icon.ico have been generated')
