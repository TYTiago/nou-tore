import type { ItemId } from './types'

/** 絵の色。tokens.css の --color-item-<名前> に対応する */
export type ItemColor =
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'purple'
  | 'pink'
  | 'blue'
  | 'brown'
  | 'wood'
  | 'metal'
  | 'white'
  | 'dark'

/** 図形 1 つ。viewBox 0 0 100 100 の path。fill がないものは線だけ */
export interface ItemShape {
  readonly d: string
  readonly fill?: ItemColor
}

const CENTER = 50

/** 絵の中心から、上を 0 度として時計回りに deg 度・距離 r の位置 */
function polar(r: number, deg: number, cy: number = CENTER): string {
  const rad = (deg * Math.PI) / 180
  return `${(CENTER + r * Math.sin(rad)).toFixed(1)} ${(cy - r * Math.cos(rad)).toFixed(1)}`
}

function ellipse(cx: number, cy: number, rx: number, ry: number, fill?: ItemColor): ItemShape {
  const arc = `a${rx} ${ry} 0 1 0`
  return { d: `M${cx - rx} ${cy}${arc} ${rx * 2} 0${arc} ${-rx * 2} 0Z`, fill }
}

function circle(cx: number, cy: number, r: number, fill?: ItemColor): ItemShape {
  return ellipse(cx, cy, r, r, fill)
}

/** 中心のまわりに同じ形を count 個並べる。at は、形の向きからの角度と距離で位置を返す */
function around(
  count: number,
  fill: ItemColor,
  draw: (at: (r: number, deg: number) => string) => string,
): ItemShape[] {
  return Array.from({ length: count }, (_, i) => ({
    d: draw((r, deg) => polar(r, (360 / count) * i + deg)),
    fill,
  }))
}

/** 5 つに分かれた花の外側の線をつなぐ */
function around5(draw: (at: (r: number, deg: number) => string) => string): string {
  return Array.from({ length: 5 }, (_, i) => draw((r, deg) => polar(r, 72 * i + deg))).join('L')
}

/** 外側と内側の点を交互に結んだ、とがった輪 */
function zigzagRing(points: number, outer: number, inner: number, cy: number): string {
  const corners = Array.from({ length: points * 2 }, (_, i) =>
    polar(i % 2 === 0 ? outer : inner, (180 / points) * i, cy),
  )
  return `M${corners.join('L')}Z`
}

/** 歯車の外側 */
function gearRing(teeth: number, outer: number, inner: number): string {
  const step = 360 / teeth
  const corners = Array.from({ length: teeth }, (_, i) => [
    polar(inner, step * i - step * 0.32),
    polar(outer, step * i - step * 0.2),
    polar(outer, step * i + step * 0.2),
    polar(inner, step * i + step * 0.32),
  ]).flat()
  return `M${corners.join('L')}Z`
}

/** ばねの巻き 1 つ分（奥の線と手前の線） */
function coil(y: number): ItemShape[] {
  return [
    { d: `M80 ${y + 9}L20 ${y + 17}V${y + 25}L80 ${y + 17}Z`, fill: 'dark' },
    { d: `M20 ${y}L80 ${y + 9}V${y + 17}L20 ${y + 8}Z`, fill: 'metal' },
  ]
}

