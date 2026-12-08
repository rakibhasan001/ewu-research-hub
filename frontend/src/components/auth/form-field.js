const controlStyles =
  "input input-bordered h-12 w-full rounded-xl border-[#dce2e9] bg-white text-sm text-[#171717] placeholder:text-[#9aa3ae] focus:border-[#173b70] focus:outline-none focus:ring-4 focus:ring-[#173b70]/10";

function FieldError({ error, id }) {
  if (!error) {
    return null;
  }

  return (
    <p className="mt-1.5 text-xs font-medium text-[#b42318]" id={id} role="alert">
      {error}
    </p>
  );
}

export function AuthField({
  autoComplete,
  error,
  id,
  label,
  maxLength,
  name,
  onChange,
  placeholder,
  required = false,
  type = "text",
  value,
}) {
  const errorId = `${id}-error`;

  return (
    <div className="form-control">
      <label className="label pb-2" htmlFor={id}>
        <span className="label-text text-sm font-medium text-[#344054]">
          {label}
          {required && <span className="ml-1 text-[#173b70]">*</span>}
        </span>
      </label>
      <input
        autoComplete={autoComplete}
        aria-describedby={error ? errorId : undefined}
        aria-invalid={Boolean(error)}
        className={`${controlStyles} ${error ? "border-[#d92d20] focus:border-[#d92d20] focus:ring-[#d92d20]/10" : ""}`}
        id={id}
        maxLength={maxLength}
        name={name}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        type={type}
        value={value}
      />
      <FieldError error={error} id={errorId} />
    </div>
  );
}
