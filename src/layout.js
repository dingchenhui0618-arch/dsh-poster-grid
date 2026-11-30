// Deterministic layout engine for dsh-poster-grid.
//
// The host owns every number that decides where a cell, a crop, or a number
// badge goes. The browser only paints what this file returns. Keeping the math
// here has three consequences worth stating up front:
//
//   1. the same plan can be rendered at 1080 / 1440 / 2048 px without drifting;
//   2. crop rectangles can be tested without a DOM or a canvas; and
//   3. the client sends image dimensions, never image pixels.
//
// Coordinates come in two flavours:
//   - design pixels: the 1080 px reference canvas (cells, margins, font sizes)
//   - normalised 0..1: everything the client needs to multiply by an output
//     size (dest rects, number anchors, radii)
//
// Ratios are width / height. A cell ratio of 4:5 is therefore 0.8, not 1.25.

export const DESIGN_WIDTH = 1080
export const MIN_IMAGES = 3
export const MAX_IMAGES = 9
export const MAX_BODY_BYTES = 64 * 1024
export const EXPORT_WIDTHS = Object.freeze([1080, 1440, 2048])

export const RATIOS = Object.freeze({
  '1:1': { label: '1:1', width: 1, height: 1 },
  '4:5': { label: '4:5', width: 4, height: 5 },
  '3:4': { label: '3:4', width: 3, height: 4 },
  '16:9': { label: '16:9', width: 16, height: 9 },
})

export const LAYOUTS = Object.freeze([
  { id: 'grid', label: '九宫格', hint: '3 列，末行居中' },
  { id: 'strip', label: '长图', hint: '单列，从上到下' },
])

export const NUMBER_STYLES = Object.freeze([
  { id: 'badge', label: '圆形徽标', hint: '实心圆 + 序号' },
  { id: 'index', label: '角落数字', hint: '大号数字压角' },
])

export const NUMBER_POSITIONS = Object.freeze([
  { id: 'top-left', label: '左上' },
  { id: 'top-right', label: '右上' },
  { id: 'bottom-left', label: '左下' },
  { id: 'bottom-right', label: '右下' },
])

export const NUMBER_ACCENTS = Object.freeze(['#D8FF4A', '#FF8A4C', '#7DD3FC', '#F5F3EE'])
export const BACKGROUNDS = Object.freeze(['#0A0A0B', '#F2EFE9', '#1B2026', '#2A1D18'])

const HEX_COLOR = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/
const ID_MAX = 120
const NAME_MAX = 200
const IMAGE_SIDE_MAX = 100000
const MAX_OUTPUT_HEIGHT = 32767

export class PlanError extends Error {
  constructor(message, field) {
    super(message)
    this.name = 'PlanError'
    this.field = field
  }
}

function fail(message, field) {
  throw new PlanError(message, field)
}

function asObject(value, field) {
  if (value === undefined || value === null) return {}
  if (typeof value !== 'object' || Array.isArray(value)) fail(field + ' 必须是对象', field)
  return value
}

function readInt(value, field, min, max, fallback) {
  if (value === undefined || value === null) {
    if (fallback !== undefined) return fallback
    fail(field + ' 必填', field)
  }
  if (typeof value !== 'number' || !Number.isInteger(value)) fail(field + ' 必须是整数', field)
  if (value < min || value > max) fail(field + ' 必须在 ' + min + ' 到 ' + max + ' 之间', field)
  return value
}

function readNumber(value, field, min, max) {
  if (typeof value !== 'number' || !Number.isFinite(value)) fail(field + ' 必须是数字', field)
  if (value < min || value > max) fail(field + ' 必须在 ' + min + ' 到 ' + max + ' 之间', field)
  return value
}

function readEnum(value, field, allowed, fallback) {
  if (value === undefined || value === null) {
    if (fallback !== undefined) return fallback
    fail(field + ' 必填', field)
  }
  if (typeof value !== 'string' || allowed.indexOf(value) < 0) {
    fail(field + ' 只能是 ' + allowed.join(' / '), field)
  }
  return value
}

function readBool(value, field, fallback) {
  if (value === undefined || value === null) return fallback
  if (typeof value !== 'boolean') fail(field + ' 必须是布尔值', field)
  return value
}

function readColor(value, field, fallback) {
  if (value === undefined || value === null) return fallback
  if (typeof value !== 'string' || !HEX_COLOR.test(value)) {
    fail(field + ' 必须是 #RGB 或 #RRGGBB', field)
  }
  if (value.length === 4) {
    return ('#' + value[1] + value[1] + value[2] + value[2] + value[3] + value[3]).toUpperCase()
  }
  return value.toUpperCase()
}

