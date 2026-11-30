import { strict as assert } from 'node:assert'
import test from 'node:test'
import {
  buildPlan,
  defaultOptions,
  gridShape,
  getState,
  PlanError,
  RATIOS,
} from '../src/layout.js'

function image(index, width = 1200, height = 1500) {
  return { id: 'img-' + index, width: width, height: height, name: 'image-' + index + '.png' }
}

function request(count, overrides) {
  const options = defaultOptions()
  Object.assign(options, overrides || {})
  return {
    images: Array.from({ length: count }, function (_, index) {
      return image(index + 1, 1200 + index * 40, 1500 - index * 30)
    }),
    options: options,
  }
}

function close(actual, expected, epsilon = 1e-9, label = '') {
  assert.ok(Math.abs(actual - expected) <= epsilon, label + ' expected ' + expected + ', got ' + actual)
}

test('grid shape keeps 3, 4 and 5-9 from looking like a broken table', () => {
  assert.deepEqual(gridShape(3, 'grid'), { columns: 3, rows: 1 })
  assert.deepEqual(gridShape(4, 'grid'), { columns: 2, rows: 2 })
  assert.deepEqual(gridShape(5, 'grid'), { columns: 3, rows: 2 })
  assert.deepEqual(gridShape(6, 'grid'), { columns: 3, rows: 2 })
  assert.deepEqual(gridShape(7, 'grid'), { columns: 3, rows: 3 })
  assert.deepEqual(gridShape(8, 'grid'), { columns: 3, rows: 3 })
  assert.deepEqual(gridShape(9, 'grid'), { columns: 3, rows: 3 })
  assert.deepEqual(gridShape(7, 'strip'), { columns: 1, rows: 7 })
})

test('every supported count produces exactly one cell per image', () => {
  for (let count = 3; count <= 9; count += 1) {
    const plan = buildPlan(request(count))
    assert.equal(plan.cells.length, count, 'count ' + count)
    assert.equal(plan.images.length, count)
    assert.equal(plan.layout.count, count)
    assert.equal(new Set(plan.cells.map((cell) => cell.imageId)).size, count)
  }
})

test('outer margin and inner gap are exact and shared by every row', () => {
  const plan = buildPlan(request(6, { margin: 48, gap: 16 }))
  const { columns, cellWidth, cellHeight } = plan.layout
  close(cellWidth, (1080 - 96 - 32) / 3)
  close(cellHeight, cellWidth * 5 / 4)

  for (const cell of plan.cells) {
    if (cell.column === 0) close(cell.x, 48, 1e-9, 'first column')
    if (cell.column === columns - 1) close(cell.x + cell.width, 1080 - 48, 1e-9, 'last column')
    if (cell.row === 0) close(cell.y, 48, 1e-9, 'first row')
  }
  for (let row = 1; row < plan.layout.rows; row += 1) {
    const previous = plan.cells[(row - 1) * columns]
    const current = plan.cells[row * columns]
    close(current.y - (previous.y + previous.height), 16, 1e-9, 'row gap')
  }
  for (let column = 1; column < columns; column += 1) {
    const previous = plan.cells[column - 1]
    const current = plan.cells[column]
    close(current.x - (previous.x + previous.width), 16, 1e-9, 'column gap')
  }
})

test('an incomplete last row is centred', () => {
  for (const count of [5, 7, 8]) {
    const plan = buildPlan(request(count, { margin: 48, gap: 16 }))
    const lastRow = plan.layout.lastRow
    const first = plan.cells[(plan.layout.rows - 1) * plan.layout.columns]
    const rowWidth = lastRow * plan.layout.cellWidth + (lastRow - 1) * 16
    close(first.x, (1080 - rowWidth) / 2, 1e-9, 'count ' + count)
    assert.equal(plan.layout.centeredLastRow, true)
    assert.ok(plan.warnings.some((warning) => warning.indexOf('末行 ' + lastRow + ' 张居中') >= 0))
  }
  const six = buildPlan(request(6, { margin: 48, gap: 16 }))
  assert.equal(six.layout.centeredLastRow, false)
})

