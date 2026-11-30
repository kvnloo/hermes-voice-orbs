import { AgentOrb, css as agentOrbCss } from 'ai-orb'
import { OrbEngine } from 'lalia'
import { silk } from 'lalia/variants'
import { mountVoiceOrb } from 'lanes-kit'
import { createOrb } from 'orbloom'

const webkuborState = { idle: 'idle', listening: 'asking', thinking: 'thinking', speaking: 'working', tool: 'working' }
const voiceState = state => state === 'tool' ? 'thinking' : state

function canvasOrb(create, contextType) {
  return (el, init) => {
    const canvas = el.ownerDocument.createElement('canvas')
    canvas.style.cssText = 'display:block;width:100%;height:100%'
    el.append(canvas)
    try {
      const renderer = create(canvas, init)
      if (contextType && !canvas.getContext(contextType)) {
        renderer.destroy()
        throw new Error('This orb requires WebGL2')
      }
      return renderer
    } catch (error) {
      canvas.remove()
      throw error
    }
  }
}

function mountWebkubor(el, { size, state }) {
  const shadow = el.attachShadow({ mode: 'open' })
  const style = el.ownerDocument.createElement('style')
  style.textContent = agentOrbCss
  const holder = el.ownerDocument.createElement('span')
  shadow.append(style, holder)
  const orb = new AgentOrb(holder, { size, state: webkuborState[state], injectStyle: false })
  orb.el.tabIndex = -1
  orb.el.disabled = true
  return { setState: next => orb.set(webkuborState[next]), destroy: () => orb.destroy() }
}

const mountLalia = canvasOrb((canvas, { state, level: initial }) => {
  let level = initial
  const sample = () => level
  const orb = new OrbEngine(canvas, { variant: silk, state: voiceState(state), input: sample, output: sample })
  return {
    setState: next => orb.setState(voiceState(next)),
    setLevel: next => { level = next },
    destroy: () => orb.destroy()
  }
}, 'webgl2')

const mountOrbloom = canvasOrb((canvas, { state }) => {
  const orb = createOrb(canvas, { state: voiceState(state), quality: 'low' })
  return {
    setState: next => orb.setState(voiceState(next)),
    setLevel: next => orb.setAudioLevel(next),
    destroy: () => orb.destroy()
  }
})

const entry = (id, label, mount) => ({ id, label, mount })

export function orbCatalog({ lanesKitOrb }) {
  return [
    ...[
      ['thinking-orbs', 'Thinking Orbs'],
      ['ice-orb', 'Ice Orb'],
      ['jarvis-orb', 'Jarvis Orb']
    ].map(([id, label]) => entry(id, label, lanesKitOrb(mountVoiceOrb, { orb: id, label }).mount)),
    entry('webkubor', 'Webkubor', mountWebkubor),
    entry('lalia', 'Lalia Silk', mountLalia),
    entry('orbloom', 'Orbloom', mountOrbloom)
  ]
}
