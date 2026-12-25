import { exportAsCsv, exportAsJson } from '../../utils/export';
import Icon from './Icon';

const ExportButtons = ({ getRows, fileName, disabled }) => (
  <div className="flex" role="group" aria-label="Export">
    <button
      type="button"
      className="btn rounded-r-none"
      disabled={disabled}
      onClick={() => exportAsCsv(getRows(), `${fileName}.csv`)}
    >
      <Icon name="download" className="h-3.5 w-3.5" />
      CSV
    </button>
    <button
      type="button"
      className="btn -ml-px rounded-l-none"
      disabled={disabled}
      onClick={() => exportAsJson(getRows(), `${fileName}.json`)}
    >
      JSON
    </button>
  </div>
);

export default ExportButtons;
