export interface SvgImageLayer {
  element: Element
  source: string
  label: string
}

function extractBackgroundImageUrl(element: Element): string {
  const style = element.getAttribute('style') ?? ''
  const match = /background(?:-image)?\s*:[^;]*url\(\s*['"]?([^'"\s)]+)['"]?\s*\)/i.exec(style)
  return match?.[1]?.trim() ?? ''
}

export function collectSvgImageLayers(roots: readonly Element[]): SvgImageLayer[] {
  const seen = new Set<Element>()
  const layers: SvgImageLayer[] = []

  const orderedRoots = [...roots].sort((left, right) => (
    left === right ? 0 : left.compareDocumentPosition(right) & 4 ? -1 : 1
  ))
  const selector = 'svg image, svg feImage, svg foreignObject img, svg [style*="background"]'
  for (const root of orderedRoots) {
    const candidates = root.matches(selector)
      ? [root, ...root.querySelectorAll(selector)]
      : Array.from(root.querySelectorAll(selector))
    for (const node of candidates) {
      if (seen.has(node)) continue
      const tag = node.tagName.toLowerCase()
      const source = tag === 'img'
        ? (node.getAttribute('src')?.trim() || '')
        : (tag === 'image' || tag === 'feimage')
          ? (node.getAttribute('href')?.trim() || node.getAttribute('xlink:href')?.trim() || '')
          : extractBackgroundImageUrl(node)
      if ((tag !== 'image' && tag !== 'feimage') && !source) continue
      seen.add(node)
      layers.push({
        element: node,
        source,
        label: node.getAttribute('aria-label')?.trim()
          || node.getAttribute('alt')?.trim()
          || node.getAttribute('title')?.trim()
          || '',
      })
    }
  }

  return layers
}
