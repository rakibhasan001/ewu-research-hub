"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function PasswordField({
  autoComplete,
  error,
  id,
  label,
  maxLength,
  minLength,
  name,
  onChange,
  placeholder = "Enter your password",
  required = false,
  value,
}) {
  const [isVisible, setIsVisible] = useState(false);
  const errorId = `${id}-error`;

  return (
    <div className="form-control">
      <label className="label pb-2" htmlFor={id}>
        <span className="label-text text-sm font-medium text-[#344054]">
          {label}
          {required && <span className="ml-1 text-[#173b70]">*</span>}
        </span>
      </label>
      <div className="relative">
        <input
          autoComplete={autoComplete}
          aria-describedby={error ? errorId : undefined}
          aria-invalid={Boolean(error)}
          className={`input input-bordered h-12 w-full rounded-xl border-[#dce2e9] bg-white pr-12 text-sm text-[#171717] placeholder:text-[#9aa3ae] focus:border-[#173b70] focus:outline-none focus:ring-4 focus:ring-[#173b70]/10 ${error ? "border-[#d92d20] focus:border-[#d92d20] focus:ring-[#d92d20]/10" : ""}`}
          id={id}
          maxLength={maxLength}
          minLength={minLength}
          name={name}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          type={isVisible ? "text" : "password"}
          value={value}
        />
        <button
          aria-label={isVisible ? "Hide password" : "Show password"}
          aria-pressed={isVisible}
          className="btn btn-ghost btn-sm btn-square absolute right-1 top-1/2 -translate-y-1/2 rounded-lg text-[#737e8c] hover:bg-[#f3f6fa] hover:text-[#173b70]"
          onClick={() => setIsVisible((visible) => !visible)}
          type="button"
        >
          {isVisible ? (
            <EyeOff aria-hidden="true" size={17} />
          ) : (
            <Eye aria-hidden="true" size={17} />
          )}
        </button>
      </div>
      {error && (
        <p
          className="mt-1.5 text-xs font-medium text-[#b42318]"
          id={errorId}
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  );
}
