import { ChevronLeft, ChevronRight } from "lucide-react";

export function AdminPagination({
  page,
  pageCount,
  total,
  label = "items",
  onPage,
}: {
  page: number;
  pageCount: number;
  total: number;
  label?: string;
  onPage: (page: number) => void;
}) {
  if (pageCount <= 1) return null;
  const safePage = Math.min(Math.max(1, page), pageCount);
  return (
    <div className="adm-pagination" role="navigation" aria-label="Pagination">
      <span>
        Page <strong>{safePage}</strong> of <strong>{pageCount}</strong> · {total} {label}
      </span>
      <div className="adm-pagination-actions">
        <button
          type="button"
          className="adm-btn adm-btn-outline adm-btn-sm"
          disabled={safePage <= 1}
          onClick={() => onPage(safePage - 1)}
        >
          <ChevronLeft aria-hidden="true" /> Previous
        </button>
        <button
          type="button"
          className="adm-btn adm-btn-outline adm-btn-sm"
          disabled={safePage >= pageCount}
          onClick={() => onPage(safePage + 1)}
        >
          Next <ChevronRight aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
