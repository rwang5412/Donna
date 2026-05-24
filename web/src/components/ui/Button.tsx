import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "danger" | "success" | "warning";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-zinc-900 text-white hover:bg-zinc-800 border border-zinc-900 shadow-sm",
  secondary:
    "bg-white text-zinc-900 hover:bg-zinc-50 border border-zinc-300 shadow-sm",
  danger:
    "bg-white text-red-800 hover:bg-red-50 border border-red-300 shadow-sm",
  success:
    "bg-emerald-800 text-white hover:bg-emerald-900 border border-emerald-800 shadow-sm",
  warning:
    "bg-white text-amber-800 hover:bg-amber-50 border border-amber-400 shadow-sm",
};

export function Button({
  variant = "primary",
  className = "",
  disabled,
  loading = false,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${variantClasses[variant]} ${className}`}
      {...props}
    >
      {loading && (
        <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" />
      )}
      {children}
    </button>
  );
}
