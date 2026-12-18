import * as monaco from 'monaco-editor'
import { onMounted, onUnmounted, shallowRef, useTemplateRef, watchEffect, type Ref } from 'vue'

type ThemeMode = 'light' | 'dark'

const LIGHT_THEME = 'halo-log-light'
const DARK_THEME = 'halo-log-dark'

let colorContext: CanvasRenderingContext2D | null | undefined
let initialized = false

function toHex(value: number) {
  return value.toString(16).padStart(2, '0')
}

function resolveCssColor(value: string) {
  if (!value) {
    return undefined
  }

  if (colorContext === undefined) {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    colorContext = canvas.getContext('2d', { willReadFrequently: true })
  }

  if (!colorContext) {
    return undefined
  }

  colorContext.clearRect(0, 0, 1, 1)
  colorContext.fillStyle = value
  colorContext.fillRect(0, 0, 1, 1)

  const [red, green, blue, alpha] = colorContext.getImageData(0, 0, 1, 1).data

  return `#${toHex(red)}${toHex(green)}${toHex(blue)}${alpha < 255 ? toHex(alpha) : ''}`
}

function resolveTokenColor(token: string, element: Element) {
  const value = getComputedStyle(element).getPropertyValue(token).trim()
  return resolveCssColor(value)
}

function toTokenColor(color: string) {
  return color.slice(1, 7)
}

function withAlpha(color: string | undefined, alpha: number) {
  if (!color) {
    return undefined
  }
  return `${color.slice(0, 7)}${toHex(Math.round(alpha * 255))}`
}

