import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import { ThemeProvider } from "@/components/theme-provider.tsx"
import { RouterProvider } from "react-router-dom"
import { router } from "./router.tsx"
import { Toaster } from "@/components/ui/sonner"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

const provider = new QueryClient()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <QueryClientProvider client={provider}>
        <RouterProvider router={router} />
        <Toaster
          richColors
          position="top-center"
          duration={2000}
          toastOptions={{
            classNames: {
              toast: "rounded-xl bg-opacity-70 backdrop-blur-md",
            },
          }}
        />
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>
)
