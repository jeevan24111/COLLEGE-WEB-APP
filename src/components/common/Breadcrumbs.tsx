import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items }: { items?: BreadcrumbItem[] }) {
  if (!items || items.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
      {items.map((crumb, idx) => (
        <span key={`${crumb.label}-${idx}`} className="inline-flex items-center gap-1">
          {idx > 0 && <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
          {crumb.href ? (
            <Link to={crumb.href} className="hover:text-foreground hover:underline">
              {crumb.label}
            </Link>
          ) : (
            <span className="font-medium text-foreground">{crumb.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
