'use client'

import { ReactNode, useEffect, useMemo, useState } from 'react'
import { Toaster } from '@/components/ui/sonner'
import { useUIStore } from '@/stores/ui-store'

interface ThemeProviderProps {
  children: ReactNode
}

/**
 * Theme runtime for the shadcn/ui token system.
 *
 * Light and dark are driven by the data-theme attribute on <html>; every
 * component reads the design tokens through CSS variables, so there is no
 * second component-library theme object to keep in sync. The toast viewport
 * lives here because it must follow the same attribute.
 */
export default function ThemeProvider({ children }: ThemeProviderProps) {
  const { themeMode, density } = useUIStore()
  const [systemDark, setSystemDark] = useState(false)

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const update = () => setSystemDark(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  const isDark = useMemo(() => {
    if (themeMode === 'system') return systemDark
    return themeMode === 'dark'
  }, [themeMode, systemDark])

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-theme',
      isDark ? 'dark' : 'light'
    )
  }, [isDark])

  // Density is a token concern: [data-density] only reshapes the --table-*
  // variables, so every table reflows without a second theme configuration.
  useEffect(() => {
    document.documentElement.setAttribute('data-density', density)
  }, [density])

  return (
    <>
      {children}
      <Toaster theme={isDark ? 'dark' : 'light'} />
    </>
  )
}