/** 品物の絵（自作）。前に書いたものほど奥に描く */
export const ITEM_SHAPES: Readonly<Record<ItemId, readonly ItemShape[]>> = {
  apple: [
    {
      d: 'M50 34C38 22 12 28 14 54C16 78 34 94 50 86C66 94 84 78 86 54C88 28 62 22 50 34Z',
      fill: 'red',
    },
    { d: 'M50 36C50 26 50 18 46 10' },
    { d: 'M52 24C58 10 74 8 82 12C78 26 64 30 52 24Z', fill: 'green' },
  ],
  mandarin: [
    {
      d: 'M50 28C78 28 92 42 92 58C92 78 72 90 50 90C28 90 8 78 8 58C8 42 22 28 50 28Z',
      fill: 'orange',
    },
    { d: 'M50 28C54 12 72 8 84 14C80 28 64 34 50 28Z', fill: 'green' },
    { d: 'M34 44h.1M26 58h.1M42 60h.1M36 74h.1' },
  ],
  grapes: [
    { d: 'M50 30V8' },
    { d: 'M50 20C58 4 78 6 86 16C76 28 60 30 50 20Z', fill: 'green' },
    circle(24, 40, 14, 'purple'),
    circle(50, 40, 14, 'purple'),
    circle(76, 40, 14, 'purple'),
    circle(37, 61, 14, 'purple'),
    circle(63, 61, 14, 'purple'),
    circle(50, 82, 14, 'purple'),
  ],
  peach: [
    {
      d: 'M50 8C60 22 92 28 90 54C88 78 66 88 50 88C34 88 12 78 10 54C8 28 40 22 50 8Z',
      fill: 'pink',
    },
    { d: 'M50 8C38 34 40 58 54 72' },
    { d: 'M50 88C36 100 16 92 10 80C28 72 44 76 50 88Z', fill: 'green' },
    { d: 'M50 88C64 100 84 92 90 80C72 72 56 76 50 88Z', fill: 'green' },
  ],
  cherry: [
    { d: 'M28 56C32 36 44 20 58 10' },
    { d: 'M72 58C74 38 68 22 58 10' },
    { d: 'M58 10C70 2 88 8 94 20C82 28 66 24 58 10Z', fill: 'green' },
    circle(27, 73, 19, 'red'),
    circle(72, 76, 19, 'red'),
  ],
  radish: [
    { d: 'M50 34C28 30 18 16 22 6C38 8 48 18 50 34Z', fill: 'green' },
    { d: 'M50 34C72 30 82 16 78 6C62 8 52 18 50 34Z', fill: 'green' },
    { d: 'M50 34C40 22 42 8 50 3C58 8 60 22 50 34Z', fill: 'green' },
    { d: 'M26 36C22 66 40 86 50 97C60 86 78 66 74 36C64 28 36 28 26 36Z', fill: 'white' },
    { d: 'M30 52H42M60 64H70' },
  ],
  carrot: [
    { d: 'M50 28C40 20 34 12 34 4M50 28V3M50 28C60 20 66 12 66 4' },
    { d: 'M32 32C34 62 44 84 50 97C56 84 66 62 68 32C60 22 40 22 32 32Z', fill: 'orange' },
    { d: 'M34 44H46M56 56H64M41 68H50' },
  ],
  cucumber: [
    {
      d: 'M10 74C4 62 12 52 24 54C46 56 62 40 68 22C74 6 94 10 92 28C86 62 54 86 26 84C18 84 12 80 10 74Z',
      fill: 'green',
    },
    { d: 'M26 68h.1M44 68h.1M54 56h.1M68 52h.1M72 36h.1M82 26h.1' },
  ],
  eggplant: [
    {
      d: 'M44 32C28 44 8 60 18 80C30 100 64 94 76 72C84 56 82 42 74 28Z',
      fill: 'purple',
    },
    {
      d: 'M38 38C42 20 60 12 72 20C82 26 84 38 80 46L70 38L62 48L54 36L44 46Z',
      fill: 'green',
    },
    { d: 'M66 18L74 5' },
  ],
  pumpkin: [
    { d: 'M44 32L40 12L56 9L56 32Z', fill: 'brown' },
    {
      d: 'M50 30C84 20 97 44 95 60C93 82 72 92 50 89C28 92 7 82 5 60C3 44 16 20 50 30Z',
      fill: 'green',
    },
    { d: 'M50 30C36 46 36 74 50 89M50 30C64 46 64 74 50 89' },
    { d: 'M26 30C14 48 16 74 28 86M74 30C86 48 84 74 72 86' },
  ],
  sakura: [
    ...around(
      5,
      'pink',
      (at) =>
        `M50 50C${at(20, -50)} ${at(44, -38)} ${at(47, -10)}L${at(38, 0)}L${at(47, 10)}C${at(44, 38)} ${at(20, 50)} 50 50Z`,
    ),
    ...around(5, 'dark', (at) => `M${at(6, 0)}L${at(18, 0)}`),
    circle(50, 50, 6, 'yellow'),
  ],
  sunflower: [
    ...around(
      12,
      'yellow',
      (at) =>
        `M${at(18, -16)}C${at(34, -18)} ${at(42, -8)} ${at(47, 0)}C${at(42, 8)} ${at(34, 18)} ${at(18, 16)}Z`,
    ),
    circle(50, 50, 21, 'brown'),
    { d: 'M40 40L60 60M60 40L40 60' },
  ],
  'morning-glory': [
    { d: 'M30 74C10 66 2 78 4 94C20 98 34 90 36 78Z', fill: 'green' },
    { d: 'M70 74C90 66 98 78 96 94C80 98 66 90 64 78Z', fill: 'green' },
    {
      d: `M${around5((at) => `${at(34, -36)}Q${at(52, 0)} ${at(34, 36)}`)}Z`,
      fill: 'blue',
    },
    ...around(5, 'white', (at) => `M${at(4, -40)}L${at(37, 0)}L${at(4, 40)}Z`),
    circle(50, 50, 8, 'yellow'),
  ],
  dandelion: [
    { d: 'M46 48H54V96H46Z', fill: 'green' },
    { d: 'M46 94L36 80L30 84L24 70L16 72L6 56C28 58 44 72 46 94Z', fill: 'green' },
    { d: 'M54 94L64 80L70 84L76 70L84 72L94 56C72 58 56 72 54 94Z', fill: 'green' },
    { d: zigzagRing(14, 29, 20, 32), fill: 'yellow' },
    { d: zigzagRing(8, 13, 7, 32), fill: 'orange' },
  ],
  screw: [
    { d: 'M38 28H62V80L50 97L38 80Z', fill: 'metal' },
    { d: 'M20 28C20 4 80 4 80 28Z', fill: 'metal' },
    { d: 'M42 14H58' },
    { d: 'M32 38L68 46M32 51L68 59M32 64L68 72M36 78L62 84' },
  ],
  gear: [{ d: gearRing(8, 46, 33), fill: 'yellow' }, circle(50, 50, 13, 'white')],
  spring: [...[8, 25, 42, 59].flatMap(coil), { d: 'M20 76L80 85V93L20 84Z', fill: 'metal' }],
  pencil: [
    { d: 'M22 58L68 12L88 32L42 78Z', fill: 'yellow' },
    { d: 'M32 68L78 22' },
    { d: 'M22 58L42 78L8 92Z', fill: 'wood' },
    { d: 'M8 92L13 79L21 87Z', fill: 'dark' },
    { d: 'M68 12L75 5L95 25L88 32Z', fill: 'pink' },
  ],
  eraser: [
    {
      d: 'M12 32H88C92 32 94 34 94 38V66C94 70 92 72 88 72H12C8 72 6 70 6 66V38C6 34 8 32 12 32Z',
      fill: 'white',
    },
    { d: 'M34 32H94V72H34Z', fill: 'blue' },
    { d: 'M34 46H94V58H34Z', fill: 'white' },
  ],
  ruler: [
    { d: 'M4 32H96V68H4Z', fill: 'wood' },
    { d: 'M14 32V50M26 32V42M38 32V42M50 32V50M62 32V42M74 32V42M86 32V50' },
  ],
  brush: [
    { d: 'M43 4H57V52H43Z', fill: 'wood' },
    { d: 'M40 52H60V62H40Z', fill: 'red' },
    { d: 'M40 62H60C68 78 56 86 50 97C44 86 32 78 40 62Z', fill: 'dark' },
  ],
  'rice-bowl': [
    { d: 'M36 80H64V92H36Z', fill: 'blue' },
    { d: 'M14 46C12 20 34 10 50 10C66 10 88 20 86 46Z', fill: 'white' },
    { d: 'M36 26h.1M52 22h.1M64 32h.1M46 36h.1M30 38h.1' },
    { d: 'M6 44H94C92 70 74 82 64 84H36C26 82 8 70 6 44Z', fill: 'blue' },
  ],
  'soup-bowl': [
    { d: 'M34 80H66V92H34Z', fill: 'red' },
    { d: 'M6 42C6 74 28 84 38 86H62C72 84 94 74 94 42Z', fill: 'red' },
    ellipse(50, 42, 44, 12, 'brown'),
    { d: 'M36 24C30 17 42 13 36 5M62 24C56 17 68 13 62 5' },
  ],
  plate: [
    { d: 'M32 70H68V80H32Z', fill: 'white' },
    { d: 'M4 48C8 66 30 76 50 76C70 76 92 66 96 48Z', fill: 'white' },
    ellipse(50, 46, 46, 20, 'white'),
    ellipse(50, 47, 29, 10, 'blue'),
  ],
  teacup: [
    { d: 'M34 86H66V94H34Z', fill: 'green' },
    { d: 'M22 22V68C22 82 34 88 40 88H60C66 88 78 82 78 68V22Z', fill: 'green' },
    { d: 'M36 40V72M50 42V76M64 40V72' },
    ellipse(50, 22, 28, 9, 'white'),
  ],
  hammer: [
    { d: 'M44 34H58V96H44Z', fill: 'wood' },
    { d: 'M10 18L28 8H84V38H28L10 28Z', fill: 'metal' },
  ],
  saw: [
    { d: 'M2 38H40V52H2Z', fill: 'wood' },
    { d: 'M10 38V52M20 38V52M30 38V52' },
    {
      d: 'M38 36L97 22V66L91 57L86 65L80 56L75 63L69 55L64 61L58 53L53 59L47 52L38 54Z',
      fill: 'metal',
    },
  ],
  screwdriver: [
    { d: 'M45 50H55V86H45Z', fill: 'metal' },
    { d: 'M42 84H58L54 97H46Z', fill: 'metal' },
    {
      d: 'M40 4H60C66 4 68 8 68 12V38C68 44 60 50 58 54H42C40 50 32 44 32 38V12C32 8 34 4 40 4Z',
      fill: 'red',
    },
    { d: 'M44 14V38M56 14V38' },
  ],
  plane: [
    { d: 'M44 54L58 14L76 20L64 54Z', fill: 'metal' },
    { d: 'M4 52H96V82H4Z', fill: 'wood' },
    { d: 'M40 52C22 50 12 34 22 24C34 16 44 30 32 36' },
    { d: 'M16 68H48M60 72H84' },
  ],
  pot: [
    { d: 'M4 50H22V62H4ZM78 50H96V62H78Z', fill: 'dark' },
    { d: 'M16 44H84V76C84 86 76 90 68 90H32C24 90 16 86 16 76Z', fill: 'orange' },
    { d: 'M10 44C14 20 86 20 90 44Z', fill: 'orange' },
    circle(50, 19, 7, 'dark'),
  ],
  kettle: [
    { d: 'M22 52C10 2 82 2 70 52L60 48C66 16 26 16 32 48Z', fill: 'dark' },
    { d: 'M70 60L88 40L97 48L82 80Z', fill: 'yellow' },
    { d: 'M14 90C2 66 14 44 46 44C78 44 90 66 78 90Z', fill: 'yellow' },
    circle(46, 40, 6, 'dark'),
  ],
  'cutting-board': [
    { d: 'M4 30H96V78H4Z', fill: 'wood' },
    { d: 'M4 70H96V80H4Z', fill: 'brown' },
    circle(83, 50, 6, 'white'),
    { d: 'M16 42H50M28 54H64' },
  ],
  ladle: [
    { d: 'M52 60L70 6L82 10L64 64Z', fill: 'metal' },
    { d: 'M8 62C8 100 68 100 68 62Z', fill: 'metal' },
    ellipse(38, 62, 30, 9, 'dark'),
  ],
  broom: [
    { d: 'M45 3H55V46H45Z', fill: 'wood' },
    { d: 'M38 56H62L86 96H14Z', fill: 'yellow' },
    { d: 'M36 45H64V58H36Z', fill: 'red' },
    { d: 'M43 66L32 95M50 66V95M57 66L68 95' },
  ],
  dustpan: [
    { d: 'M43 3H57V28H43Z', fill: 'green' },
    { d: 'M28 40H72L84 90H16Z', fill: 'metal' },
    { d: 'M18 26H82L97 92H81L70 44H30L19 92H3Z', fill: 'green' },
  ],
  bucket: [
    { d: 'M14 36C16 -4 84 -4 86 36' },
    { d: 'M12 36L24 94H76L88 36Z', fill: 'blue' },
    ellipse(50, 36, 38, 10, 'white'),
  ],
  'floor-cloth': [
    { d: 'M10 34L82 20C92 40 78 52 94 74L24 88C8 66 22 54 10 34Z', fill: 'white' },
    { d: 'M24 42L34 40M46 38L56 36M68 33L76 32' },
    { d: 'M28 56L38 54M50 52L60 50M70 48L78 46' },
    { d: 'M32 74L42 72M54 69L64 67M74 65L82 64' },
  ],
}
