declare global {
    interface Window {
      Telegram?: {
        WebApp: {
          initData: string
          initDataUnsafe: {
            user?: {
              id: number
              first_name?: string
              last_name?: string
              username?: string
              language_code?: string
              is_premium?: boolean
            }
            auth_date?: number
            hash?: string
          }
          colorScheme: "light" | "dark"
          themeParams: Record<string, string>
          isExpanded: boolean
          expand(): void
          close(): void
          ready(): void
          MainButton: {
            text: string
            isVisible: boolean
            show(): void
            hide(): void
            onClick(callback: () => void): void
          }
        }
      }
    }
  }
  
  export {}
  