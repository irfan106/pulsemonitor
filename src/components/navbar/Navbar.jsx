import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import metricsLogo from '../../assets/metrics-gray.png';
import logsLogo from '../../assets/list.png';
import { ALERT_STORAGE_KEYS } from '../../constants/alerts';
import {
  DEFAULT_REFRESH_INTERVAL_MS,
  DEFAULT_TIME_RANGE_SECONDS,
  REFRESH_INTERVAL_OPTIONS,
  TIME_RANGE_OPTIONS,
} from '../../constants/timeRanges';
import { readJsonStorage } from '../../utils/storage';

const Navbar = () => {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const selectedTimeRange = Number(searchParams.get('range') || DEFAULT_TIME_RANGE_SECONDS);
  const selectedRefreshMs = Number(
    searchParams.get('refresh') || DEFAULT_REFRESH_INTERVAL_MS
  );
  const selectedWorkspace = searchParams.get('workspace') || 'default';
  const selectedProject = searchParams.get('project') || 'frontend-app';
  const isAuthenticated = searchParams.get('auth') !== 'off';
  const [openIncidentCount, setOpenIncidentCount] = useState(0);

  useEffect(() => {
    const updateCount = () => {
      const incidents = readJsonStorage(ALERT_STORAGE_KEYS.incidents, []);
      const workspace = searchParams.get('workspace') || 'default';
      const project = searchParams.get('project') || 'frontend-app';
      const count = incidents.filter(
        (item) =>
          item.workspace === workspace &&
          item.project === project &&
          item.status === 'open'
      ).length;
      setOpenIncidentCount(count);
    };

    updateCount();
    const interval = setInterval(updateCount, 1500);
    return () => clearInterval(interval);
  }, [searchParams]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    next.set(key, value);
    setSearchParams(next, { replace: true });
  };

  const getNavTarget = (pathname) => ({
    pathname,
    search: `?${searchParams.toString()}`,
  });

  const getLinkClassName = (pathname) => {
    const isActive = location.pathname === pathname;
    return `group relative flex items-center rounded-xl px-3 py-2 text-lg font-semibold transition ${
      isActive
        ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
        : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
    }`;
  };

  return (
    <header className="sticky top-0 z-20 w-full border-b border-slate-200/80 bg-white/80 backdrop-blur-xl">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-blue-600 via-cyan-500 to-teal-500" />
      <div className="mx-auto w-full px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link to={getNavTarget('/metrics')} className="flex items-center font-bold">
              <div className="ml-1 mr-2 flex items-center gap-3">
                <div className="relative grid h-10 w-10 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-sm font-black text-white shadow-md shadow-blue-600/30">
                  <span>PM</span>
                </div>
                <div className="text-[30px] font-black leading-none tracking-tight text-slate-900 md:text-[34px]">
                  PulseMonitor
                </div>
              </div>
            </Link>
          </div>

          <nav className="flex flex-wrap items-center gap-2 rounded-2xl bg-slate-100/80 p-1.5">
            <Link to={getNavTarget('/metrics')} className={getLinkClassName('/metrics')}>
              <img src={metricsLogo} alt="Metrics" className="mr-2 h-4 w-5" />
              Metrics
            </Link>
            <Link to={getNavTarget('/logs')} className={getLinkClassName('/logs')}>
              <img src={logsLogo} alt="Logs" className="mr-2 h-3 w-4" />
              Logs
            </Link>
            <Link to={getNavTarget('/alerts')} className={getLinkClassName('/alerts')}>
              Alerts
              {openIncidentCount ? (
                <span className="ml-2 rounded-full bg-red-500 px-2 py-0.5 text-xs font-semibold text-white">
                  {openIncidentCount}
                </span>
              ) : null}
            </Link>
          </nav>

          <button
            type="button"
            onClick={() => updateParam('auth', isAuthenticated ? 'off' : 'on')}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:text-slate-900"
          >
            {isAuthenticated ? 'Sign out' : 'Sign in'}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200/90 bg-white/70 p-2 shadow-sm">
          <select
            aria-label="Workspace"
            value={selectedWorkspace}
            onChange={(event) => updateParam('workspace', event.target.value)}
            className="min-w-[180px] rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium text-slate-700 outline-none transition focus:border-blue-500"
          >
            <option value="default">Workspace: Default</option>
            <option value="staging">Workspace: Staging</option>
            <option value="prod">Workspace: Production</option>
          </select>
          <select
            aria-label="Project"
            value={selectedProject}
            onChange={(event) => updateParam('project', event.target.value)}
            className="min-w-[220px] rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium text-slate-700 outline-none transition focus:border-blue-500"
          >
            <option value="frontend-app">Project: frontend-app</option>
            <option value="payments-api">Project: payments-api</option>
            <option value="analytics-worker">Project: analytics-worker</option>
          </select>
          <select
            aria-label="Time range"
            value={selectedTimeRange}
            onChange={(event) => updateParam('range', event.target.value)}
            className="min-w-[170px] rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-700 outline-none transition focus:border-blue-500"
          >
            {TIME_RANGE_OPTIONS.map((option) => (
              <option key={option.seconds} value={option.seconds}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Refresh interval"
            value={selectedRefreshMs}
            onChange={(event) => updateParam('refresh', event.target.value)}
            className="min-w-[190px] rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-700 outline-none transition focus:border-blue-500"
          >
            {REFRESH_INTERVAL_OPTIONS.map((option) => (
              <option key={option.ms} value={option.ms}>
                Refresh: {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