test('cells never overlap', () => {
  for (let count = 3; count <= 9; count += 1) {
    const plan = buildPlan(request(count))
    for (let a = 0; a < plan.cells.length; a += 1) {
      for (let b = a + 1; b < plan.cells.length; b += 1) {
        const left = plan.cells[a]
        const right = plan.cells[b]
        const overlapX = Math.max(0, Math.min(left.x + left.width, right.x + right.width) - Math.max(left.x, right.x))
        const overlapY = Math.max(0, Math.min(left.y + left.height, right.y + right.height) - Math.max(left.y, right.y))
        assert.equal(overlapX * overlapY, 0, 'count ' + count + ' cells ' + a + '/' + b)
      }
    }
  }
})

test('cell aspect follows the selected ratio for grid and strip', () => {
  for (const ratioId of Object.keys(RATIOS)) {
    const expected = RATIOS[ratioId].width / RATIOS[ratioId].height
    const grid = buildPlan(request(6, { ratio: ratioId }))
    for (const cell of grid.cells) close(cell.width / cell.height, expected, 1e-9, ratioId + ' grid')
    const strip = buildPlan(request(6, { layout: 'strip', ratio: ratioId }))
    for (const cell of strip.cells) close(cell.width / cell.height, expected, 1e-9, ratioId + ' strip')
  }
})

test('strip mode is one full-width column, top to bottom', () => {
  const plan = buildPlan(request(9, { layout: 'strip', margin: 48, gap: 16 }))
  assert.equal(plan.layout.columns, 1)
  assert.equal(plan.layout.rows, 9)
  for (let index = 0; index < plan.cells.length; index += 1) {
    const cell = plan.cells[index]
    close(cell.x, 48)
    close(cell.width, 1080 - 96)
    if (index > 0) close(cell.y - (plan.cells[index - 1].y + plan.cells[index - 1].height), 16)
  }
  close(plan.cells[8].y + plan.cells[8].height, plan.canvas.height - 48)
})

test('cover crops the long side and keeps the short side full', () => {
  const wide = buildPlan({
    images: [image(1, 1600, 900), image(2, 1600, 900), image(3, 1600, 900)],
    options: Object.assign(defaultOptions(), { ratio: '4:5', fit: 'cover' }),
  })
  close(wide.cells[0].source.h, 1)
  assert.ok(wide.cells[0].source.w < 1)
  assert.ok(wide.cells[0].source.x > 0)
  close(wide.cells[0].dest.x, wide.cells[0].x / 1080)
  close(wide.cells[0].dest.w, wide.cells[0].width / 1080)

  const tall = buildPlan({
    images: [image(1, 900, 1600), image(2, 900, 1600), image(3, 900, 1600)],
    options: Object.assign(defaultOptions(), { ratio: '16:9', fit: 'cover' }),
  })
  close(tall.cells[0].source.w, 1)
  assert.ok(tall.cells[0].source.h < 1)
  assert.ok(tall.cells[0].source.y > 0)
})

test('an image with the cell aspect keeps its full source', () => {
  const plan = buildPlan({
    images: [image(1, 800, 1000), image(2, 800, 1000), image(3, 800, 1000)],
    options: Object.assign(defaultOptions(), { ratio: '4:5' }),
  })
  assert.deepEqual(plan.cells[0].source, { x: 0, y: 0, w: 1, h: 1 })
})

test('contain letterboxes inside the cell instead of cropping', () => {
  const plan = buildPlan({
    images: [image(1, 1600, 900), image(2, 1600, 900), image(3, 1600, 900)],
    options: Object.assign(defaultOptions(), { fit: 'contain', ratio: '4:5' }),
  })
  const cell = plan.cells[0]
  assert.deepEqual(cell.source, { x: 0, y: 0, w: 1, h: 1 })
  close(cell.dest.w, cell.width / 1080)
  assert.ok(cell.dest.h < cell.height / plan.canvas.height)
  close(cell.dest.x, cell.x / 1080)
  close(cell.dest.y, (cell.y + (cell.height - cell.dest.h * plan.canvas.height) / 2) / plan.canvas.height)
})

