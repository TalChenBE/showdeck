/** Every user-visible string of the shell, in one place so a translation is cheap later. */
export const strings = {
  skipToContent: 'Skip to content',
  components: 'Components',
  products: 'Products',
  devMode: 'Dev mode',
  openInDevMode: 'Open in dev mode',
  viewDocs: 'View docs',
  framework: 'Framework',
  copyCode: 'Copy code',
  copied: 'Copied',
  copyFailed: 'Copy failed',
  sourceOf: (file: string) => `Source: ${file}`,
  previewOf: (title: string) => `${title} preview`,
  exampleIn: (framework: string) => `${framework} example`,
  loading: 'Loading…',
  componentCount: (n: number) => `${String(n)} component${n === 1 ? '' : 's'}`,
  notFoundTitle: 'Page not found',
  notFoundBody: 'There is nothing at this address.',
  backHome: 'Back to the home page',
  unknownDeck: (key: string, available: string[]) =>
    `Unknown deck "${key}". Available in this component: ${available.length ? available.join(', ') : 'none'}.`,
  previewFailed: 'This example failed to render:',
  docsFailed: 'This docs page failed to load:',
  examples: 'Examples',
  noDecks: 'This component has no examples yet.',
  shellThemeToLight: 'Switch to light theme',
  shellThemeToDark: 'Switch to dark theme',
  apiComingSoon: 'The API table is not available yet.',
} as const;

export const frameworkLabel: Record<string, string> = {
  html: 'HTML',
  react: 'React',
  dom: 'TypeScript',
};
