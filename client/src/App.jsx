import { useCallback, useEffect, useState } from 'react';
import * as api from './api/client';
import { useApplications } from './hooks/useApplications';
import { useDebounce } from './hooks/useDebounce';
import StatsBar from './components/StatsBar';
import Toolbar from './components/Toolbar';
import ApplicationList from './components/ApplicationList';
import ApplicationForm from './components/ApplicationForm';
import Pagination from './components/Pagination';
import Modal from './components/Modal';

export default function App() {
  // Filter state
  const [searchInput, setSearchInput] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const search = useDebounce(searchInput.trim(), 300);

  // Modal state: null = closed; {} = create; { application } = edit
  const [formState, setFormState] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [toast, setToast] = useState(null);

  const { items, meta, stats, loading, error, reload } = useApplications({ status, search, sort, page });

  // Any filter change goes back to page 1. Done in the same handler as
  // the filter change so React batches both updates into one request.
  const changeStatus = (value) => { setStatus(value); setPage(1); };
  const changeSort = (value) => { setSort(value); setPage(1); };
  const changeSearch = (value) => { setSearchInput(value); setPage(1); };

  // If a delete empties the last page, step back a page.
  useEffect(() => {
    if (!loading && items.length === 0 && page > 1) setPage((p) => p - 1);
  }, [items, loading, page]);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  async function handleSave(payload) {
    if (formState.application) {
      await api.updateApplication(formState.application._id, payload);
      notify('Application updated');
    } else {
      await api.createApplication(payload);
      notify('Application added');
    }
    // Errors thrown above propagate to the form, which shows them.
    setFormState(null);
    reload();
  }

  async function handleStatusChange(app, newStatus) {
    try {
      await api.updateApplication(app._id, { status: newStatus });
      notify(`${app.company} moved to ${newStatus}`);
      reload();
    } catch (err) {
      notify(err.message, 'error');
    }
  }

  async function confirmDelete() {
    try {
      await api.deleteApplication(toDelete._id);
      notify('Application deleted');
      reload();
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setToDelete(null);
    }
  }

  return (
    <div className="container">
      <header className="app-header">
        <h1>AppTrack</h1>
        <p className="muted">Keep every job and internship application, status and follow-up in one place.</p>
      </header>

      <StatsBar stats={stats} activeStatus={status} onSelectStatus={changeStatus} />

      <Toolbar
        search={searchInput}
        status={status}
        sort={sort}
        onSearch={changeSearch}
        onStatus={changeStatus}
        onSort={changeSort}
        onAdd={() => setFormState({})}
      />

      {error && (
        <div className="alert alert-error">
          {error} <button type="button" className="btn btn-small" onClick={reload}>Retry</button>
        </div>
      )}

      {!error && (
        <>
          <ApplicationList
            items={items}
            loading={loading}
            hasFilters={Boolean(status || search)}
            onEdit={(application) => setFormState({ application })}
            onDelete={setToDelete}
            onStatusChange={handleStatusChange}
          />
          <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} onPage={setPage} />
        </>
      )}

      {formState && (
        <Modal title={formState.application ? 'Edit application' : 'Add application'} onClose={() => setFormState(null)}>
          <ApplicationForm application={formState.application} onSubmit={handleSave} onCancel={() => setFormState(null)} />
        </Modal>
      )}

      {toDelete && (
        <Modal title="Delete application?" onClose={() => setToDelete(null)}>
          <p>
            This will permanently delete <strong>{toDelete.role}</strong> at <strong>{toDelete.company}</strong>.
          </p>
          <div className="form-actions">
            <button type="button" className="btn" onClick={() => setToDelete(null)}>Cancel</button>
            <button type="button" className="btn btn-danger" onClick={confirmDelete}>Delete</button>
          </div>
        </Modal>
      )}

      {toast && <div className={`toast toast-${toast.type}`} role="status">{toast.message}</div>}
    </div>
  );
}
