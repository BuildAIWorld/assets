import { cpSync, readdirSync } from 'node:fs'
for (const file of readdirSync('system', { recursive: true })) {
  if (/\.(jpg|svg)$/.test(file) && !file.startsWith('static/'))
    cpSync('system/' + file, 'dist/system/' + file)
}
