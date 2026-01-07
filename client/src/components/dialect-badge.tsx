import { Badge } from "@/components/ui/badge";
import { dialectLabels, type DialectType } from "@shared/schema";

interface DialectBadgeProps {
  dialect: DialectType;
  size?: "sm" | "default";
}

const dialectColors: Record<DialectType, string> = {
  auto: "bg-muted text-muted-foreground",
  quran: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200",
  msa: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200",
  egyptian: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200",
  levantine: "bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-200",
};

export function DialectBadge({ dialect, size = "default" }: DialectBadgeProps) {
  return (
    <Badge
      variant="secondary"
      className={`
        ${dialectColors[dialect]}
        ${size === "sm" ? "text-[10px] px-1.5 py-0" : "text-xs"}
        uppercase tracking-wide font-medium no-default-active-elevate
      `}
      data-testid={`badge-dialect-${dialect}`}
    >
      {dialectLabels[dialect]}
    </Badge>
  );
}

interface DialectBadgeListProps {
  dialects: DialectType[];
  size?: "sm" | "default";
}

export function DialectBadgeList({ dialects, size = "default" }: DialectBadgeListProps) {
  if (dialects.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-1.5">
      {dialects.map((dialect) => (
        <DialectBadge key={dialect} dialect={dialect} size={size} />
      ))}
    </div>
  );
}
