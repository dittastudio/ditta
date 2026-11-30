import type { Block } from '#storyblok-schema'

type PageBlockTypes = NonNullable<Block<'page'>['blocks']>[number]

type Themes =
  | 'dark'
  | 'ash'
  | 'light'
  | 'white'
  | 'beige'
  | 'crema'
  | 'forest'
  | 'grey'
  | 'mood'
  | 'olive'
  | 'pink'
  | 'coral'
  | 'accent'

export { PageBlockTypes, Themes }
