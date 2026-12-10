const files = import.meta.glob('./assets/characters/*/{portrait,portrait-cutout,splash}.{png,webp,avif,jpg,jpeg}', {
  eager: true,
  import: 'default',
  query: '?url',
})

const formats = ['png', 'webp', 'avif', 'jpg', 'jpeg']

export function characterArt(id, kind) {
  const variants = kind === 'portrait' ? ['portrait-cutout', kind] : [kind]
  for (const name of variants) {
    for (const extension of formats) {
      const url = files[`./assets/characters/${id}/${name}.${extension}`]
      if (url) return url
    }
  }
}
