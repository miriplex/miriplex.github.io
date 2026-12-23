// The H.264 stream is in display order. Each six-frame group starts with
// an independent keyframe, so a reverse scroll never rewinds the whole film.
const group = 6
const last = 256
const config = { codec: 'avc1.640020', optimizeForLatency: true }

export async function loadLens(canvas, schedule, fallback, signal) {
  if (!(await VideoDecoder.isConfigSupported(config)).supported) return
  const response = await fetch('assets/motion/lens.h264', { signal, priority: 'low' })
  if (!response.ok) return
  const data = new Uint8Array(await response.arrayBuffer())
  // Annex B access unit delimiters separate the encoded Blender poses.
  const offsets = []
  for (let i = 4; i < data.length; i++) {
    if (data[i] === 9 && data[i - 1] === 1 && !data[i - 2] && !data[i - 3] && !data[i - 4]) {
      offsets.push(i - 4)
    }
  }
  if (offsets.length !== last + 1 || signal.aborted) return
  offsets.push(data.length)
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) return
  const frames = new Map()
  const pending = new Set()
  let painted = 0
  const decoder = new VideoDecoder({
    output(frame) {
      const i = Math.round((frame.timestamp * 60) / 1e6)
      pending.delete(i)
      frames.get(i)?.close()
      frames.set(i, frame)
      schedule()
    },
    error: fallback,
  })
  decoder.configure(config)

  function release() {
    frames.forEach((frame) => frame.close())
    frames.clear()
    if (decoder.state !== 'closed') decoder.close()
  }
  signal.addEventListener('abort', release, { once: true })

  function prepare(first) {
    if (first < 0 || first > last || pending.has(first) || frames.has(first)) return
    if (decoder.decodeQueueSize > group) return
    for (let i = first; i < first + group && i <= last; i++) {
      pending.add(i)
      decoder.decode(
        new EncodedVideoChunk({
          type: i === first ? 'key' : 'delta',
          timestamp: Math.round((i * 1e6) / 60),
          data: data.subarray(offsets[i], offsets[i + 1]),
        }),
      )
    }
  }

  function draw(pos) {
    if (pos === painted) return
    const low = Math.floor(pos)
    const a = frames.get(low)
    const b = frames.get(Math.ceil(pos))
    if (a && b) {
      ctx.drawImage(a, 0, 0)
      // At trackpad speeds one source frame spans several scroll events.
      if (b !== a) {
        ctx.globalAlpha = pos - low
        ctx.drawImage(b, 0, 0)
        ctx.globalAlpha = 1
      }
      painted = pos
    } else {
      // A fast swipe may overtake the decoder. Present the closest ready
      // pose along the way, never one behind us or past the target.
      let best = painted
      for (const i of frames.keys()) {
        if ((i - best) * (pos - i) > 0) best = i
      }
      if (best === painted) return
      ctx.drawImage(frames.get(best), 0, 0)
      painted = best
    }
    return painted / last
  }

  return function paint(progress, settled) {
    const pos = progress * last
    const center = Math.floor(pos / group) * group
    const ahead = pos < painted ? -group : group
    const edge = progress === 0 || progress === 1
    if (edge) painted = pos
    const result = edge ? undefined : draw(settled ? Math.round(pos) : pos)
    // Keep only the current group and its neighbors. At rest the two
    // high-resolution posters take over and release all decoded surfaces.
    for (const [i, frame] of frames) {
      if (edge || i < center - group || i >= center + 2 * group) {
        frame.close()
        frames.delete(i)
      }
    }
    if (!edge) {
      prepare(center)
      prepare(center + ahead)
      prepare(center - ahead)
    }
    return result
  }
}
