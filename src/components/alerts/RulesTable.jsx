import { describeCondition } from '../../utils/format';
import Icon from '../ui/Icon';
import SeverityTag from '../ui/SeverityTag';

const RulesTable = ({ rules, onToggle, onEdit, onDelete, onCreate }) => (
  <section aria-labelledby="rules-title" className="border-t border-line px-4 py-5 md:px-6">
    <div className="flex items-center justify-between">
      <h2 id="rules-title" className="text-base font-semibold">
        Rules
      </h2>
      <p className="text-muted">Checked each time the Metrics page refreshes</p>
    </div>
    {rules.length ? (
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[720px] text-left">
          <thead className="text-muted">
            <tr className="border-b border-line-strong">
              <th scope="col" className="w-16 py-2 font-medium">On</th>
              <th scope="col" className="py-2 font-medium">Name</th>
              <th scope="col" className="py-2 font-medium">Condition</th>
              <th scope="col" className="py-2 font-medium">Severity</th>
              <th scope="col" className="py-2 font-medium">Repeats after</th>
              <th scope="col" className="py-2"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {rules.map((rule) => (
              <tr key={rule.id} className="border-b border-line last:border-b-0">
                <td className="py-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.enabled}
                    aria-label={`${rule.name} is on`}
                    onClick={() => onToggle(rule)}
                    className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                      rule.enabled ? 'justify-end bg-accent' : 'justify-start bg-muted/60'
                    }`}
                  >
                    <span className="h-4 w-4 rounded-full bg-white" />
                  </button>
                </td>
                <td className={`py-2 pr-4 font-semibold ${rule.enabled ? '' : 'text-muted'}`}>{rule.name}</td>
                <td className="py-2 pr-4">{describeCondition(rule)}</td>
                <td className="py-2 pr-4"><SeverityTag severity={rule.severity} /></td>
                <td className="py-2 pr-4">{Math.round(rule.cooldownMs / 6000) / 10} min</td>
                <td className="py-2">
                  <div className="flex justify-end">
                    <button type="button" className="icon-btn" aria-label={`Edit ${rule.name}`} onClick={() => onEdit(rule)}>
                      <Icon name="edit" />
                    </button>
                    <button type="button" className="icon-btn" aria-label={`Delete ${rule.name}`} onClick={() => onDelete(rule)}>
                      <Icon name="trash" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : (
      <p className="py-8 text-muted">
        Without rules, no incidents are opened.{' '}
        <button type="button" className="text-link" onClick={onCreate}>
          Create a rule
        </button>
      </p>
    )}
  </section>
);

export default RulesTable;
