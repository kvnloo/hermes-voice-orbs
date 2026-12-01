import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { build } from 'esbuild'

const compiled = await build({
  entryPoints: ['src/plugin.js'], bundle: true, format: 'esm', platform: 'node', write: false,
  plugins: [{ name: 'host-fixture', setup(builder) {
    builder.onResolve({ filter: /^(?:@hermes\/plugin-sdk|react\/jsx-runtime)$/ }, args => ({ path: args.path, namespace: 'sdk' }))
    builder.onLoad({ filter: /.*/, namespace: 'sdk' }, () => ({ contents: 'export const jsx = (type, props) => ({ type, props }); export const jsxs = jsx' }))
  }}]
})
const { default: plugin, registerVoiceOrbs } = await import(`data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`)

function fixture() {
  const registrations = []
  const notices = []
  return {
    registrations, notices,
    ctx: { register: contribution => registrations.push(contribution) },
    host: { host: { notify: ({ message }) => notices.push(message) } }
  }
}

test('old SDK displays a compatibility note and does not register renderers or commands', () => {
  const { ctx, host, registrations, notices } = fixture()
  registerVoiceOrbs(ctx, host)
  assert.equal(registrations.length, 1)
  assert.equal(registrations[0].area, 'appearance.extra')
  assert.match(registrations[0].render().props.children, /needs Hermes Desktop with orb support/)
  assert.equal(notices[0], registrations[0].render().props.children)
})

test('settings and command palette use the same namespaced host preference', () => {
  const { ctx, host, registrations } = fixture()
  const saved = new Map()
  Object.assign(host, {
    APPEARANCE_AREAS: { extra: 'appearance.extra' }, PALETTE_AREA: 'palette',
    DEFAULT_ORB_ID: 'default', ORB_RENDERER_AREA: 'orbs.renderers',
    lanesKitOrb: () => ({ mount() {} }),
    $activeOrbId: { get: () => saved.get('orb') }, useValue: atom => atom.get(),
    setActiveOrb: value => saved.set('orb', value),
    Select: 'fixture-select', SelectTrigger: 'button', SelectContent: 'div', SelectValue: 'span', SelectItem: 'option'
  })
  registerVoiceOrbs(ctx, host)
  const orbs = registrations.filter(item => item.area === 'orbs.renderers')
  assert.deepEqual(orbs.map(orb => orb.id), ['thinking-orbs', 'ice-orb', 'jarvis-orb', 'webkubor', 'lalia', 'orbloom'])
  const palette = registrations.filter(item => item.area === 'palette')
  assert.equal(palette.length, orbs.length + 1)
  const picker = registrations.find(item => item.id === 'picker').render().type
  const select = () => picker().props.children.find(item => item.type === 'fixture-select').props
  palette.find(item => item.data.label === 'Voice orb: Lalia Silk').data.run()
  assert.equal(select().value, 'hermes-voice-orbs:lalia')
  select().onValueChange('hermes-voice-orbs:ice-orb')
  assert.equal(palette.find(item => item.data.label === 'Voice orb: Ice Orb').data.detail(), 'Selected')
  palette.find(item => item.data.label === 'Voice orb: Built-in indicator').data.run()
  assert.equal(select().value, 'default')
})

test('installable package and Desktop opt-in share an identity', async () => {
  assert.match(await readFile('plugin.yaml', 'utf8'), new RegExp(`^name: ${plugin.id}$`, 'm'))
  assert.equal(plugin.defaultEnabled, false)
})
