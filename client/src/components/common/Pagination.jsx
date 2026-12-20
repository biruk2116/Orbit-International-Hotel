import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages, total, limit } = pagination;

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-ivory-200 pt-4 text-xs text-slate-500 dark:border-navy-800 dark:text-slate-400">
      <span>
        Showing {Math.min((page - 1) * limit + 1, total)}–{Math.min(page * limit, total)} of {total} records
      </span>
      <div className="flex items-center gap-1.5">
        <button
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-ivory-300 px-2.5 py-1.5 font-medium text-navy-900 hover:bg-ivory-200 disabled:opacity-40 dark:border-navy-700 dark:text-ivory-100 dark:hover:bg-navy-800"
        >
          <ChevronLeft className="h-3.5 w-3.5" /> Prev
        </button>
        <span className="px-2 font-semibold text-navy-900 dark:text-ivory-100">
          {page} / {totalPages}
        </span>
        <button
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-ivory-300 px-2.5 py-1.5 font-medium text-navy-900 hover:bg-ivory-200 disabled:opacity-40 dark:border-navy-700 dark:text-ivory-100 dark:hover:bg-navy-800"
        >
          Next <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
