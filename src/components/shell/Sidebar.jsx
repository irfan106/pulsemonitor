import { NavLink } from 'react-router-dom';
import { PAGES, PROJECTS, WORKSPACES } from '../../constants/scope';
import { useScope } from '../../hooks/useScope';
import Brand from '../ui/Brand';
import Icon from '../ui/Icon';
import SavedViews from './SavedViews';

const Sidebar = ({ openIncidents, onOpenPalette, onCopyLink }) => {
  const { workspace, project, setParams, linkTo } = useScope();

  return (
    <aside className="flex shrink-0 flex-col gap-3 border-b border-line bg-canvas p-3 md:w-60 md:gap-5 md:overflow-y-auto md:border-b-0 md:border-r">
      <div className="flex items-center justify-between px-3 md:pt-1">
        <Brand />
        <button
          type="button"
          className="icon-btn hover:bg-white md:hidden"
          aria-label="Search and jump"
          onClick={onOpenPalette}
        >
          <Icon name="search" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-1">
        <select
          aria-label="Project"
          className="field font-semibold"
          value={project}
          onChange={(event) => setParams({ project: event.target.value, focusTs: null })}
        >
          {PROJECTS.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <select
          aria-label="Workspace"
          className="field"
          value={workspace}
          onChange={(event) => setParams({ workspace: event.target.value, focusTs: null })}
        >
          {WORKSPACES.map(({ value, label }) => (
            <option key={value} value={value}>
              {label} workspace
            </option>
          ))}
        </select>
      </div>

      <nav aria-label="Main" className="flex gap-1 md:flex-col">
        <button
          type="button"
          onClick={onOpenPalette}
          className="hidden items-center gap-2.5 rounded-full px-3 py-1.5 text-muted hover:bg-white hover:text-ink md:flex"
        >
          <Icon name="search" />
          Jump to
          <kbd className="ml-auto font-sans text-xs">Ctrl K</kbd>
        </button>
        {PAGES.map(({ path, label, icon }) => (
          <NavLink
            key={path}
            to={linkTo(path)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-full px-3 py-1.5 font-medium ${
                isActive ? 'bg-accent-soft font-semibold text-accent-dark' : 'text-ink hover:bg-white'
              }`
            }
          >
            <Icon name={icon} />
            {label}
            {path === '/alerts' && openIncidents ? (
              <span
                aria-label={`${openIncidents} open`}
                className="ml-auto min-w-[1.25rem] rounded-full bg-critical-mark px-1.5 text-center text-xs font-semibold leading-5 text-white"
              >
                {openIncidents}
              </span>
            ) : null}
          </NavLink>
        ))}
      </nav>

      <div className="hidden md:block">
        <SavedViews />
      </div>

      <div className="mt-auto hidden flex-col items-start gap-1 px-3 md:flex">
        <button
          type="button"
          className="flex items-center gap-2.5 py-1 text-muted hover:text-ink"
          onClick={onCopyLink}
        >
          <Icon name="link" />
          Copy link to this view
        </button>
        <button
          type="button"
          className="py-1 text-muted hover:text-ink"
          onClick={() => setParams({ auth: 'off' })}
        >
          Sign out
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