function readLabel(value, field, max) {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') fail(field + ' 必须是字符串', field)
  return value.length > max ? value.slice(0, max) : value
}

function readImages(raw) {
  if (!Array.isArray(raw)) fail('images 必须是数组', 'images')
  if (raw.length < MIN_IMAGES || raw.length > MAX_IMAGES) {
    fail('需要 ' + MIN_IMAGES + ' 到 ' + MAX_IMAGES + ' 张图片，收到 ' + raw.length + ' 张', 'images')
  }
  const seen = new Set()
  return raw.map(function (entry, index) {
    const image = asObject(entry, 'images[' + index + ']')
    const width = readNumber(image.width, 'images[' + index + '].width', 1, IMAGE_SIDE_MAX)
    const height = readNumber(image.height, 'images[' + index + '].height', 1, IMAGE_SIDE_MAX)
    const id = image.id === undefined || image.id === null
      ? 'image-' + (index + 1)
      : readLabel(image.id, 'images[' + index + '].id', ID_MAX)
    if (id.length === 0) fail('images[' + index + '].id 不能为空', 'images')
    if (seen.has(id)) fail('images 里的 id 不能重复：' + id, 'images')
    seen.add(id)
    return {
      id: id,
      width: width,
      height: height,
      name: readLabel(image.name, 'images[' + index + '].name', NAME_MAX),
    }
  })
}

function readWidths(value) {
  if (value === undefined || value === null) return EXPORT_WIDTHS.slice()
  if (!Array.isArray(value) || value.length === 0) {
    fail('widths 至少选择一档导出尺寸', 'options.widths')
  }
  const unique = []
  for (const width of value) {
    if (typeof width !== 'number' || EXPORT_WIDTHS.indexOf(width) < 0) {
      fail('widths 只支持 ' + EXPORT_WIDTHS.join(' / '), 'options.widths')
    }
    if (unique.indexOf(width) < 0) unique.push(width)
  }
  if (unique.length !== value.length) fail('widths 不能重复', 'options.widths')
  return EXPORT_WIDTHS.filter(function (width) { return unique.indexOf(width) >= 0 })
}

export function defaultOptions() {
  return {
    layout: 'grid',
    ratio: '4:5',
    margin: 48,
    gap: 16,
    fit: 'cover',
    background: '#0A0A0B',
    widths: EXPORT_WIDTHS.slice(),
    numbering: {
      enabled: true,
      style: 'badge',
      position: 'top-left',
      start: 1,
      pad: 2,
      accent: '#D8FF4A',
      ink: '#0A0A0B',
    },
  }
}

function readOptions(raw) {
  const options = asObject(raw, 'options')
  const numberingRaw = asObject(options.numbering, 'options.numbering')
  return {
    layout: readEnum(options.layout, 'options.layout', ['grid', 'strip'], 'grid'),
    ratio: readEnum(options.ratio, 'options.ratio', Object.keys(RATIOS), '4:5'),
    margin: readInt(options.margin, 'options.margin', 0, 240, 48),
    gap: readInt(options.gap, 'options.gap', 0, 120, 16),
    fit: readEnum(options.fit, 'options.fit', ['cover', 'contain'], 'cover'),
    background: readColor(options.background, 'options.background', '#0A0A0B'),
    widths: readWidths(options.widths),
    numbering: {
      enabled: readBool(numberingRaw.enabled, 'options.numbering.enabled', true),
      style: readEnum(numberingRaw.style, 'options.numbering.style', ['badge', 'index'], 'badge'),
      position: readEnum(
        numberingRaw.position,
        'options.numbering.position',
        NUMBER_POSITIONS.map(function (entry) { return entry.id }),
        'top-left',
      ),
      start: readInt(numberingRaw.start, 'options.numbering.start', 1, 99, 1),
      pad: readInt(numberingRaw.pad, 'options.numbering.pad', 1, 3, 2),
      accent: readColor(numberingRaw.accent, 'options.numbering.accent', '#D8FF4A'),
      ink: readColor(numberingRaw.ink, 'options.numbering.ink', '#0A0A0B'),
    },
  }
}

