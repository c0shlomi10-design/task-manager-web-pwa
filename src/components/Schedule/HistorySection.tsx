import {
  Box,
  Collapse,
  IconButton,
  Stack,
  Typography,
  Divider,
} from '@mui/material';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import { useState } from 'react';
import { ServiceCallCard } from './ServiceCallCard';
import type { ServiceCall } from '@/types';

interface Props {
  calls: ServiceCall[];
  onStatusChange: (c: ServiceCall) => void;
  onDelete: (c: ServiceCall) => void;
  onEdit: (c: ServiceCall) => void;
  defaultExpanded?: boolean;
}

export const HistorySection = ({
  calls,
  onStatusChange,
  onDelete,
  onEdit,
  defaultExpanded = true,
}: Props) => {
  const [expanded, setExpanded] = useState(defaultExpanded);

  if (calls.length === 0) return null;

  return (
    <Box sx={{ mt: 3 }}>
      <Divider sx={{ mb: 1.5 }} />
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        onClick={() => setExpanded((v) => !v)}
        sx={{ cursor: 'pointer', userSelect: 'none', mb: 1 }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
          הושלמו היום ({calls.length})
        </Typography>
        <IconButton size="small">
          <ExpandMoreRoundedIcon
            sx={{
              transition: 'transform 0.2s',
              transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
            }}
          />
        </IconButton>
      </Stack>

      <Collapse in={expanded}>
        <Stack spacing={1.25}>
          {calls.map((c) => (
            <ServiceCallCard
              key={c.id}
              call={c}
              sortable={false}
              onStatusChange={onStatusChange}
              onDelete={onDelete}
              onEdit={onEdit}
            />
          ))}
        </Stack>
      </Collapse>
    </Box>
  );
};
