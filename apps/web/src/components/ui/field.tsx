import { type ComponentProps, useId } from "react";

type FieldProps = Omit<ComponentProps<"input">, "className" | "id"> & {
  label: string;
  help?: string | undefined;
  error?: string | undefined;
};

/** Campo com rótulo, ajuda e erro ligados por aria. Aceita `type="date"` e `ref`. */
export function Field({ label, help, error, ...props }: FieldProps) {
  const id = useId();
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const describedBy = [error && errorId, help && helpId].filter(Boolean).join(" ");

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block font-medium text-sm">
        {label}
      </label>
      <input
        {...props}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className="mt-1 block min-h-12 w-full min-w-0 rounded-control border border-border-control bg-surface px-3 py-2 text-base text-text aria-invalid:border-2 aria-invalid:border-danger"
      />
      {error && (
        <p id={errorId} className="mt-1 font-medium text-danger text-xs">
          {error}
        </p>
      )}
      {help && (
        <p id={helpId} className="mt-1 text-text-muted text-xs">
          {help}
        </p>
      )}
    </div>
  );
}
