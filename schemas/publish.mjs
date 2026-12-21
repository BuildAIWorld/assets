import {
  constants,
  openSync,
  closeSync,
  fstatSync,
  readSync,
  writeFileSync,
  renameSync,
  unlinkSync,
} from 'node:fs'
import { join } from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
export function read(path, limit) {
  const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK)
  try {
    const stat = fstatSync(fd)
    if (!stat.isFile() || stat.nlink !== 1 || stat.size > limit) throw Error('Invalid input file')
    const bytes = Buffer.alloc(stat.size)
    if (readSync(fd, bytes) !== bytes.length) throw Error('Incomplete file')
    return bytes
  } finally {
    closeSync(fd)
  }
}

export function contentFile(data) {
  return { data, sha256: createHash('sha256').update(data).digest('hex'), length: data.length }
}

// Publish a pointer only after every immutable file is present.
export function publish(root, name, record, files, parse, limit) {
  return publishBatch(root, [{ name, record, files, parse, limit }])[0]
}

// One writer for all preflight checks. Each catalog still changes independently.
export function publishBatch(root, groups) {
  const lock = join(root, '.cottage.lock')
  writeFileSync(lock, '', { flag: 'wx' })
  try {
    const pending = groups.map(({ name, record, parse, limit }) => {
      const next = parse(record)
      const current = join(root, name)
      let old
      try {
        old = read(current, limit)
      } catch (error) {
        if (error.code !== 'ENOENT') throw error
      }
      if (old && parse(old).revision >= next.revision) throw Error('Increase revision for ' + name)
      return { current, record, next }
    })
    for (const { files } of groups) {
      for (const { sha256, data } of files) {
        const target = join(root, sha256)
        try {
          writeFileSync(target, data, { flag: 'wx' })
        } catch (error) {
          if (error.code !== 'EEXIST' || !read(target, data.length).equals(data)) throw error
        }
      }
    }
    for (const { current, record } of pending) {
      const temp = current + '.' + randomUUID()
      writeFileSync(temp, record, { flag: 'wx' })
      try {
        renameSync(temp, current)
      } catch (error) {
        unlinkSync(temp)
        throw error
      }
    }
    return pending.map(({ next }) => next)
  } finally {
    unlinkSync(lock)
  }
}