// Grid shape is a deliberate editorial choice, not just ceil(n/3):
//   3 -> 3x1, 4 -> 2x2, 5/6 -> 3x2, 7/8/9 -> 3x3.
// An incomplete last row is centred, which keeps 5, 7 and 8 from looking like a
// broken 3-column table.
export function gridShape(count, layout) {
  if (layout === 'strip') return { columns: 1, rows: count }
  if (count === 3) return { columns: 3, rows: 1 }
  if (count === 4) return { columns: 2, rows: 2 }
  return { columns: 3, rows: Math.ceil(count / 3) }
}

function fitCell(image, cell, cellWidth, cellHeight, canvasHeight, fit) {
  const imageAspect = image.width / image.height
  const cellAspect = cellWidth / cellHeight
  const source = { x: 0, y: 0, w: 1, h: 1 }
  let x = cell.x
  let y = cell.y
  let width = cellWidth
  let height = cellHeight

  if (fit === 'cover') {
    if (imageAspect > cellAspect) {
      const w = cellAspect / imageAspect
      source.x = (1 - w) / 2
      source.w = w
    } else if (imageAspect < cellAspect) {
      const h = imageAspect / cellAspect
      source.y = (1 - h) / 2
      source.h = h
    }
  } else if (imageAspect > cellAspect) {
    height = cellWidth / imageAspect
    y = cell.y + (cellHeight - height) / 2
  } else if (imageAspect < cellAspect) {
    width = cellHeight * imageAspect
    x = cell.x + (cellWidth - width) / 2
  }

  return {
    source: source,
    dest: {
      x: x / DESIGN_WIDTH,
      y: y / canvasHeight,
      w: width / DESIGN_WIDTH,
      h: height / canvasHeight,
    },
  }
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function outputHeight(canvasHeight, width) {
  return Math.max(1, Math.round(canvasHeight * width / DESIGN_WIDTH))
}

export function buildPlan(input) {
  const body = asObject(input, 'request')
  const rawImages = body.images
  if (!Array.isArray(rawImages)) fail('images 必须是数组', 'images')
  const count = body.count === undefined || body.count === null
    ? rawImages.length
    : readInt(body.count, 'count', MIN_IMAGES, MAX_IMAGES)
  if (count < MIN_IMAGES || count > MAX_IMAGES) {
    fail('count 必须在 ' + MIN_IMAGES + ' 到 ' + MAX_IMAGES + ' 之间', 'count')
  }
  if (rawImages.length !== count) {
    fail('count 为 ' + count + '，但收到 ' + rawImages.length + ' 张图片的尺寸', 'images')
  }

  const images = readImages(rawImages)
  const options = readOptions(body.options)
  const shape = gridShape(count, options.layout)
  const ratio = RATIOS[options.ratio]
  const cellWidth = (DESIGN_WIDTH - options.margin * 2 - (shape.columns - 1) * options.gap) / shape.columns
  if (cellWidth < 40) {
    fail('边距与间距过大：格子宽度只剩 ' + cellWidth.toFixed(1) + 'px', 'options.margin')
  }
  const cellHeight = cellWidth * ratio.height / ratio.width
  const canvasHeight = options.margin * 2 + shape.rows * cellHeight + (shape.rows - 1) * options.gap

  const cells = []
  for (let row = 0; row < shape.rows; row += 1) {
    const remaining = count - row * shape.columns
    const inRow = Math.min(shape.columns, remaining)
    if (inRow <= 0) break
    const rowWidth = inRow * cellWidth + Math.max(0, inRow - 1) * options.gap
    const startX = inRow === shape.columns ? options.margin : (DESIGN_WIDTH - rowWidth) / 2
    for (let column = 0; column < inRow; column += 1) {
      const index = row * shape.columns + column
      const image = images[index]
      const cell = {
        x: startX + column * (cellWidth + options.gap),
        y: options.margin + row * (cellHeight + options.gap),
      }
      const fitted = fitCell(image, cell, cellWidth, cellHeight, canvasHeight, options.fit)
      cells.push({
        index: index,
        imageId: image.id,
        column: column,
        row: row,
        x: cell.x,
        y: cell.y,
        width: cellWidth,
        height: cellHeight,
        source: fitted.source,
        dest: fitted.dest,
      })
    }
  }

  const inset = clamp(Math.round(Math.min(cellWidth, cellHeight) * 0.08), 12, 40)
  const badge = clamp(Math.round(Math.min(cellWidth, cellHeight) * 0.16), 36, 96)
  const indexSize = clamp(Math.round(cellWidth * 0.22), 64, 160)
  const numbers = cells.map(function (cell) {
    const text = String(options.numbering.start + cell.index).padStart(options.numbering.pad, '0')
    const right = options.numbering.position.slice(-5) === 'right'
    const bottom = options.numbering.position.slice(0, 6) === 'bottom'
    if (options.numbering.style === 'index') {
      return {
        index: cell.index,
        text: text,
        kind: 'index',
        x: (right ? cell.x + cellWidth - inset : cell.x + inset) / DESIGN_WIDTH,
        y: (bottom ? cell.y + cellHeight - inset : cell.y + inset + indexSize) / canvasHeight,
        fontSize: indexSize / DESIGN_WIDTH,
        align: right ? 'right' : 'left',
        baseline: 'alphabetic',
        color: options.numbering.accent,
        alpha: 0.92,
      }
    }
    const radius = badge / 2
    return {
      index: cell.index,
      text: text,
      kind: 'badge',
      x: (right ? cell.x + cellWidth - inset - radius : cell.x + inset + radius) / DESIGN_WIDTH,
      y: (bottom ? cell.y + cellHeight - inset - radius : cell.y + inset + radius) / canvasHeight,
      radius: radius / DESIGN_WIDTH,
      fontSize: Math.round(badge * 0.4) / DESIGN_WIDTH,
      align: 'center',
      baseline: 'middle',
      fill: options.numbering.accent,
      color: options.numbering.ink,
    }
  })

  const outputs = options.widths.map(function (width) {
    const height = outputHeight(canvasHeight, width)
    return {
      width: width,
      height: height,
      scale: width / DESIGN_WIDTH,
      filename: 'poster-grid-' + options.layout + '-' + options.ratio.replace(':', 'x') + '-' +
        String(count).padStart(2, '0') + '-' + width + 'x' + height + '.png',
    }
  })

  const warnings = []
  const lastRow = count - (shape.rows - 1) * shape.columns
  if (options.layout === 'grid' && lastRow !== shape.columns) {
    warnings.push('末行 ' + lastRow + ' 张居中')
  }
  for (const output of outputs) {
    if (output.height > 20000) {
      warnings.push(output.width + 'px 档高度 ' + output.height + 'px，导出会占用较多内存')
    }
  }

  const shapeText = options.layout === 'grid'
    ? shape.columns + ' 列 × ' + shape.rows + ' 行'
    : '单列 × ' + shape.rows + ' 格'
  const centerText = options.layout === 'grid' && lastRow !== shape.columns
    ? ' · 末行 ' + lastRow + ' 张居中'
    : ''
  const sizeText = outputs.map(function (output) {
    return output.width + '×' + output.height
  }).join(' / ')

  return {
    version: 1,
    layout: {
      mode: options.layout,
      columns: shape.columns,
      rows: shape.rows,
      count: count,
      lastRow: lastRow,
      centeredLastRow: options.layout === 'grid' && lastRow !== shape.columns,
      cellAspect: options.ratio,
      cellWidth: cellWidth,
      cellHeight: cellHeight,
    },
    options: options,
    images: images,
    canvas: {
      width: DESIGN_WIDTH,
      height: canvasHeight,
      aspect: DESIGN_WIDTH / canvasHeight,
    },
    cells: cells,
    numbers: numbers,
    outputs: outputs,
    warnings: warnings,
    summary: shapeText + centerText + ' · ' + count + ' 张 · ' + sizeText,
  }
}

export function getState(meta) {
  const info = meta || {}
  return {
    name: 'dsh-poster-grid',
    version: typeof info.version === 'string' ? info.version : '0.1.0',
    designWidth: DESIGN_WIDTH,
    minImages: MIN_IMAGES,
    maxImages: MAX_IMAGES,
    maxBodyBytes: MAX_BODY_BYTES,
    exportWidths: EXPORT_WIDTHS.slice(),
    layouts: LAYOUTS,
    ratios: Object.keys(RATIOS).map(function (id) {
      return {
        id: id,
        label: RATIOS[id].label,
        width: RATIOS[id].width,
        height: RATIOS[id].height,
      }
    }),
    numberStyles: NUMBER_STYLES,
    numberPositions: NUMBER_POSITIONS,
    numberAccents: NUMBER_ACCENTS,
    backgrounds: BACKGROUNDS,
    limits: {
      maxMargin: 240,
      maxGap: 120,
      maxImageSide: IMAGE_SIDE_MAX,
      maxOutputHeight: MAX_OUTPUT_HEIGHT,
    },
  }
}
