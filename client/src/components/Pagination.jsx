export default function Pagination({ page, totalPages, total, onPage }) {
  if (totalPages <= 1) return <p className="muted">{total} application{total === 1 ? '' : 's'}</p>;
  return (
    <nav className="pagination" aria-label="Pagination">
      <button type="button" className="btn btn-small" disabled={page <= 1} onClick={() => onPage(page - 1)}>‹ Prev</button>
      <span>Page {page} of {totalPages} · {total} total</span>
      <button type="button" className="btn btn-small" disabled={page >= totalPages} onClick={() => onPage(page + 1)}>Next ›</button>
    </nav>
  );
}
