import type { Fruit } from './types'

/** 届けるくだもの（絵は端末の絵文字。古くからある絵文字だけを使う） */
export const FRUITS: readonly Fruit[] = [
  { id: 'apple', name: 'りんご', emoji: '🍎' },
  { id: 'mandarin', name: 'みかん', emoji: '🍊' },
  { id: 'grape', name: 'ぶどう', emoji: '🍇' },
  { id: 'peach', name: 'もも', emoji: '🍑' },
  { id: 'banana', name: 'バナナ', emoji: '🍌' },
  { id: 'strawberry', name: 'いちご', emoji: '🍓' },
  { id: 'watermelon', name: 'すいか', emoji: '🍉' },
  { id: 'cherry', name: 'さくらんぼ', emoji: '🍒' },
  { id: 'melon', name: 'メロン', emoji: '🍈' },
  { id: 'pineapple', name: 'パイナップル', emoji: '🍍' },
]
