import * as sdk from '@hermes/plugin-sdk'
import { jsx, jsxs } from 'react/jsx-runtime'
import { orbCatalog } from './catalog.js'
import { accessibleMount } from './renderer.js'

const id = 'hermes-voice-orbs'
const compatibility = 'Voice Orbs needs Hermes Desktop with orb support. The built-in voice indicator is unchanged.'

export function registerVoiceOrbs(ctx, host = sdk, catalog = orbCatalog) {
  const showSettings = (pageId, render) => {
    if (ctx.registerSettingsPage) {
      ctx.registerSettingsPage({ id: pageId, title: 'Voice Orbs', icon: 'mic', render })
    } else {
      ctx.register({ id: pageId, area: host.APPEARANCE_AREAS?.extra ?? 'appearance.extra', render })
    }
  }
  if (host.ORB_RENDERER_AREA !== 'orbs.renderers' || typeof host.lanesKitOrb !== 'function' ||
      typeof host.setActiveOrb !== 'function' || typeof host.$activeOrbId?.get !== 'function') {
    showSettings('compatibility', () => jsx('p', { role: 'note', children: compatibility }))
    host.host?.notify?.({ kind: 'info', message: compatibility })
    return
  }

  const orbs = catalog(host)
  const options = [
    { value: host.DEFAULT_ORB_ID, label: 'Built-in indicator' },
    ...orbs.map(orb => ({ value: `${id}:${orb.id}`, label: orb.label }))
  ]
  const selected = active => options.some(option => option.value === active) ? active : options[1].value
  for (const orb of orbs) {
    ctx.register({ id: orb.id, area: host.ORB_RENDERER_AREA, data: { label: orb.label, mount: accessibleMount(orb.mount) } })
  }

  function Picker() {
    const value = selected(host.useValue(host.$activeOrbId))
    return jsxs('section', {
      className: 'flex flex-col gap-2 border-t border-border py-4',
      'aria-labelledby': 'voice-orbs-heading',
      children: [
        jsx('h3', { id: 'voice-orbs-heading', className: 'text-sm font-medium', children: 'Voice orb' }),
        jsxs(host.Select, {
          value,
          onValueChange: host.setActiveOrb,
          children: [
            jsx(host.SelectTrigger, { 'aria-labelledby': 'voice-orbs-heading', className: 'w-full max-w-xs', children: jsx(host.SelectValue, {}) }),
            jsx(host.SelectContent, { children: options.map(option => jsx(host.SelectItem, { value: option.value, children: option.label }, option.value)) })
          ]
        }),
        jsx('p', { className: 'text-xs text-muted-foreground', children: 'Changes the indicator beside voice and agent activity. Reduced motion uses a still indicator.' })
      ]
    })
  }

  showSettings('picker', () => jsx(Picker, {}))
  for (const option of options) {
    const commandId = `use-${option.value.split(':').at(-1)}`
    ctx.register({
      id: commandId,
      area: host.PALETTE_AREA,
      data: {
        id: `${id}:${commandId}`,
        label: `Voice orb: ${option.label}`,
        keywords: ['voice', 'orb', 'microphone', 'appearance'],
        detail: () => selected(host.$activeOrbId.get()) === option.value ? 'Selected' : '',
        run: () => host.setActiveOrb(option.value)
      }
    })
  }
}

export default { id, name: 'Voice Orbs', defaultEnabled: false, register: registerVoiceOrbs }
