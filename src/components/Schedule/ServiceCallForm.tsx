import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import { useEffect, useState } from 'react';
import type { ServiceCall, ServiceCallCreate, ServiceCallUpdate } from '@/types';

interface Props {
  open: boolean;
  onClose: () => void;
  // Editing existing call (with id) or creating a new one
  editingCall?: ServiceCall | null;
  // Prefilled values from a QR scan when adding
  prefillServiceCallId?: number | null;
  prefillCustomer?: string | null;
  prefillNotes?: string | null;
  onSubmit: (
    body: ServiceCallCreate | ServiceCallUpdate,
    isEdit: boolean,
  ) => Promise<void>;
}

export const ServiceCallForm = ({
  open,
  onClose,
  editingCall = null,
  prefillServiceCallId = null,
  prefillCustomer = null,
  prefillNotes = null,
  onSubmit,
}: Props) => {
  const isEdit = Boolean(editingCall);

  const [serviceCallId, setServiceCallId] = useState<string>('');
  const [customer, setCustomer] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [scheduledTime, setScheduledTime] = useState('');
  const [notes, setNotes] = useState('');
  const [fault, setFault] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingCall) {
      setServiceCallId(String(editingCall.serviceCallId ?? ''));
      setCustomer(editingCall.customer ?? '');
      setAddress(editingCall.address ?? '');
      setPhone(editingCall.phone ?? '');
      setScheduledTime(editingCall.scheduledTime ?? '');
      setNotes(editingCall.notes ?? '');
      setFault(editingCall.fault ?? '');
    } else {
      setServiceCallId(
        prefillServiceCallId != null ? String(prefillServiceCallId) : '',
      );
      setCustomer(prefillCustomer ?? '');
      setAddress('');
      setPhone('');
      setScheduledTime('');
      setNotes(prefillNotes ?? '');
      setFault('');
    }
    setSubmitting(false);
    setError(null);
  }, [open, editingCall, prefillServiceCallId, prefillCustomer, prefillNotes]);

  const handleSubmit = async () => {
    if (!isEdit) {
      const n = Number(serviceCallId.trim());
      if (!serviceCallId.trim() || Number.isNaN(n) || n < 0) {
        setError('מספר קריאה חייב להיות מספר חוקי');
        return;
      }
    }
    const trimmedCustomer = customer.trim();
    if (!trimmedCustomer) {
      setError('שם לקוח הוא שדה חובה');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      if (isEdit) {
        const body: ServiceCallUpdate = {
          customer: trimmedCustomer,
          address: address.trim(),
          phone: phone.trim(),
          scheduledTime: scheduledTime.trim() || null,
          notes: notes.trim(),
          fault: fault.trim(),
        };
        await onSubmit(body, true);
      } else {
        const body: ServiceCallCreate = {
          serviceCallId: Number(serviceCallId.trim()),
          customer: trimmedCustomer,
          address: address.trim(),
          phone: phone.trim(),
          scheduledTime: scheduledTime.trim() || null,
          notes: notes.trim(),
          fault: fault.trim(),
        };
        await onSubmit(body, false);
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'שגיאה בשמירה');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={submitting ? undefined : onClose}
      fullWidth
      maxWidth="sm"
      slotProps={{ paper: { sx: { m: { xs: 1, sm: 4 } } } }}
    >
      <DialogTitle sx={{ pb: 1.5 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {isEdit ? 'עריכת קריאה' : 'קריאת שירות חדשה'}
          </Typography>
          <IconButton
            onClick={onClose}
            disabled={submitting}
            size="small"
            edge="end"
          >
            <CloseRoundedIcon />
          </IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2.5} sx={{ pt: 1 }}>
          <TextField
            label="מספר קריאה"
            value={serviceCallId}
            onChange={(e) =>
              setServiceCallId(e.target.value.replace(/[^\d]/g, ''))
            }
            disabled={submitting || isEdit}
            required
            inputMode="numeric"
            placeholder="לדוגמה: 17870"
            sx={{ maxWidth: 220 }}
          />

          <TextField
            label="שם לקוח"
            value={customer}
            onChange={(e) => setCustomer(e.target.value)}
            disabled={submitting}
            required
            fullWidth
            placeholder="שם פרטי + שם משפחה"
            autoFocus={isEdit || Boolean(serviceCallId)}
          />

          <TextField
            label="כתובת"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            disabled={submitting}
            fullWidth
            placeholder="רחוב, מספר, עיר"
          />

          <TextField
            label="טלפון"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            disabled={submitting}
            fullWidth
            inputMode="tel"
            placeholder="050-1234567"
          />

          <TextField
            label="שעה משוערת"
            value={scheduledTime}
            onChange={(e) => setScheduledTime(e.target.value)}
            disabled={submitting}
            placeholder="09:00-11:00"
            sx={{ maxWidth: 220 }}
          />

          <TextField
            label="מכשיר"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={submitting}
            fullWidth
            multiline
            minRows={2}
            maxRows={5}
            placeholder="דגם / מספר סידורי"
          />

          <TextField
            label="מהות התקלה"
            value={fault}
            onChange={(e) => setFault(e.target.value)}
            disabled={submitting}
            fullWidth
            multiline
            minRows={2}
            maxRows={5}
            placeholder="תיאור התקלה שדווחה"
          />

          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={submitting} color="inherit">
          ביטול
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={submitting || !customer.trim() || (!isEdit && !serviceCallId.trim())}
        >
          {submitting
            ? isEdit
              ? 'שומר...'
              : 'מוסיף...'
            : isEdit
              ? 'שמור'
              : 'הוסף'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};
