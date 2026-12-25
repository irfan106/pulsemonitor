const Segmented = ({ label, options, value, onChange }) => (
  <div role="group" aria-label={label} className="flex h-8 rounded-full border border-line-strong p-0.5">
    {options.map((option) => {
      const isActive = option.value === value;
      return (
        <button
          key={option.value}
          type="button"
          aria-pressed={isActive}
          aria-label={option.title}
          title={option.title}
          onClick={() => onChange(option.value)}
          className={`flex items-center gap-1.5 rounded-full px-3 font-medium ${
            isActive ? 'bg-accent-soft text-accent-dark' : 'text-muted hover:text-ink'
          }`}
        >
          {option.label}
        </button>
      );
    })}
  </div>
);

export default Segmented;
