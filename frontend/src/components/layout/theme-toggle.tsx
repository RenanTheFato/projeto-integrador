import { useEffect, useState } from "react"
import { Check, Moon, Sun, Palette } from "lucide-react"
import { DropdownMenu } from "radix-ui"

const THEMES = [
  { value: "dark", label: "Noturno", description: "Azul profundo", icon: Moon },
  { value: "light", label: "Claro", description: "Leitura diurna", icon: Sun },
  { value: "graphite", label: "Grafite", description: "Cinzas neutros", icon: Palette },
] as const
type Theme = typeof THEMES[number]["value"]
const normalize = (value?: string | null): Theme => value === "light" || value === "graphite" ? value : "dark"

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() => normalize(document.documentElement.dataset.theme))
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== "zeno.theme" && event.key !== null) return
      const next = normalize(event.newValue)
      document.documentElement.dataset.theme = next
      setTheme(next)
    }
    window.addEventListener("storage", sync)
    return () => window.removeEventListener("storage", sync)
  }, [])
  const Icon = THEMES.find(item => item.value === theme)!.icon
  return <DropdownMenu.Root>
    <DropdownMenu.Trigger asChild>
      <button type="button" aria-label="Escolher tema" title="Escolher tema"
        className="flex h-9 w-9 shrink-0 items-center justify-center border border-chrome-line text-chrome-muted transition-colors hover:bg-chrome-soft hover:text-chrome-ink">
        <Icon className="h-4 w-4" />
      </button>
    </DropdownMenu.Trigger>
    <DropdownMenu.Portal>
      <DropdownMenu.Content align="end" sideOffset={8} className="theme-menu">
        <DropdownMenu.Label className="theme-menu-label">Aparência do sistema</DropdownMenu.Label>
        <DropdownMenu.RadioGroup value={theme} onValueChange={value => {
          const next = normalize(value)
          setTheme(next)
          document.documentElement.dataset.theme = next
          try { localStorage.setItem("zeno.theme", next) } catch { /* Preferência opcional. */ }
        }}>
          {THEMES.map(({ value, label, description, icon: ItemIcon }) => <DropdownMenu.RadioItem key={value} value={value} className="theme-menu-item">
            <ItemIcon size={17} /><span><strong>{label}</strong><small>{description}</small></span>
            <DropdownMenu.ItemIndicator><Check size={16} /></DropdownMenu.ItemIndicator>
          </DropdownMenu.RadioItem>)}
        </DropdownMenu.RadioGroup>
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  </DropdownMenu.Root>
}
