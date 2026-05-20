import { Box, Stack, Typography } from '@mui/material';
import InboxRoundedIcon from '@mui/icons-material/InboxRounded';
import TodayRoundedIcon from '@mui/icons-material/TodayRounded';
import PriorityHighRoundedIcon from '@mui/icons-material/PriorityHighRounded';
import DoneAllRoundedIcon from '@mui/icons-material/DoneAllRounded';
import type { FilterType } from '@/types';

const COPY: Record<
  FilterType,
  { icon: React.ReactElement; title: string; subtitle: string }
> = {
  all: {
    icon: <InboxRoundedIcon sx={{ fontSize: 64 }} />,
    title: 'אין משימות עדיין',
    subtitle: 'לחץ על הכפתור הצף בפינה כדי ליצור את המשימה הראשונה',
  },
  today: {
    icon: <TodayRoundedIcon sx={{ fontSize: 64 }} />,
    title: 'אין משימות להיום',
    subtitle: 'ניצול מצוין של היום. סמן משימות כ"להיום" כדי שיופיעו כאן',
  },
  urgent: {
    icon: <PriorityHighRoundedIcon sx={{ fontSize: 64 }} />,
    title: 'אין משימות דחופות',
    subtitle: 'אין כאן שריפות. הכל תחת שליטה',
  },
  done: {
    icon: <DoneAllRoundedIcon sx={{ fontSize: 64 }} />,
    title: 'עדיין לא הושלמו משימות',
    subtitle: 'כל המשימות המסומנות כבוצעו יופיעו כאן',
  },
};

interface Props {
  filter: FilterType;
}

export const EmptyState = ({ filter }: Props) => {
  const copy = COPY[filter];
  return (
    <Box
      sx={{
        textAlign: 'center',
        py: 8,
        px: 3,
        color: 'text.secondary',
      }}
    >
      <Stack spacing={1.5} alignItems="center">
        <Box sx={{ color: 'primary.main', opacity: 0.55 }}>{copy.icon}</Box>
        <Typography variant="h6" sx={{ color: 'text.primary' }}>
          {copy.title}
        </Typography>
        <Typography variant="body2" sx={{ maxWidth: 360 }}>
          {copy.subtitle}
        </Typography>
      </Stack>
    </Box>
  );
};
