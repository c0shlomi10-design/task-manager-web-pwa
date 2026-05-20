import { Chip, Stack, type ChipProps } from '@mui/material';
import type { FilterType } from '@/types';

interface Item {
  key: FilterType;
  label: string;
  count: number;
}

interface Props {
  current: FilterType;
  onChange: (f: FilterType) => void;
  counts: Record<FilterType, number>;
}

export const FilterChips = ({ current, onChange, counts }: Props) => {
  const items: Item[] = [
    { key: 'all', label: 'הכל', count: counts.all },
    { key: 'today', label: 'להיום', count: counts.today },
    { key: 'urgent', label: 'דחוף', count: counts.urgent },
    { key: 'done', label: 'בוצע', count: counts.done },
  ];

  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{
        overflowX: 'auto',
        pb: 1,
        '&::-webkit-scrollbar': { display: 'none' },
        scrollbarWidth: 'none',
      }}
    >
      {items.map((it) => {
        const selected = current === it.key;
        const props: ChipProps = {
          label: `${it.label} · ${it.count}`,
          onClick: () => onChange(it.key),
          color: selected ? 'primary' : 'default',
          variant: selected ? 'filled' : 'outlined',
          sx: {
            fontWeight: 600,
            fontSize: '0.85rem',
            height: 34,
            flexShrink: 0,
            transition: 'all 0.15s ease',
          },
        };
        return <Chip key={it.key} {...props} />;
      })}
    </Stack>
  );
};
