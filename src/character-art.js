const files = import.meta.glob('./assets/characters/*/{portrait,splash}.{png,webp,avif,jpg,jpeg}', {
  eager: true,
  import: 'default',
  query: '?url',
})

const formats = ['png', 'webp', 'avif', 'jpg', 'jpeg']

export function characterArt(id, kind) {
  const stem = `./assets/characters/${id}/${kind}`
  for (const extension of formats) {
    const url = files[`${stem}.${extension}`]
    if (url) return url
  }
}
