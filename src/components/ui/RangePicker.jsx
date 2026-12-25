import { TIME_RANGE_OPTIONS } from '../../constants/timeRanges';
import { useScope } from '../../hooks/useScope';
import Segmented from './Segmented';

const OPTIONS = TIME_RANGE_OPTIONS.map((option) => ({
  value: option.seconds,
  label: option.short,
  title: option.label,
}));

const RangePicker = () => {
  const { rangeSeconds, setParams } = useScope();
  return (
    <Segmented
      label="Time range"
      options={OPTIONS}
      value={rangeSeconds}
      onChange={(seconds) => setParams({ range: seconds, focusTs: null })}
    />
  );
};

export default RangePicker;
