import * as T from 'three'

const channels = [
  ['O₂   /   GAS EXCHANGE', '#63e9cd', 20.9, '%'],
  ['H₂O  /   FILTRATION', '#ffbc70', 4.62, 'L/S'],
  ['PAR  /   CANOPY', '#95ceff', 312, 'µmol'],
]

export function instruments() {
  const face = document.createElement('canvas')
  face.width = face.height = 256
  const dial = face.getContext('2d')
  dial.fillStyle = '#dfded1'
  dial.fillRect(0, 0, 256, 256)
  dial.translate(128, 128)
  dial.textAlign = 'center'
  dial.font = 'bold 23px monospace'
  dial.fillStyle = '#142632'
  dial.fillText('bar', 0, 68)
  for (let tick = 0; tick <= 40; tick++) {
    const angle = (tick - 20) * Math.PI * 0.0375
    if (tick >= 34) dial.fillStyle = '#ba3a12'
    dial.save()
    dial.rotate(angle)
    dial.fillRect(-2, -121, 4, tick % 5 === 0 ? 24 : 12)
    dial.restore()
    if (tick % 5 === 0)
      dial.fillText(tick / 5, 76 * Math.sin(angle), 8 - 76 * Math.cos(angle))
  }
  const gauge = new T.MeshBasicMaterial({ map: new T.CanvasTexture(face) })
  gauge.map.colorSpace = T.SRGBColorSpace
  const monitors = channels.map(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 256
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return new T.MeshBasicMaterial({ map, color: new T.Color(1.4, 1.4, 1.4) })
  })
  let last = -1
  function update(time) {
    if (time - last < 0.125) return
    last = time
    for (const [index, material] of monitors.entries()) {
      const ctx = material.map.image.getContext('2d')
      const [name, color, base, unit] = channels[index]
      const signal = (t) =>
        Math.sin(t * (1.3 + index)) * 0.7 + Math.sin(t * 3.7) * 0.3
      ctx.fillStyle = '#041016'
      ctx.fillRect(0, 0, 512, 256)
      ctx.fillStyle = '#14282d'
      for (let i = 0; i < 512; i += 16) {
        ctx.fillRect(i, 0, 1, 256)
        ctx.fillRect(0, i, 512, 1)
      }
      ctx.font = 'bold 17px monospace'
      ctx.fillStyle = color
      ctx.fillText(name, 18, 32)
      ctx.font = '13px monospace'
      ctx.fillText(
        'SELENE     /   ' + (index + 1).toString().padStart(2, '0'),
        354,
        30,
      )
      ctx.lineWidth = 2
      ctx.strokeStyle = color
      ctx.beginPath()
      const scan = signal(time)
      if (index === 0) {
        for (let i = 0; i < 293; i++)
          ctx.lineTo(20 + i, 133 + signal(time + (i - 293) * 0.076) * 52)
      } else if (index === 1) {
        for (let i = 0; i < 29; i++) {
          ctx.fillRect(21 + i * 10, 198, 6, -72 - signal(time + i * 0.7) * 54)
        }
      } else {
        for (let i = 0; i < 5; i++) {
          ctx.moveTo(155 + 15 * i, 135)
          ctx.arc(155, 135, 15 * i, 0, Math.PI * 2)
        }
        ctx.moveTo(155, 135)
        ctx.lineTo(155 + 62 * Math.cos(time), 135 + 62 * Math.sin(time))
        for (let i = 0; i < 13; i++)
          ctx.fillRect(
            155 + Math.sin(i * 1.8) * 47,
            135 + Math.cos(i * 2.1) * 39,
            4,
            4,
          )
      }
      ctx.stroke()
      ctx.font = 'bold 40px monospace'
      ctx.fillText(
        (base * (1 + 0.006 * scan)).toFixed(index === 1 ? 2 : 1),
        347,
        126,
      )
      ctx.font = '16px monospace'
      ctx.fillText(unit, 348, 151)
      ctx.fillText('● ONLINE', 348, 192)
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = i < 12 + scan * 2 ? color : '#274047'
        ctx.fillRect(18 + i * 30, 224, 25, 5)
      }
      material.map.needsUpdate = true
    }
  }
  update(0)
  return { monitors, gauge, update }
}
