const covers = {
  umbrella: { icon: '☂', theme: 'theme-blue' },
  seed: { icon: '🌱', theme: 'theme-green' }
}

export function readingVisual(article) {
  return covers[article?.coverAsset] || { icon: '▤', theme: 'theme-blue' }
}
