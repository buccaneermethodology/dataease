export type FilterPasteRendererFamily = 'g2' | 's2' | 'indicator' | 'rich-text' | 'picture-group'

// 组件映射留在 renderer 中，这里只表达共享的 library 能力。
export function filterPasteRendererFamily(library: unknown): FilterPasteRendererFamily | null {
  switch (library) {
    case 'g2':
    case 'l7':
    case 'l7plot':
      return 'g2'
    case 's2':
    case 'indicator':
    case 'rich-text':
    case 'picture-group':
      return library
    default:
      return null
  }
}

export const supportsMvpFilterPaste = (library: unknown) =>
  filterPasteRendererFamily(library) !== null