test('numbers are sequential, zero-padded and anchored at a shared inset', () => {
  const plan = buildPlan(request(6, {
    margin: 48,
    gap: 16,
    numbering: Object.assign(defaultOptions().numbering, { start: 3, pad: 2 }),
  }))
  assert.deepEqual(plan.numbers.map((entry) => entry.text), ['03', '04', '05', '06', '07', '08'])
  const inset = Math.max(12, Math.min(40, Math.round(Math.min(plan.layout.cellWidth, plan.layout.cellHeight) * 0.08)))
  const badge = Math.max(36, Math.min(96, Math.round(Math.min(plan.layout.cellWidth, plan.layout.cellHeight) * 0.16)))
  for (const entry of plan.numbers) {
    const cell = plan.cells[entry.index]
    close(entry.x * 1080, cell.x + inset + badge / 2, 1e-9, 'badge left')
    close(entry.y * plan.canvas.height, cell.y + inset + badge / 2, 1e-9, 'badge top')
    close(entry.radius * 1080, badge / 2, 1e-9, 'badge radius')
  }
})

test('number anchor follows all four corners', () => {
  for (const position of ['top-left', 'top-right', 'bottom-left', 'bottom-right']) {
    const plan = buildPlan(request(3, {
      numbering: Object.assign(defaultOptions().numbering, { position: position }),
    }))
    const entry = plan.numbers[0]
    const cell = plan.cells[0]
    const right = position.endsWith('right')
    const bottom = position.startsWith('bottom')
    if (right) assert.ok(entry.x * 1080 > cell.x + cell.width / 2, position)
    else assert.ok(entry.x * 1080 < cell.x + cell.width / 2, position)
    if (bottom) assert.ok(entry.y * plan.canvas.height > cell.y + cell.height / 2, position)
    else assert.ok(entry.y * plan.canvas.height < cell.y + cell.height / 2, position)
  }
})

test('corner numerals share one baseline per cell edge', () => {
  const plan = buildPlan(request(6, {
    numbering: Object.assign(defaultOptions().numbering, { style: 'index', position: 'bottom-left' }),
  }))
  const inset = Math.max(12, Math.min(40, Math.round(Math.min(plan.layout.cellWidth, plan.layout.cellHeight) * 0.08)))
  for (const entry of plan.numbers) {
    const cell = plan.cells[entry.index]
    close(entry.y * plan.canvas.height, cell.y + cell.height - inset, 1e-9, 'baseline')
    close(entry.fontSize * 1080, Math.max(64, Math.min(160, Math.round(plan.layout.cellWidth * 0.22))), 1e-9, 'font size')
    assert.equal(entry.baseline, 'alphabetic')
    assert.equal(entry.align, 'left')
  }
})

test('outputs cover every requested width and scale the canvas exactly', () => {
  const plan = buildPlan(request(6, { widths: [1080, 2048] }))
  assert.deepEqual(plan.outputs.map((output) => output.width), [1080, 2048])
  for (const output of plan.outputs) {
    assert.equal(output.height, Math.round(plan.canvas.height * output.width / 1080))
    close(output.scale, output.width / 1080)
    assert.match(output.filename, /^poster-grid-grid-4x5-06-\d+x\d+\.png$/)
  }
  assert.equal(new Set(plan.outputs.map((output) => output.filename)).size, plan.outputs.length)
})

test('summary names the shape, the count and every output size', () => {
  const plan = buildPlan(request(5))
  assert.match(plan.summary, /3 列 × 2 行/)
  assert.match(plan.summary, /末行 2 张居中/)
  assert.match(plan.summary, /5 张/)
  assert.match(plan.summary, /1080×\d+/)
  const strip = buildPlan(request(4, { layout: 'strip' }))
  assert.match(strip.summary, /单列 × 4 格/)
})

