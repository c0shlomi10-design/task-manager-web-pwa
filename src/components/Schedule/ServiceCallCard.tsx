import {
  Box,
  Card,
  CardContent,
  IconButton,
  Stack,
  Tooltip,
  Typography,
  Radio,
  alpha,
} from '@mui/material';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DragIndicatorRoundedIcon from '@mui/icons-material/DragIndicatorRounded';
import PhoneRoundedIcon from '@mui/icons-material/PhoneRounded';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import BuildOutlinedIcon from '@mui/icons-material/BuildOutlined';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { CSSProperties } from 'react';
import type { ServiceCall } from '@/types';

interface Props {
  call: ServiceCall;
  sortable?: boolean;
  onStatusChange: (call: ServiceCall) => void;
  onDelete: (call: ServiceCall) => void;
  onEdit: (call: ServiceCall) => void;
}

const OPEN_BG = '#FFEBEE';
const OPEN_BG_DARK = '#1c1420';
const OPEN_BORDER = '#E5564E';
const DONE_BG = '#E8F5E9';
const DONE_BG_DARK = '#111c1a';
const DONE_BORDER = '#4CB38A';

export const ServiceCallCard = ({
  call,
  sortable = false,
  onStatusChange,
  onDelete,
  onEdit,
}: Props) => {
  const done = call.status === 'בוצע';

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: call.id, disabled: !sortable });

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };

  const bg = done ? DONE_BG : OPEN_BG;
  const bgDark = done ? DONE_BG_DARK : OPEN_BG_DARK;
  const border = done ? DONE_BORDER : OPEN_BORDER;

  return (
    <Card
      ref={setNodeRef}
      style={style}
      sx={(theme) => ({
        // RTL: visually leading is right — keep the colored bar there
        borderRight: `4px solid ${border}`,
        backgroundColor: theme.palette.mode === 'dark' ? bgDark : bg,
        transition: 'background-color 0.2s ease',
      })}
    >
      <CardContent
        sx={{
          p: { xs: 1.75, sm: 2.25 },
          '&:last-child': { pb: { xs: 1.75, sm: 2.25 } },
        }}
      >
        <Stack direction="row" spacing={1.25} alignItems="flex-start">
          {/* Status radio (RTL: right side, leading) */}
          <Tooltip title={done ? 'החזר לפתוח' : 'סמן כבוצע'}>
            <Radio
              checked={done}
              onClick={() => onStatusChange(call)}
              sx={{
                p: 0.5,
                color: OPEN_BORDER,
                '&.Mui-checked': { color: DONE_BORDER },
              }}
            />
          </Tooltip>

          {/* Content */}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack
              direction="row"
              spacing={1}
              alignItems="baseline"
              sx={{ flexWrap: 'wrap' }}
            >
              <Typography
                variant="subtitle1"
                sx={{
                  fontWeight: 700,
                  color: done ? 'text.secondary' : 'text.primary',
                  textDecoration: done ? 'line-through' : 'none',
                }}
              >
                #{call.serviceCallId}
              </Typography>
              <Typography
                variant="subtitle1"
                sx={{
                  fontWeight: 600,
                  color: done ? 'text.secondary' : 'text.primary',
                  wordBreak: 'break-word',
                }}
              >
                {call.customer}
              </Typography>
            </Stack>

            <Stack spacing={0.4} sx={{ mt: 0.75 }}>
              {call.address && (
                <Stack direction="row" spacing={0.5} alignItems="center">
                  <LocationOnOutlinedIcon
                    fontSize="small"
                    sx={{ color: 'text.secondary' }}
                  />
                  <Typography variant="body2" color="text.secondary" sx={{ wordBreak: 'break-word' }}>
                    {call.address}
                  </Typography>
                </Stack>
              )}

              {call.phone && (
                <Stack direction="row" spacing={0.5} alignItems="center">
                  <PhoneRoundedIcon
                    fontSize="small"
                    sx={{ color: 'text.secondary' }}
                  />
                  <Typography
                    variant="body2"
                    component="a"
                    href={`tel:${call.phone}`}
                    sx={{
                      color: 'primary.main',
                      textDecoration: 'none',
                      '&:hover': { textDecoration: 'underline' },
                    }}
                  >
                    {call.phone}
                  </Typography>
                </Stack>
              )}

              {call.scheduledTime && (
                <Stack direction="row" spacing={0.5} alignItems="center">
                  <AccessTimeRoundedIcon
                    fontSize="small"
                    sx={{ color: 'text.secondary' }}
                  />
                  <Typography variant="body2" color="text.secondary">
                    {call.scheduledTime}
                  </Typography>
                </Stack>
              )}

              {call.notes && (
                <Stack direction="row" spacing={0.5} alignItems="flex-start">
                  <PrintOutlinedIcon
                    fontSize="small"
                    sx={{ color: 'text.secondary', mt: 0.2 }}
                  />
                  <Typography
                    variant="body2"
                    sx={{
                      color: 'text.secondary',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                    }}
                  >
                    {call.notes}
                  </Typography>
                </Stack>
              )}

              {call.fault && (
                <Stack direction="row" spacing={0.5} alignItems="flex-start">
                  <BuildOutlinedIcon
                    fontSize="small"
                    sx={{ color: 'warning.main', mt: 0.2 }}
                  />
                  <Typography
                    variant="body2"
                    sx={{
                      color: 'text.primary',
                      fontWeight: 500,
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                    }}
                  >
                    {call.fault}
                  </Typography>
                </Stack>
              )}
            </Stack>
          </Box>

          {/* Actions (RTL: left side, trailing) */}
          <Stack direction="row" spacing={0.25} sx={{ flexShrink: 0 }}>
            <Tooltip title="ערוך">
              <IconButton
                size="small"
                onClick={() => onEdit(call)}
                sx={{
                  color: 'text.secondary',
                  '&:hover': { color: 'primary.main' },
                }}
              >
                <EditOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <Tooltip title="מחק">
              <IconButton
                size="small"
                onClick={() => onDelete(call)}
                sx={{
                  color: 'text.secondary',
                  '&:hover': { color: 'error.main' },
                }}
              >
                <DeleteOutlineRoundedIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            {sortable && (
              <Tooltip title="גרור לסידור">
                <IconButton
                  size="small"
                  {...attributes}
                  {...listeners}
                  sx={{
                    color: 'text.secondary',
                    cursor: 'grab',
                    '&:active': { cursor: 'grabbing' },
                    touchAction: 'none',
                    '&:hover': {
                      backgroundColor: (theme) =>
                        alpha(theme.palette.primary.main, 0.08),
                    },
                  }}
                >
                  <DragIndicatorRoundedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
};
