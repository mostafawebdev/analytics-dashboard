'use client';

import { useEffect, useState } from 'react';

type SavedView = { name: string; query: string };

const STORAGE_KEY = 'analytics.saved-views';

/**
 * Saved views live in the browser, not on a server: there is no account on this
 * dashboard, and a view is a bookmark with a name.
 */
export function SavedViews({ current }: { current: string }) {
  const [views, setViews] = useState<SavedView[]>([]);
  const [name, setName] = useState('');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      setViews(stored ? (JSON.parse(stored) as SavedView[]) : []);
    } catch {
      setViews([]);
    }
    setLoaded(true);
  }, []);

  const persist = (next: SavedView[]) => {
    setViews(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();

    if (!trimmed) {
      return;
    }

    const withoutDuplicate = views.filter((view) => view.name !== trimmed);
    persist([...withoutDuplicate, { name: trimmed, query: current }].slice(-6));
    setName('');
  };

  const remove = (target: SavedView) => {
    persist(views.filter((view) => view.name !== target.name));
  };

  return (
    <div className="saved">
      <form onSubmit={save} className="saved__form">
        <label htmlFor="view-name" className="saved__label">
          Saved views
        </label>
        <input
          id="view-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Name this view"
          maxLength={40}
          className="saved__input"
        />
        <button type="submit" className="saved__button">
          Save
        </button>
      </form>

      {loaded && views.length > 0 ? (
        <ul className="saved__list">
          {views.map((view) => (
            <li key={view.name} className={view.query === current ? 'saved__item is-current' : 'saved__item'}>
              <a href={`/?${view.query}`}>{view.name}</a>
              <button type="button" onClick={() => remove(view)} aria-label={`Forget ${view.name}`}>
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="saved__empty">A saved view is a filter combination you want to come back to.</p>
      )}
    </div>
  );
}
