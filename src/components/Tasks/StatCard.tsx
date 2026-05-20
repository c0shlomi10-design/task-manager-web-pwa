import { Box, Card, Stack, Typography, alpha } from '@mui/material';
import type { ReactElement } from 'react';

interface Props {
  icon: ReactElement;
  value: number | string;
  label: string;
  color: string;
  onClick?: () => void;
  active?: boolean;
}

export const StatCard = ({
  icon,
  value,
  label,
  color,
  onClick,
  active,
}: Props) => (
  <Card
    onClick={onClick}
    sx={{
      flex: 1,
      minWidth: 0,
      p: { xs: 1.5, sm: 2 },
      cursor: onClick ? 'pointer' : 'default',
      borderColor: active ? color : undefined,
      boxShadow: active ? `0 0 0 2px ${alpha(color, 0.3)}` : 'none',
      transition: 'all 0.18s ease',
      '&:hover': onClick
        ? { transform: 'translateY(-2px)', borderColor: color }
        : {},
    }}
  >
    <Stack direction="row" spacing={1.5} alignItems="center">
      <Box
        sx={{
          width: 42,
          height: 42,
          borderRadius: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: alpha(color, 0.12),
          color,
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography
          variant="h5"
          sx={{ fontWeight: 700, lineHeight: 1.1, color }}
        >
          {value}
        </Typography>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{
            display: 'block',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {label}
        </Typography>
      </Box>
    </Stack>
  </Card>
);