function getThemeMode(): ThemeMode {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

function getThemeName() {
  return getThemeMode() === 'dark' ? DARK_THEME : LIGHT_THEME
}

function createTheme(mode: ThemeMode, element: Element): monaco.editor.IStandaloneThemeData {
  const surface = resolveTokenColor('--ui-color-surface', element)
  const surfaceSubtle = resolveTokenColor('--ui-color-surface-subtle', element)
  const surfaceMuted = resolveTokenColor('--ui-color-surface-muted', element)
  const surfaceElevated = resolveTokenColor('--ui-color-surface-elevated', element)
  const foreground = resolveTokenColor('--ui-color-foreground', element)
  const foregroundMuted = resolveTokenColor('--ui-color-foreground-muted', element)
  const foregroundSubtle = resolveTokenColor('--ui-color-foreground-subtle', element)
  const border = resolveTokenColor('--ui-color-border', element)
  const borderStrong = resolveTokenColor('--ui-color-border-strong', element)
  const primary = resolveTokenColor('--ui-color-primary', element)
  const primaryStrong = resolveTokenColor('--ui-color-primary-strong', element)
  const primarySoft = resolveTokenColor('--ui-color-primary-soft', element)
  const danger = resolveTokenColor('--ui-color-danger', element)
  const dangerStrong = resolveTokenColor('--ui-color-danger-strong', element)
  const successStrong = resolveTokenColor('--ui-color-success-strong', element)
  const warning = resolveTokenColor('--ui-color-warning', element)
  const warningStrong = resolveTokenColor('--ui-color-warning-strong', element)
  const warningSoft = resolveTokenColor('--ui-color-warning-soft', element)
  const info = resolveTokenColor('--ui-color-info', element)
  const infoStrong = resolveTokenColor('--ui-color-info-strong', element)

  const selection = withAlpha(primary, 0.28)
  const inactiveSelection = withAlpha(primary, 0.16)
  const scrollbar = withAlpha(foregroundSubtle, 0.3)
  const scrollbarHover = withAlpha(foregroundSubtle, 0.45)
  const scrollbarActive = withAlpha(foregroundSubtle, 0.6)

  const rules: monaco.editor.ITokenThemeRule[] = []
  const addRule = (token: string, foreground?: string, fontStyle?: string) => {
    if (foreground) {
      rules.push({ token, foreground: toTokenColor(foreground), fontStyle })
    }
  }

  addRule('', foreground)
  addRule('timestamp', foregroundMuted, 'bold')
  addRule('log-level-trace', foregroundSubtle)
  addRule('log-level-debug', infoStrong)
  addRule('log-level-info', successStrong, 'bold')
  addRule('log-level-warn', warningStrong, 'bold')
  addRule('log-level-error', dangerStrong, 'bold')
  addRule('process-id', foregroundMuted)
  addRule('thread-name', successStrong)
  addRule('class-name', infoStrong)
  addRule('exception-name', dangerStrong, 'bold')
  addRule('stack-trace-at', foregroundMuted)
  addRule('caused-by', dangerStrong, 'bold')
  addRule('file-location', foregroundMuted)
  addRule('unknown-source', foregroundSubtle, 'italic')
  addRule('native-method', foregroundSubtle, 'italic')
  addRule('jar-path', foregroundMuted)
  addRule('url', primaryStrong)
  addRule('ip-address', infoStrong)
  addRule('separator', foregroundMuted)
  addRule('string', successStrong)
  addRule('number', infoStrong)

  const colors: Record<string, string> = {}
  const addColor = (key: string, value?: string) => {
    if (value) {
      colors[key] = value
    }
  }

  addColor('editor.background', surface)
  addColor('editor.foreground', foreground)
  addColor('editor.lineHighlightBackground', surfaceSubtle)
  addColor('editor.lineHighlightBorder', '#00000000')
  addColor('editor.selectionBackground', selection)
  addColor('editor.inactiveSelectionBackground', inactiveSelection)
  addColor('editor.selectionHighlightBackground', primarySoft)
  addColor('editorCursor.foreground', foreground)
  addColor('editorLineNumber.foreground', foregroundMuted)
  addColor('editorLineNumber.activeForeground', foreground)
  addColor('editorGutter.background', surfaceSubtle)
  addColor('editorIndentGuide.background1', border)
  addColor('editorIndentGuide.activeBackground1', borderStrong)
  addColor('editorBracketMatch.background', primarySoft)
  addColor('editorBracketMatch.border', primary)
  addColor('editorWidget.background', surfaceElevated)
  addColor('editorWidget.foreground', foreground)
  addColor('editorWidget.border', border)
  addColor('editorHoverWidget.background', surfaceElevated)
  addColor('editorHoverWidget.foreground', foreground)
  addColor('editorHoverWidget.border', border)
  addColor('editorSuggestWidget.background', surfaceElevated)
  addColor('editorSuggestWidget.foreground', foreground)
  addColor('editorSuggestWidget.border', border)
  addColor('editorSuggestWidget.selectedBackground', surfaceMuted)
  addColor('editor.findMatchBackground', warningSoft)
  addColor('editor.findMatchHighlightBackground', primarySoft)
  addColor('editor.findRangeHighlightBackground', surfaceMuted)
  addColor('input.background', surface)
  addColor('input.foreground', foreground)
  addColor('input.border', border)
  addColor('focusBorder', primary)
  addColor('scrollbarSlider.background', scrollbar)
  addColor('scrollbarSlider.hoverBackground', scrollbarHover)
  addColor('scrollbarSlider.activeBackground', scrollbarActive)
  addColor('editorOverviewRuler.border', border)
  addColor('editorError.foreground', danger)
  addColor('editorWarning.foreground', warning)
  addColor('editorInfo.foreground', info)
  addColor('editorHint.foreground', foregroundSubtle)

  return {
    base: mode === 'dark' ? 'vs-dark' : 'vs',
    inherit: true,
    rules,
    colors,
  }
}

function defineThemes(element: Element) {
  monaco.editor.defineTheme(LIGHT_THEME, createTheme('light', element))
  monaco.editor.defineTheme(DARK_THEME, createTheme('dark', element))
}

function registerSpringLogLanguage() {
  monaco.languages.register({ id: 'springlog' })
  monaco.languages.setMonarchTokensProvider('springlog', {
    tokenizer: {
      root: [
        [/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}\+\d{2}:\d{2}/, 'timestamp'],

        [/\bTRACE\b/, 'log-level-trace'],
        [/\bDEBUG\b/, 'log-level-debug'],
        [/\bINFO\b/, 'log-level-info'],
        [/\bWARN\b/, 'log-level-warn'],
        [/\bERROR\b/, 'log-level-error'],
        [/\bFATAL\b/, 'log-level-error'],

        [/\b\d+\s+---/, 'process-id'],

        [/\[[^\]]+\]/, 'thread-name'],

        [/\b[a-z]+(\.[a-z][a-zA-Z0-9]*)*\.[A-Z][a-zA-Z0-9]*\b/, 'class-name'],

        [/\b\w*Exception\b/, 'exception-name'],
        [/\b\w*Error\b/, 'exception-name'],

        [/^\s*at\s+/, 'stack-trace-at'],
        [/^Caused by:/, 'caused-by'],

        [/\([^)]*\.java:\d+\)/, 'file-location'],
        [/\(Unknown Source\)/, 'unknown-source'],
        [/\(Native Method\)/, 'native-method'],

        [/~\[[^\]]+\.jar[^\]]*\]/, 'jar-path'],

        [/https?:\/\/[^\s]+/, 'url'],

        [/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}(:\d+)?\b/, 'ip-address'],

        [/---/, 'separator'],

        [/"[^"]*"/, 'string'],
        [/'[^']*'/, 'string'],

        [/\b\d+\b/, 'number'],
      ],
    },
  })
}

export function useMonaco(value: Ref<string | undefined>) {
  const container = useTemplateRef<HTMLDivElement>('container')
  const editor = shallowRef<monaco.editor.IStandaloneCodeEditor | null>(null)
  let themeObserver: MutationObserver | null = null

  const applyCurrentTheme = () => {
    if (!initialized || !container.value) {
      return
    }
    defineThemes(container.value)
    monaco.editor.setTheme(getThemeName())
  }

  watchEffect(() => {
    if (container.value && !editor.value) {
      if (!initialized) {
        registerSpringLogLanguage()
      }
      defineThemes(container.value)
      initialized = true
      editor.value = monaco.editor.create(container.value, {
        value: value.value ?? '',
        automaticLayout: true,
        readOnly: true,
        language: 'springlog',
        theme: getThemeName(),
        mouseWheelZoom: true,
      })
      editor.value.revealLine(editor.value.getModel()?.getLineCount() ?? 0)
    }
  })

  onMounted(() => {
    themeObserver = new MutationObserver(applyCurrentTheme)
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'style'],
    })
  })

  onUnmounted(() => {
    themeObserver?.disconnect()
    themeObserver = null
    editor.value?.dispose()
    editor.value = null
  })

  return {
    container,
    editor,
  }
}