test('the same request produces a byte-for-byte identical plan', () => {
  const first = buildPlan(request(7))
  const second = buildPlan(request(7))
  assert.deepEqual(first, second)
})

test('the plan echoes only image metadata, never file names as data', () => {
  const plan = buildPlan(request(3))
  assert.deepEqual(Object.keys(plan.images[0]).sort(), ['height', 'id', 'name', 'width'])
})

test('invalid counts and mismatched image arrays are rejected with a field', () => {
  for (const count of [2, 10, 3.5, '3']) {
    const body = request(3)
    body.count = count
    assert.throws(() => buildPlan(body), (error) => {
      assert.ok(error instanceof PlanError)
      assert.equal(error.field, 'count')
      return true
    }, 'count ' + String(count))
  }
  const mismatch = request(3)
  mismatch.count = 3
  mismatch.images.push(image(4))
  assert.throws(() => buildPlan(mismatch), (error) => {
    assert.ok(error instanceof PlanError)
    assert.equal(error.field, 'images')
    return true
  })
  assert.throws(() => buildPlan({ images: [] }), PlanError)
})

test('missing image dimensions, duplicate ids and bad options are rejected', () => {
  const missing = request(3)
  missing.images[1].width = 0
  assert.throws(() => buildPlan(missing), (error) => error.field === 'images[1].width')

  const duplicate = request(3)
  duplicate.images[2].id = duplicate.images[0].id
  assert.throws(() => buildPlan(duplicate), /id 不能重复/)

  const badRatio = request(3, { ratio: '2:1' })
  assert.throws(() => buildPlan(badRatio), (error) => error.field === 'options.ratio')

  const badColor = request(3, { background: 'red' })
  assert.throws(() => buildPlan(badColor), (error) => error.field === 'options.background')

  const badWidths = request(3, { widths: [1000] })
  assert.throws(() => buildPlan(badWidths), (error) => error.field === 'options.widths')

  const emptyWidths = request(3, { widths: [] })
  assert.throws(() => buildPlan(emptyWidths), /至少选择一档/)
})

test('colours normalise to upper-case six-digit hex', () => {
  const plan = buildPlan(request(3, { background: '#abc' }))
  assert.equal(plan.options.background, '#AABBCC')
})

test('image ids fall back to their position when omitted', () => {
  const plan = buildPlan({
    images: [
      { width: 800, height: 1000 },
      { width: 800, height: 1000 },
      { width: 800, height: 1000 },
    ],
    options: defaultOptions(),
  })
  assert.deepEqual(plan.images.map((entry) => entry.id), ['image-1', 'image-2', 'image-3'])
  assert.deepEqual(plan.cells.map((entry) => entry.imageId), ['image-1', 'image-2', 'image-3'])
})

test('tall strips warn when a 2048 px export would be very tall', () => {
  const plan = buildPlan(request(9, { layout: 'strip', ratio: '4:5' }))
  assert.ok(plan.outputs[2].height > 20000)
  assert.ok(plan.warnings.some((warning) => warning.indexOf('2048px 档高度') >= 0))
})

test('default options are fresh on every call', () => {
  const first = defaultOptions()
  const second = defaultOptions()
  first.widths.push(9999)
  first.numbering.start = 9
  assert.deepEqual(second.widths, [1080, 1440, 2048])
  assert.equal(second.numbering.start, 1)
})

test('state advertises presets and hard limits without planning anything', () => {
  const state = getState({ version: '9.9.9' })
  assert.equal(state.name, 'dsh-poster-grid')
  assert.equal(state.version, '9.9.9')
  assert.deepEqual(state.exportWidths, [1080, 1440, 2048])
  assert.equal(state.minImages, 3)
  assert.equal(state.maxImages, 9)
  assert.equal(state.layouts.length, 2)
  assert.equal(state.ratios.length, 4)
  assert.equal(state.numberPositions.length, 4)
  assert.equal(state.limits.maxOutputHeight, 32767)
})
