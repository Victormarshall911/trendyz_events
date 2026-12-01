import React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, id, className = "", ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;
    const errorId = `${inputId}-error`;
    const hintId = `${inputId}-hint`;

    return (
      <div className="flex flex-col gap-1.5">
        <label htmlFor={inputId} className="text-[15px] font-semibold text-ink">
          {label}
        </label>
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : hint ? hintId : undefined}
          className={`min-h-[52px] w-full rounded-2xl border bg-surface px-4 py-3 text-base text-ink placeholder:text-ink-muted/75 transition-colors ${
            error ? "border-status-error" : "border-line-input focus:border-forest"
          } ${className}`}
          {...props}
        />
        {hint && !error && (
          <p id={hintId} className="text-[13px] text-ink-muted">
            {hint}
          </p>
        )}
        {error && (
          <p id={errorId} role="alert" className="text-[13px] font-semibold text-status-error">
            {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";

