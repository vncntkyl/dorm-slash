import { useTheme } from "@/components/theme-provider"
import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { MoonIcon } from "@phosphor-icons/react"
import { useId } from "react"
import PageHeader from "@/components/page-header"

function Appearance() {
  const { setTheme, resolvedTheme } = useTheme()
  const nightModeId = useId()
  return (
    <div className="flex min-h-full w-full flex-col items-center pb-4">
      <PageHeader header="Appearance" />
      <main className="w-full pt-2">
        <Card className="w-full max-w-lg shrink-0 gap-4 rounded-full border-t border-white/30 bg-card/75 py-5 shadow-md ring-0 backdrop-blur-xl">
          <CardContent className="flex w-full flex-row items-center justify-between">
            <Label
              htmlFor={nightModeId}
              className="flex cursor-pointer items-center gap-2"
            >
              <div className="rounded-full bg-primary/20 p-2.5">
                <MoonIcon
                  weight="duotone"
                  size={24}
                  className="text-primary dark:text-white"
                />
              </div>
              <div>
                <p className="leading-snug">Night Mode</p>
                <p
                  id={`${nightModeId}-description`}
                  className="font-normal text-muted-foreground"
                >
                  Turn on night mode.
                </p>
              </div>
            </Label>
            <Switch
              id={nightModeId}
              aria-describedby={`${nightModeId}-description`}
              size="lg"
              checked={resolvedTheme === "dark"}
              onCheckedChange={(checked) => {
                setTheme(checked ? "dark" : "light")
              }}
            />
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

export default Appearance
