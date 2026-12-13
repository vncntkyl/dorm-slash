import { Button } from "./ui/button"
import { useLocation, useNavigate } from "react-router-dom"
import { CaretLeftIcon } from "@phosphor-icons/react"

interface NavigateBackProps {
  to?: string
  label?: string
  replace?: boolean
}
function NavigateBack({
  to,
  label = "Go Back",
  replace = false,
}: NavigateBackProps) {
  const location = useLocation()
  const navigate = useNavigate()

  const handleBack = () => {
    if (location.state) {
      navigate(location.state.from ?? "/", {
        replace: true,
      })
    } else {
      if (to) {
        navigate(to, { replace })
      } else {
        navigate(-1)
      }
    }
  }
  return (
    <Button
      variant="ghost"
      aria-label={label}
      onClick={handleBack}
      className="flex items-center rounded-full px-0"
    >
      <CaretLeftIcon className="size-3" />
      <p className="text-sm">{label}</p>
    </Button>
  )
}

export default NavigateBack
