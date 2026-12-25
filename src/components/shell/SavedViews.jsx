import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { SAVED_VIEWS_KEY } from '../../constants/scope';
import { useToast } from '../../hooks/toastContext';
import { useStoredState } from '../../hooks/useStoredState';
import Icon from '../ui/Icon';

const NO_VIEWS = [];

const SavedViews = () => {
  const location = useLocation();
  const toast = useToast();
  const [views, setViews] = useStoredState(SAVED_VIEWS_KEY, NO_VIEWS);
  const [isNaming, setIsNaming] = useState(false);
  const [name, setName] = useState('');

  const save = (event) => {
    event.preventDefault();
    if (!name.trim()) return;
    const params = new URLSearchParams(location.search);
    // A focused moment goes stale; the filters around it do not.
    params.delete('focusTs');
    const query = params.toString();
    setViews((current) => [
      ...current,
      {
        id: `view-${Date.now()}`,
        name: name.trim(),
        to: `${location.pathname}${query ? `?${query}` : ''}`,
      },
    ]);
    setName('');
    setIsNaming(false);
    toast('View saved');
  };

  const remove = (view) => {
    const previous = views;
    setViews((current) => current.filter((item) => item.id !== view.id));
    toast(`Removed "${view.name}"`, { label: 'Undo', onClick: () => setViews(previous) });
  };

  return (
    <section aria-labelledby="saved-views">
      <div className="flex items-center justify-between pl-3">
        <h2 id="saved-views" className="font-semibold">
          Saved views
        </h2>
        {!isNaming ? (
          <button type="button" className="text-link px-2 py-1" onClick={() => setIsNaming(true)}>
            Save this
          </button>
        ) : null}
      </div>

      {isNaming ? (
        <form onSubmit={save} className="mt-1 space-y-2 px-2">
          <input
            autoFocus
            className="field"
            aria-label="View name"
            placeholder="Checkout errors"
            maxLength={40}
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => event.key === 'Escape' && setIsNaming(false)}
          />
          <div className="flex gap-2">
            <button type="submit" className="btn btn-primary" disabled={!name.trim()}>
              Save view
            </button>
            <button type="button" className="btn" onClick={() => setIsNaming(false)}>
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      <ul className="mt-1">
        {views.map((view) => (
          <li key={view.id} className="group flex items-center rounded-full hover:bg-white">
            <Link to={view.to} className="flex min-w-0 flex-1 items-center gap-2 px-3 py-1.5">
              <Icon name="bookmark" className="h-3.5 w-3.5 text-muted" />
              <span className="truncate">{view.name}</span>
            </Link>
            <button
              type="button"
              aria-label={`Remove ${view.name}`}
              className="icon-btn opacity-0 focus-visible:opacity-100 group-hover:opacity-100"
              onClick={() => remove(view)}
            >
              <Icon name="close" className="h-3 w-3" />
            </button>
          </li>
        ))}
      </ul>
      {!views.length && !isNaming ? (
        <p className="px-3 py-1 text-muted">Keep the page, project and filters you come back to.</p>
      ) : null}
    </section>
  );
};

export default SavedViews;
