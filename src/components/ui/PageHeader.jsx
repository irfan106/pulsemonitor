const PageHeader = ({ title, detail, children }) => (
  <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-line px-4 py-3 md:px-6">
    <div className="flex min-w-0 flex-wrap items-baseline gap-x-3">
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      <p className="text-muted">{detail}</p>
    </div>
    <div className="flex flex-wrap items-center gap-2">{children}</div>
  </header>
);

export default PageHeader;
