import { createContext, useContext, useState, useEffect } from 'react'
import type { ReactNode } from 'react'

const SIDEBAR_COLLAPSED_KEY = 'sidebar_collapsed'

interface SidebarContextType {
    isCollapsed: boolean
    toggleCollapse: () => void
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined)

export function SidebarProvider({ children }: { children: ReactNode }) {
    const [isCollapsed, setIsCollapsed] = useState(() => {
        const saved = localStorage.getItem(SIDEBAR_COLLAPSED_KEY)
        return saved ? JSON.parse(saved) : false
    })

    useEffect(() => {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, JSON.stringify(isCollapsed))
    }, [isCollapsed])

    const toggleCollapse = () => {
        setIsCollapsed(!isCollapsed)
    }

    return (
        <SidebarContext.Provider value={{ isCollapsed, toggleCollapse }}>
            {children}
        </SidebarContext.Provider>
    )
}

export function useSidebar() {
    const context = useContext(SidebarContext)
    if (context === undefined) {
        throw new Error('useSidebar must be used within a SidebarProvider')
    }
    return context
}

