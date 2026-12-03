import type { Themes } from '@/types/app'

// `grey` is `light` under another name, kept for content that already picks it, so it always takes light's classes
const withGrey = <T extends Record<Exclude<Themes, 'grey'>, string>>(map: T) => ({ ...map, grey: map.light })

const themeClasses = withGrey({
  dark: 'bg-black text-grey',
  ash: 'bg-ash text-grey',
  light: 'bg-grey text-black',
  white: 'bg-white text-black',
  beige: 'bg-beige text-black',
  crema: 'bg-crema text-black',
  forest: 'bg-forest text-black',
  mood: 'bg-mood text-black',
  olive: 'bg-olive text-black',
  pink: 'bg-pink text-black',
  coral: 'bg-coral text-black',
  accent: 'bg-accent text-black',
})

const themeTextClasses = withGrey({
  dark: 'text-grey',
  ash: 'text-grey',
  light: 'text-black',
  white: 'text-black',
  beige: 'text-black',
  crema: 'text-black',
  forest: 'text-black',
  mood: 'text-black',
  olive: 'text-black',
  pink: 'text-black',
  coral: 'text-black',
  accent: 'text-black',
})

const themeBgClasses = withGrey({
  dark: 'bg-black',
  ash: 'bg-ash',
  light: 'bg-grey',
  white: 'bg-white',
  beige: 'bg-beige',
  crema: 'bg-crema',
  forest: 'bg-forest',
  mood: 'bg-mood',
  olive: 'bg-olive',
  pink: 'bg-pink',
  coral: 'bg-coral',
  accent: 'bg-accent',
})

export { themeClasses, themeTextClasses, themeBgClasses, withGrey }
