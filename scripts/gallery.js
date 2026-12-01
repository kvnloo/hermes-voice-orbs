import { lanesKitOrb } from 'host-orb-adapter'
import { orbCatalog } from '../src/catalog.js'
import { accessibleMount } from '../src/renderer.js'

const ids = orbCatalog({ lanesKitOrb })
const states = ['idle', 'listening', 'thinking', 'speaking']
let handles = []
window.gallery = {
  ids: ids.map(orb => orb.id),
  mount(filter, size) {
    for (const handle of handles) handle.destroy()
    handles = []
    document.querySelector('main').replaceChildren()
    for (const orb of ids.filter(orb => !filter || orb.id === filter)) {
      const row = document.createElement('section')
      const title = document.createElement('h2')
      title.textContent = orb.label
      row.append(title)
      document.querySelector('main').append(row)
      for (const state of states) {
        const figure = document.createElement('figure')
        figure.dataset.orb = orb.id
        figure.dataset.state = state
        const element = document.createElement('div')
        element.className = 'orb'
        element.style.cssText = `width:${size}px;height:${size}px`
        const caption = document.createElement('figcaption')
        caption.textContent = state
        figure.append(element, caption)
        row.append(figure)
        handles.push(accessibleMount(orb.mount)(element, { size, state, level: 0.65 }))
      }
    }
  },
  setLevel(level) { for (const handle of handles) handle.setLevel(level) },
  destroy() { for (const handle of handles.splice(0)) handle.destroy() }
}
