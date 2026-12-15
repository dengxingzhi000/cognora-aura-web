/*
 * TypeScript mirror of src/lib/design-tokens.css.
 *
 * Vercel/Geist palette: monochrome primary, hairline borders, blue reserved
 * for links and focus. Keep the two files in sync; the CSS custom properties
 * remain the runtime source for Tailwind and canvas charts.
 */
export const tokens = {
  layout: {
    headerHeight: 56,
    sidebarWidth: 264,
    sidebarCollapsedWidth: 64,
    contentPadding: 24,
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
    xxxl: 64,
  },

  fontSize: {
    micro: 12,
    xs: 12,
    sm: 14,
    base: 14,
    lg: 16,
    xl: 20,
    xxl: 24,
    display: 32,
  },

  fontFamily: {
    sans: 'var(--font-geist-sans), "GeistSans", "GeistSans Fallback", Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", Arial, sans-serif',
    serif: 'var(--font-geist-sans), "GeistSans", "GeistSans Fallback", Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", Arial, sans-serif',
    mono: 'var(--font-geist-mono), ui-monospace, "SF Mono", "Cascadia Mono", Menlo, Consolas, monospace',
  },

  /* Controls 6, cards 8, dialogs 12. */
  radius: {
    xs: 4,
    sm: 6,
    base: 6,
    md: 8,
    lg: 8,
    xl: 12,
    xxl: 16,
    pill: 999,
  },

  table: {
    headerHeight: 40,
    headerFontSize: 12,
    fontSize: 14,
    rowHeight: 44,
    cellPaddingX: 12,
    cellPaddingY: 12,
  },

  colors: {
    light: {
      brand: '#000000',
      brandStrong: '#333333',
      brandWash: '#FAFAFA',
      primary: '#000000',
      primaryHover: '#333333',
      primaryActive: '#000000',
      primaryBg: '#F2F2F2',
      primarySoft: '#FAFAFA',
      primaryText: '#000000',
      primaryOn: '#FFFFFF',

      success: '#067A46',
      successHover: '#05603A',
      successText: '#05603A',
      successSoft: 'rgba(6, 122, 70, 0.10)',
      warning: '#AB570A',
      warningHover: '#8C4A08',
      warningText: '#8C4A08',
      warningSoft: 'rgba(171, 87, 10, 0.10)',
      error: '#E5484D',
      errorHover: '#D93D42',
      errorText: '#C62A2F',
      errorSoft: 'rgba(229, 72, 77, 0.10)',
      info: '#0070F3',
      infoText: '#0060DF',
      infoSoft: 'rgba(0, 112, 243, 0.10)',

      bgLayout: '#FFFFFF',
      bgContainer: '#FFFFFF',
      bgElevated: '#FFFFFF',
      bgSider: '#FAFAFA',
      bgHeader: '#FFFFFF',
      bgSunken: '#F2F2F2',
      bgTertiary: '#EAEAEA',
      bgHover: '#F2F2F2',
      bgInk: '#000000',

      text: '#000000',
      textSecondary: '#666666',
      textTertiary: '#8F8F8F',
      border: '#EAEAEA',
      borderSecondary: '#F2F2F2',
      borderStrong: '#D4D4D4',
      input: '#EAEAEA',

      chart: [
        '#0070F3',
        '#7928CA',
        '#EB367F',
        '#0D9488',
        '#AB570A',
        '#067A46',
        '#E5484D',
        '#8F8F8F',
      ],
    },

    dark: {
      brand: '#EDEDED',
      brandStrong: '#FFFFFF',
      brandWash: '#111111',
      primary: '#EDEDED',
      primaryHover: '#FFFFFF',
      primaryActive: '#D4D4D4',
      primaryBg: '#1F1F1F',
      primarySoft: '#111111',
      primaryText: '#EDEDED',
      primaryOn: '#0A0A0A',

      success: '#50E3C2',
      successHover: '#79F8DA',
      successText: '#79F8DA',
      successSoft: 'rgba(80, 227, 194, 0.14)',
      warning: '#F5A623',
      warningHover: '#FFB84D',
      warningText: '#FFB84D',
      warningSoft: 'rgba(245, 166, 35, 0.14)',
      error: '#FF6369',
      errorHover: '#FF8A8E',
      errorText: '#FF8A8E',
      errorSoft: 'rgba(255, 99, 105, 0.14)',
      info: '#3291FF',
      infoText: '#6CB6FF',
      infoSoft: 'rgba(50, 145, 255, 0.14)',

      bgLayout: '#000000',
      bgContainer: '#0A0A0A',
      bgElevated: '#111111',
      bgSider: '#000000',
      bgHeader: '#000000',
      bgSunken: '#111111',
      bgTertiary: '#1A1A1A',
      bgHover: '#1A1A1A',
      bgInk: '#EDEDED',

      text: '#EDEDED',
      textSecondary: '#A1A1A1',
      textTertiary: '#7D7D7D',
      border: '#1F1F1F',
      borderSecondary: '#1A1A1A',
      borderStrong: '#333333',
      input: '#333333',

      chart: [
        '#3291FF',
        '#A78BFA',
        '#FF5CAA',
        '#2DD4BF',
        '#F5A623',
        '#50E3C2',
        '#FF6369',
        '#7D7D7D',
      ],
    },
  },

  /* Overlays only — cards separate with a border. */
  shadow: {
    light: {
      xs: '0 1px 2px rgba(0, 0, 0, 0.04)',
      sm: '0 1px 2px rgba(0, 0, 0, 0.06)',
      md: '0 4px 12px rgba(0, 0, 0, 0.08)',
      lg: '0 16px 40px rgba(0, 0, 0, 0.12)',
    },
    dark: {
      xs: '0 1px 2px rgba(0, 0, 0, 0.40)',
      sm: '0 1px 2px rgba(0, 0, 0, 0.50)',
      md: '0 4px 12px rgba(0, 0, 0, 0.55)',
      lg: '0 16px 40px rgba(0, 0, 0, 0.65)',
    },
  },

  breakpoint: {
    xs: 480,
    sm: 576,
    md: 768,
    lg: 992,
    xl: 1200,
    xxl: 1600,
  },

  duration: {
    fast: 150,
    normal: 200,
    slow: 280,
  },

  zIndex: {
    dropdown: 1050,
    sticky: 1100,
    fixed: 1200,
    modalBackdrop: 1300,
    modal: 1400,
    popover: 1500,
    tooltip: 1600,
  },
} as const

export type Tokens = typeof tokens
export type ThemeColors = (typeof tokens.colors)['light'] | (typeof tokens.colors)['dark']
