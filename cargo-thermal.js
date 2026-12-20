// Each case exchanges heat with its own finite support sample.
// The recorded contact from Cannon tick n controls thermal tick n+1.
export function cargoThermal(sdk, cases) {
  const bodies = [], links = []
  const indices = new Map()
  for (const { box } of cases) {
    const i = indices.size
    indices.set(box, i)
    bodies.push({ id: 'case'+i, temperatureK: 350, heatCapacityJPerK: 100 },
      { id: 'support'+i, temperatureK: 250, heatCapacityJPerK: 100 })
    links.push({ id: 'link'+i, from: 'case'+i, to: 'support'+i, conductanceWPerK: 10 })
  }
  const world = sdk.create(JSON.stringify({ schemaVersion: 1, hz: 60, upAxis: 'Y',
    modules: [{ type: 'thermal', bodies, links }, { type: 'contacts', connected: false }] }))
  let previous = new Set()
  let tick = 0
  return {
    afterStep(contacts) {
      world.step()
      tick++
      const touching = new Set()
      for (const { bi, bj, enabled } of contacts) {
        if (!enabled) continue
        const i = indices.get(bi.mass === 0 ? bj : bj.mass === 0 ? bi : null)
        if (i !== undefined) touching.add(i)
      }
      for (const [i, link] of links.entries()) {
        if (touching.has(i) !== previous.has(i))
          world.enqueue({ tick: tick+1, link: link.id, kind: 'contact', value: touching.has(i) })
      }
      previous = touching
    },
    read: world.readState,
    dispose: world.dispose,
  }
}
