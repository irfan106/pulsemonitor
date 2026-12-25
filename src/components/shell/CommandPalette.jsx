import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PAGES, PROJECTS, SAVED_VIEWS_KEY, WORKSPACES } from '../../constants/scope';
import { TIME_RANGE_OPTIONS } from '../../constants/timeRanges';
import { useScope } from '../../hooks/useScope';
import { useStoredState } from '../../hooks/useStoredState';
import Dialog from '../ui/Dialog';

const NO_VIEWS = [];

const CommandPalette = ({ onClose, onCopyLink }) => {
  const navigate = useNavigate();
  const { setParams, linkTo } = useScope();
  const [views] = useStoredState(SAVED_VIEWS_KEY, NO_VIEWS);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const commands = useMemo(
    () => [
      ...PAGES.map(({ path, label }) => ({ group: 'Page', label, run: () => navigate(linkTo(path)) })),
      {
        group: 'Page',
        label: 'Error logs',
        run: () => navigate(linkTo('/logs', { level: 'error' })),
      },
      ...views.map((view) => ({ group: 'Saved view', label: view.name, run: () => navigate(view.to) })),
      ...PROJECTS.map((project) => ({
        group: 'Project',
        label: project,
        run: () => setParams({ project, focusTs: null }),
      })),
      ...WORKSPACES.map(({ value, label }) => ({
        group: 'Workspace',
        label,
        run: () => setParams({ workspace: value, focusTs: null }),
      })),
      ...TIME_RANGE_OPTIONS.map(({ label, seconds }) => ({
        group: 'Time range',
        label,
        run: () => setParams({ range: seconds, focusTs: null }),
      })),
      { group: 'Action', label: 'Copy link to this view', run: onCopyLink },
    ],
    [linkTo, navigate, onCopyLink, setParams, views]
  );

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = commands.filter(({ group, label }) => {
    const text = `${group} ${label}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });

  const run = (command) => {
    if (!command) return;
    onClose();
    command.run();
  };

  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!matches.length) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const next = (activeIndex + step + matches.length) % matches.length;
      setActiveIndex(next);
      document.getElementById(`command-${next}`)?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter') {
      event.preventDefault();
      run(matches[activeIndex]);
    }
  };

  return (
    <Dialog label="Jump to" onClose={onClose} className="mb-auto mt-[12vh] max-w-lg">
      <input
        autoFocus
        role="combobox"
        aria-expanded="true"
        aria-controls="command-list"
        aria-activedescendant={matches.length ? `command-${activeIndex}` : undefined}
        aria-label="Search pages, projects and time ranges"
        placeholder="Search pages, projects, time ranges"
        className="w-full border-b border-line px-4 py-3 text-base outline-none placeholder:text-muted"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setActiveIndex(0);
        }}
        onKeyDown={onKeyDown}
      />
      <ul id="command-list" role="listbox" aria-label="Results" className="max-h-80 overflow-y-auto p-1.5">
        {matches.map((command, index) => (
          <li
            key={`${command.group}-${command.label}-${index}`}
            id={`command-${index}`}
            role="option"
            aria-selected={index === activeIndex}
            className={`flex cursor-pointer items-center justify-between rounded-full px-3.5 py-2 ${
              index === activeIndex ? 'bg-accent-soft' : ''
            }`}
            onMouseMove={() => setActiveIndex(index)}
            onClick={() => run(command)}
          >
            <span className="font-medium">{command.label}</span>
            <span className="text-muted">{command.group}</span>
          </li>
        ))}
      </ul>
      {!matches.length ? (
        <p className="px-4 pb-4 text-muted">Nothing matches &quot;{query}&quot;. Try a page or project name.</p>
      ) : null}
    </Dialog>
  );
};

export default CommandPalette;
