const breathingStates = new Set(['listening', 'speaking'])
const stillMark = { idle: '•', listening: '◉', thinking: '…', speaking: '◖', tool: '✦' }
const normalize = value => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0

export function accessibleMount(mount) {
  return (container, { size, state: initialState, level: initialLevel }) => {
    const doc = container.ownerDocument
    const motion = doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)')
    const host = doc.createElement('span')
    host.style.cssText = 'display:grid;place-items:center;width:100%;height:100%;pointer-events:none'
    host.setAttribute('aria-hidden', 'true')
    container.append(host)

    let state = initialState
    let level = normalize(initialLevel)
    let renderer

    const paint = () => {
      if (motion.matches) {
        host.textContent = stillMark[state]
      } else {
        host.style.transform = breathingStates.has(state) ? `scale(${1 + level * 0.2})` : ''
        renderer?.setLevel?.(breathingStates.has(state) ? level : 0)
      }
    }

    const swap = () => {
      renderer?.destroy()
      renderer = undefined
      host.replaceChildren()
      host.style.transform = ''
      if (motion.matches) {
        host.style.fontSize = `${size * 0.86}px`
        host.style.lineHeight = '1'
      } else {
        const inner = doc.createElement('span')
        inner.style.cssText = 'display:block;width:100%;height:100%'
        host.append(inner)
        renderer = mount(inner, { size, state, level: breathingStates.has(state) ? level : 0 })
      }
      paint()
    }

    try {
      swap()
    } catch (error) {
      host.remove()
      throw error
    }
    const onPreference = () => {
      try {
        swap()
      } catch {
        host.textContent = stillMark[state]
      }
    }
    motion.addEventListener('change', onPreference)
    return {
      setState(next) {
        state = next
        renderer?.setState(next)
        paint()
      },
      setLevel(next) {
        level = normalize(next)
        paint()
      },
      destroy() {
        motion.removeEventListener('change', onPreference)
        try {
          renderer?.destroy()
        } finally {
          host.remove()
        }
      }
    }
  }
}
