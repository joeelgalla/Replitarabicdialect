import { dialectTypes, dialectLabels, type DialectType } from "@shared/schema";

interface ContextSelectorProps {
  value: DialectType;
  onChange: (value: DialectType) => void;
}

export function ContextSelector({ value, onChange }: ContextSelectorProps) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Dialect context">
      {dialectTypes.map((dialect) => (
        <button
          key={dialect}
          type="button"
          role="radio"
          aria-checked={value === dialect}
          onClick={() => onChange(dialect)}
          data-testid={`button-context-${dialect}`}
          className={`
            px-3 py-1.5 text-xs font-medium uppercase tracking-wide rounded-full
            transition-colors duration-150
            ${
              value === dialect
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover-elevate active-elevate-2"
            }
          `}
        >
          {dialectLabels[dialect]}
        </button>
      ))}
    </div>
  );
}
