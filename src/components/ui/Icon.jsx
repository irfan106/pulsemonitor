const PATHS = {
  metrics: 'M2 11h2.5L7 4l3 9 1.8-4H14',
  logs: 'M2.5 4h11M2.5 8h11M2.5 12h7',
  alerts: 'M8 2.5 14 13H2L8 2.5ZM8 6.5v3M8 11.4v.1',
  search: 'M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10ZM10.7 10.7 14 14',
  close: 'm4 4 8 8M12 4l-8 8',
  bookmark: 'M4 2.5h8v11L8 10.7 4 13.5v-11Z',
  link: 'M6.5 9.5 9.5 6.5M7 4.5l1.2-1.2a3 3 0 0 1 4.5 4.4L11.4 9M9 11.5l-1.2 1.2a3 3 0 0 1-4.5-4.4L4.6 7',
  refresh: 'M13 8a5 5 0 1 1-1.5-3.6M13 2v3h-3',
  pause: 'M5.5 3.5v9M10.5 3.5v9',
  play: 'M5 3.5v9L12.5 8 5 3.5Z',
  copy: 'M6 6h7.5v7.5H6V6ZM10 6V2.5H2.5V10H6',
  download: 'M8 2.5v7.5M4.8 7 8 10.2 11.2 7M3 13.5h10',
  expand: 'M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9 7M2.5 13.5 7 9',
  collapse: 'M13 7H9V3M3 9h4v4M9 7l4.5-4.5M7 9l-4.5 4.5',
  edit: 'm3 10.5 7.5-7.5 2.5 2.5L5.5 13H3v-2.5Z',
  trash: 'M3 4.5h10M6.5 4.5v-2h3v2M4.5 4.5l.5 9h6l.5-9',
  down: 'M8 3v9M4.5 8.8 8 12.3l3.5-3.5',
};

const Icon = ({ name, className = 'h-4 w-4' }) => (
  <svg
    viewBox="0 0 16 16"
    className={`shrink-0 ${className}`}
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={PATHS[name]} />
  </svg>
);

export default Icon;
