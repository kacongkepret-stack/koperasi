"use client"

import { useState, type ChangeEventHandler } from "react"
import { Eye, EyeOff, Lock } from "lucide-react"
import { cn } from "@/lib/utils"

interface PasswordInputProps {
  id?: string
  name?: string
  placeholder?: string
  required?: boolean
  minLength?: number
  maxLength?: number
  autoComplete?: string
  value?: string
  onChange?: ChangeEventHandler<HTMLInputElement>
  showLockIcon?: boolean
  className?: string
}

export function PasswordInput({
  id,
  name,
  placeholder = "••••••••",
  required = true,
  minLength,
  maxLength,
  autoComplete,
  value,
  onChange,
  showLockIcon = true,
  className,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative group">
      {showLockIcon && (
        <Lock className="w-4 h-4 text-slate-400 group-focus-within:text-emerald-600 transition-colors absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
      )}
      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        required={required}
        minLength={minLength}
        maxLength={maxLength}
        autoComplete={autoComplete}
        {...(value !== undefined ? { value } : {})}
        onChange={onChange}
        placeholder={placeholder}
        className={cn(
          "w-full py-2.5 pr-10 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all",
          showLockIcon ? "pl-10" : "pl-3",
          className
        )}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={visible ? "Sembunyikan password" : "Lihat password"}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors z-10 cursor-pointer"
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  )
}
