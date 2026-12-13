import { useEffect, useState } from "react"
import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "./input-group"

interface SearchInputProps extends Omit<
  React.ComponentProps<typeof Input>,
  "onChange" | "value" | "defaultValue"
> {
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  onSearch?: (value: string) => void
  debounce?: number
}

export function SearchInput({
  value,
  defaultValue = "",
  onChange,
  onSearch,
  debounce = 300,
  placeholder = "Search...",
  className,
  disabled,
  ...props
}: SearchInputProps) {
  const [internalValue, setInternalValue] = useState(defaultValue)

  const isControlled = value !== undefined
  const search = isControlled ? value : internalValue

  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch?.(search)
    }, debounce)

    return () => clearTimeout(timer)
  }, [search, debounce, onSearch])

  const handleChange = (nextValue: string) => {
    if (!isControlled) {
      setInternalValue(nextValue)
    }

    onChange?.(nextValue)
  }

  return (
    <InputGroup className="h-12 rounded-full bg-input/30 overflow-hidden">
      <InputGroupAddon className="pl-4">
        <MagnifyingGlassIcon className="text-white" />
      </InputGroupAddon>
      <InputGroupInput
        {...props}
        type="search"
        value={search}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => handleChange(e.target.value)}
        className="text-white placeholder:text-white/60 [&::-webkit-search-cancel-button]:hidden"
      />
      {search && !disabled && (
        <InputGroupAddon className="pl-4" align="inline-end">
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => handleChange("")}
            className="text-white -translate-x-2"
          >
            <XIcon className="size-4" />
          </button>
        </InputGroupAddon>
      )}
    </InputGroup>
  )
}
