"use client";

interface CharacterCounterProps {
  count: number;
  max: number;
}

export function CharacterCounter({ count, max }: CharacterCounterProps) {
  const isOverLimit = count > max;

  return (
    <span
      className={`text-sm ${isOverLimit ? "text-red-600 font-medium" : "text-gray-500"}`}
      aria-live="polite"
      aria-label={`${count} of ${max} characters${isOverLimit ? ", limit exceeded" : ""}`}
    >
      {count}/{max}
    </span>
  );
}
