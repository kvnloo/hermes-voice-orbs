# Voice Orbs for Hermes Desktop

Choose the animation Hermes shows beside voice and agent activity. Voice Orbs uses the level Desktop already measures; it does not request microphone access or send audio anywhere.

## Install and choose an orb

1. Use a Hermes Desktop build that includes [the orb selection SDK export](https://github.com/kvnloo/hermes-agent/commit/0870225c4141130316f2ece42e83569035bc08f1). This fork revision includes both microphone and playback levels.
2. Run `hermes plugins install kvnloo/hermes-voice-orbs`. To try the draft before it merges, add `--ref` followed by the full commit SHA from the pull request.
3. Enable **Voice Orbs** in Desktop under **Capabilities → Plugins**. It starts off.
4. Open **Settings → Plugins → Voice Orbs**. Or open the main command palette with **⌘K** on macOS or **Ctrl+K** on Linux and Windows, then search for `Voice orb`. If the palette opens in Settings search, select **Back / Settings** first. Choose an orb, then start a voice recording. Desktop remembers your choice after restart. Select **Built-in indicator** to undo the visual change without disabling the plugin.

On a Desktop without the orb SDK, the settings page explains why it cannot apply an orb. The built-in indicator stays in place. With the OS reduced-motion preference on, Voice Orbs uses a still state marker and stops its animation and audio-driven motion.

## Add an orb

Add one entry to `src/catalog.js` with a stable `id`, a visible `label`, and `mount(element, { size, state, level })`. Return `setState(state)`, optional `setLevel(level)`, and `destroy()`. The picker and palette both read this catalog. For a lanes-kit orb, use `lanesKitOrb(mountVoiceOrb, { orb, label })`. Pass Desktop's normalized level to the library if it accepts one. Do not open an audio stream or change the host.

Pin the library in `package-lock.json` and add its licence below and in `desktop/THIRD-PARTY-NOTICES.txt`. Run `npm ci`, `npm test`, and `npm run build`. Commit the rebuilt `desktop/plugin.js` so installation needs no Node toolchain. For rendered checks, set `HERMES_DESKTOP_SRC` to the matching Hermes fork checkout and run `npm run test:render` with Chrome installed.

## Desktop verification

The Linux Electron test on the linked Desktop revision installed the package from GitHub, selected orbs through Settings and the command palette, and reopened Desktop to confirm the saved choice. An injected microphone stream and loopback PCM exercised Desktop's audio paths. A mock inference server supplied the reply. No hosted model or physical microphone was used.

The speaking benchmark ran one orb at a time in Desktop's 20 × 20 CSS pixel slot at 1× scale. Boat used ANGLE Vulkan with the SwiftShader software renderer. Each orb ran for two 10-second samples, in forward and reverse order. The ranges below show the median and p95 time spent inside the orb's animation callback in each sample. The callback count measures animation work, not distinct displayed frames. The timings exclude deferred paint, compositing, and GPU completion.

| Orb | Callbacks/s | Median draw (ms) | p95 draw (ms) | 8 ms p95 budget |
| --- | ---: | ---: | ---: | --- |
| Thinking Orbs | 59.9 | 0.1–0.2 | 1.8 | Pass |
| Ice Orb | 59.9 | 0.1 | 0.3–0.4 | Pass |
| Jarvis Orb | 59.9 | 0.1–0.2 | 0.6 | Pass |
| Webkubor | 59.9 | 0.2–0.3 | 0.4 | Pass |
| Lalia Silk | 59.9 | <0.1–0.1 | 0.2 | Pass |
| Orbloom | 59.9 | 4.3–4.4 | 5.6–5.7 | Pass |

## Licences

| Orb | Library or adapter | Licence |
| --- | --- | --- |
| Thinking Orbs | [thinking-orbs](https://github.com/Jakubantalik/thinking-orbs) 0.3.2 via [lanes-kit](https://github.com/kvnloo/lanes-kit/tree/6db245250cf3f6737feab357bc39af06d22d5546) | MIT |
| Ice Orb | [ice-orb](https://github.com/kvnloo/ice-orb/tree/9df5a62c7e6d5a6b6d24216837c6a21a3e64fda3) via lanes-kit | MIT |
| Jarvis Orb | lanes-kit's vector adapter, based on [Jarvis Orb](https://github.com/TheStack-ai/jarvis-orb) | MIT |
| Webkubor | [ai-orb](https://github.com/webkubor/ai-orb) 4.0.0 | MIT |
| Lalia Silk | [lalia](https://github.com/mbenhard/lalia) 0.2.0 | MIT |
| Orbloom | [orbloom](https://github.com/rickybharti/orbloom) 0.1.0 | MIT |

The last three come from [Awesome Voice Animation Kits](https://github.com/kvnloo/awesome-voice-animation-kits). Lalia Silk needs WebGL2; Orbloom needs WebGL. Desktop's built-in indicator remains available if graphics initialization fails.
