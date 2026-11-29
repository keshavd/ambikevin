import * as THREE from 'three'

export const cardWidth = 3.9
export const cardHeight = 3.06

export const invitation = {
  names: 'Elena & Theo',
  date: 'Saturday, 14 May 2027',
  venue: 'Villa del Balbianello',
  location: 'Lenno, Lake Como, Italy',
}

export function invitationInk() {
  const canvas = document.createElement('canvas')
  const width = 1600
  const height = Math.round(width * cardHeight / cardWidth)
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')!
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8

  function paint() {
    context.clearRect(0, 0, width, height)
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.strokeStyle = '#ad8b55'
    context.lineWidth = 2
    context.strokeRect(36, 36, width - 72, height - 72)

    function line(text: string, y: number, font: string, maxWidth = 1380) {
      context.font = font
      context.fillText(text, width / 2, height * y, maxWidth)
    }

    function label(text: string, y: number, size: number, spacing: number, maxWidth: number) {
      context.font = `500 ${size}px Arial, sans-serif`
      const letters = [...text.toUpperCase()]
      const advances = letters.map(letter => context.measureText(letter).width + spacing)
      const lineWidth = advances.reduce((sum, advance) => sum + advance, 0) - spacing
      const scale = Math.min(1, maxWidth / lineWidth)
      context.save()
      context.translate((width - lineWidth * scale) / 2, y * height)
      context.scale(scale, 1)
      context.textAlign = 'left'
      let x = 0
      letters.forEach((letter, index) => {
        context.fillText(letter, x, 0)
        x += advances[index]
      })
      context.restore()
    }

    context.fillStyle = '#692c3c'
    label('Please save the date', .125, 53, 8, 1100)
    context.fillStyle = '#511d30'
    line(invitation.names, .255, '200px "Pinyon Script", Georgia, serif')
    context.fillStyle = '#692c3c'
    label('Are getting married', .378, 47, 8, 1100)

    context.beginPath()
    context.moveTo(width / 2 - 75, height * .434)
    context.lineTo(width / 2 + 75, height * .434)
    context.lineWidth = 3
    context.stroke()

    context.fillStyle = '#511d30'
    line(invitation.date, .513, 'bold 86px Georgia, serif')
    line('mark your calendar', .584, 'italic 61px Georgia, serif')
    line(invitation.venue, .665, 'bold 82px Georgia, serif')
    line(invitation.location, .737, 'italic 64px Georgia, serif')
    context.fillStyle = '#692c3c'
    label('Formal invitation to follow', .817, 44, 5, 900)
    texture.needsUpdate = true
  }

  paint()
  return { paint, texture }
}
