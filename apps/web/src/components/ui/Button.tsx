import type { ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "secondary" | "icon" | "destructive";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "gradient-purple-pink text-white shadow-lg shadow-purple-500/20 hover:opacity-95",
  secondary:
    "glass-surface text-[var(--color-text-primary)] hover:border-white/20",
  icon: "glass-surface p-2 rounded-full hover:border-white/20",
  destructive:
    "bg-red-500/20 text-red-200 border border-red-400/30 hover:bg-red-500/30",
};

export function Button({ variant = "primary", className = "", ...props }: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition ${variantClasses[variant]} ${className}`}
      {...props}
    />
  );
}
