import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type ThemeMode = 'light' | 'dark' | 'system'
type Density = 'default' | 'compact' | 'loose'

interface UIState {
  sidebarCollapsed: boolean
  /** Mobile-only drawer; never persisted so a refresh always starts closed. */
  mobileSidebarOpen: boolean
  themeMode: ThemeMode
  density: Density
  toggleSidebar: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
  setMobileSidebarOpen: (open: boolean) => void
  setThemeMode: (mode: ThemeMode) => void
  setDensity: (density: Density) => void
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      mobileSidebarOpen: false,
      themeMode: 'system',
      density: 'default',
      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),
      setThemeMode: (mode) => set({ themeMode: mode }),
      setDensity: (density) => set({ density }),
    }),
    {
      name: 'scm-ui',
      // Server and the first client render must agree on the theme; localStorage is
      // applied in an effect by StoreHydrator (see AppProvider).
      skipHydration: true,
      // 抽屉开合是瞬态 UI 状态，刷新后必须关闭；只持久化用户偏好。
      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
        themeMode: state.themeMode,
        density: state.density,
      }),
    }
  )
)
