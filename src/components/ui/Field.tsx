"use client";

import {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
  useEffect,
  useRef,
} from "react";

const base =
  "w-full rounded-md border border-stone-300 px-3 py-2 text-sm text-gray-800 outline-none transition-colors focus:border-primary focus:ring-1 focus:ring-primary disabled:bg-stone-100";

export const Input = ({ className = "", ...p }: InputHTMLAttributes<HTMLInputElement>) => (
  <input className={`${base} ${className}`} {...p} />
);

export const Textarea = ({
  className = "",
  ...p
}: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea className={`${base} ${className}`} {...p} />
);

export const Select = ({
  className = "",
  ...p
}: SelectHTMLAttributes<HTMLSelectElement>) => (
  <select className={`${base} bg-white ${className}`} {...p} />
);

export const Checkbox = ({
  label,
  indeterminate = false,
  className = "",
  ...p
}: InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  indeterminate?: boolean;
}) => {
  const ref = useRef<HTMLInputElement>(null);

  // Indeterminate is only settable through the DOM, not as an attribute.
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);

  const input = (
    <input
      ref={ref}
      type="checkbox"
      className={`h-4 w-4 cursor-pointer rounded border-stone-300 text-primary focus:ring-primary ${className}`}
      {...p}
    />
  );

  if (!label) return input;
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-gray-700">
      {input}
      {label}
    </label>
  );
};

export const Field = ({
  label,
  htmlFor,
  required,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  children: ReactNode;
}) => (
  <div className="flex flex-col gap-1.5">
    <label htmlFor={htmlFor} className="text-sm font-medium text-gray-700">
      {label}
      {required && <span className="text-red-600"> *</span>}
    </label>
    {children}
    {hint && <span className="text-xs text-gray-400">{hint}</span>}
  </div>
);
