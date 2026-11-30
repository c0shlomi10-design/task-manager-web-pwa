import {
  Box,
  Card,
  CardContent,
  Chip,
  IconButton,
  Stack,
  Tooltip,
  Typography,
  alpha,
} from '@mui/material';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import StarOutlineRoundedIcon from '@mui/icons-material/StarOutlineRounded';
import UndoRoundedIcon from '@mui/icons-material/UndoRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import NotificationsActiveOutlinedIcon from '@mui/icons-material/NotificationsActiveOutlined';
import { URGENCY } from '@/theme';
import { URGENCY_LABELS_HE } from '@/constants/urgency';
import { getLocalDateString, splitDescriptionAndMeta } from '@/utils/taskMeta';
import type { Task } from '@/types';


interface Props {
  task: Task;
  isSubtask?: boolean;
  onToggleDone: (task: Task) => void;
  onToggleToday: (task: Task) => void;
  onDelete: (task: Task) => void;
  onEdit: (task: Task) => void;
}

export const TaskCard = ({
  task,
  isSubtask,
  onToggleDone,
  onToggleToday,
  onDelete,
  onEdit,
}: Props) => {
  const color = URGENCY[task.urgency];
  const done = task.status === 'done';
  const { description: cleanDescription, meta } = splitDescriptionAndMeta(task.description);

  return (
    <Card
      sx={{
        // RTL: the "leading" border is on the right
        borderRight: `3px solid ${color}`,
        ml: isSubtask ? { xs: 3, sm: 4 } : 0,
        opacity: done ? 0.72 : 1,
        transition: 'opacity 0.2s ease',
      }}
    >
      <CardContent sx={{ p: { xs: 1.75, sm: 2.25 }, '&:last-child': { pb: { xs: 1.75, sm: 2.25 } } }}>
        <Stack direction="row" spacing={1.5} alignItems="flex-start">
          {/* Done toggle */}
          <Tooltip title={done ? 'החזר לפעיל' : 'סמן כבוצע'}>
            <IconButton
              onClick={() => onToggleDone(task)}
              size="small"
              sx={{
                mt: 0.25,
                width: 30,
                height: 30,
                border: `2px solid ${done ? color : alpha(color, 0.35)}`,
                backgroundColor: done ? color : 'transparent',
                color: done ? '#fff' : color,
                '&:hover': {
                  backgroundColor: done ? color : alpha(color, 0.12),
                },
                flexShrink: 0,
              }}
            >
              {done ? (
                <CheckRoundedIcon sx={{ fontSize: 18 }} />
              ) : (
                <Box sx={{ width: 14, height: 14 }} />
              )}
            </IconButton>
          </Tooltip>

          {/* Content */}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              variant="subtitle1"
              sx={{
                fontWeight: 600,
                textDecoration: done ? 'line-through' : 'none',
                color: done ? 'text.secondary' : 'text.primary',
                wordBreak: 'break-word',
                lineHeight: 1.35,
              }}
            >
              {task.title}
            </Typography>

            {cleanDescription && (
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{
                  mt: 0.5,
                  wordBreak: 'break-word',
                  whiteSpace: 'pre-wrap',
                }}
              >
                {cleanDescription}
              </Typography>
            )}

            <Stack
              direction="row"
              spacing={0.75}
              sx={{ mt: 1.25, flexWrap: 'wrap', gap: 0.75 }}
            >
              <Chip
                label={URGENCY_LABELS_HE[task.urgency]}
                size="small"
                sx={{
                  backgroundColor: alpha(color, 0.15),
                  color,
                  fontWeight: 600,
                  height: 24,
                }}
              />
              {task.project && (
                <Chip
                  label={task.project}
                  size="small"
                  variant="outlined"
                  sx={{ height: 24 }}
                />
              )}
              {task.isToday && (
                <Chip
                  icon={<StarRoundedIcon sx={{ fontSize: 14 }} />}
                  label="להיום"
                  size="small"
                  sx={{
                    backgroundColor: alpha('#F2B13D', 0.18),
                    color: '#F2B13D',
                    fontWeight: 600,
                    height: 24,
                    '& .MuiChip-icon': { color: '#F2B13D', mr: 0.3, ml: 0 },
                  }}
                />
              )}
              {task.reminder?.enabled && task.reminder.time && (() => {
                let label = task.reminder.time;
                let tooltip = '';

                if (meta?.date) {
                  const parts = meta.date.split('-');
                  const formattedDate = parts.length === 3 ? `${parts[2]}.${parts[1]}.${parts[0]}` : meta.date;
                  const isDateToday = meta.date === getLocalDateString();
                  label = isDateToday
                    ? `היום ב-${task.reminder.time}`
                    : `${formattedDate} ב-${task.reminder.time}`;
                  tooltip = isDateToday
                    ? `התראה היום (${formattedDate}) בשעה ${task.reminder.time}`
                    : `התראה בתאריך ${formattedDate} בשעה ${task.reminder.time}`;
                } else if (meta?.daysOfWeek && meta.daysOfWeek.length > 0) {
                  const dayNames = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
                  const selectedDays = meta.daysOfWeek.map((d) => dayNames[d]).join(', ');
                  label = `ב-${task.reminder.time} (ימי ${selectedDays})`;
                  tooltip = `התראה בימי: ${selectedDays} בשעה ${task.reminder.time}`;
                } else {
                  label = task.reminder.time;
                  tooltip = task.reminder.repeatDaily
                    ? `התראה ב-${task.reminder.time} · חוזר כל יום`
                    : `התראה ב-${task.reminder.time}`;
                }

                return (
                  <Tooltip title={tooltip}>
                    <Chip
                      icon={
                        <NotificationsActiveOutlinedIcon
                          sx={{ fontSize: 14 }}
                        />
                      }
                      label={label}
                      size="small"
                      sx={{
                        backgroundColor: alpha('#00E0FF', 0.16),
                        color: '#80EFFF',
                        fontWeight: 600,
                        height: 24,
                        '& .MuiChip-icon': { color: '#00E0FF', mr: 0.3, ml: 0 },
                      }}
                    />
                  </Tooltip>
                );
              })()}
            </Stack>
          </Box>

          {/* Actions */}
          <Stack direction="row" spacing={0.25} sx={{ flexShrink: 0 }}>
            <Tooltip title={task.isToday ? 'הסר מהיום' : 'סמן להיום'}>
              <IconButton
                size="small"
                onClick={() => onToggleToday(task)}
                sx={{ color: task.isToday ? '#F2B13D' : 'text.secondary' }}
              >
                {task.isToday ? (
                  <StarRoundedIcon fontSize="small" />
                ) : (
                  <StarOutlineRoundedIcon fontSize="small" />
                )}
              </IconButton>
            </Tooltip>

            {done && (
              <Tooltip title="החזר לפעיל">
                <IconButton
                  size="small"
                  onClick={() => onToggleDone(task)}
                  sx={{ color: 'text.secondary' }}
                >
                  <UndoRoundedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}

            <Tooltip title="ערוך">
              <IconButton
                size="small"
                onClick={() => onEdit(task)}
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
                onClick={() => onDelete(task)}
                sx={{
                  color: 'text.secondary',
                  '&:hover': { color: 'error.main' },
                }}
              >
                <DeleteOutlineRoundedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
};
