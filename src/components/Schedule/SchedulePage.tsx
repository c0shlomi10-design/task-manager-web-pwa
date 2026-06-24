import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Snackbar,
  Stack,
  Typography,
} from '@mui/material';
import QrCodeScannerRoundedIcon from '@mui/icons-material/QrCodeScannerRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import { useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  verticalListSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { useAuthStore } from '@/store/authStore';
import { useScheduleStore } from '@/store/scheduleStore';
import { useColdStartHint } from '@/hooks/useColdStartHint';
import { AppHeader } from '@/components/Layout/AppHeader';
import { AppNav } from '@/components/Layout/AppNav';
import { ServiceCallCard } from './ServiceCallCard';
import { ServiceCallForm } from './ServiceCallForm';
import { QRScannerDialog, type ParsedServiceCallQR } from './QRScannerDialog';
import { HistorySection } from './HistorySection';
import type {
  ServiceCall,
  ServiceCallCreate,
  ServiceCallUpdate,
  ThemeMode,
} from '@/types';

interface Props {
  themeMode: ThemeMode;
  onToggleTheme: () => void;
}

const compareScheduledTime = (a?: string | null, b?: string | null): number => {
  // Use the start time when "HH:MM-HH:MM" is given. Empty times sort last.
  const ka = (a ?? '').split('-')[0]?.trim() ?? '';
  const kb = (b ?? '').split('-')[0]?.trim() ?? '';
  if (!ka && !kb) return 0;
  if (!ka) return 1;
  if (!kb) return -1;
  return ka.localeCompare(kb);
};

export const SchedulePage = ({ themeMode, onToggleTheme }: Props) => {
  const { user, logout } = useAuthStore();
  const {
    calls,
    loading,
    refreshing,
    error,
    fromCache,
    initFromCache,
    fetch,
    add,
    update,
    markDone,
    markOpen,
    remove,
    reorder,
    clearError,
    reset,
  } = useScheduleStore();

  const [formOpen, setFormOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [editingCall, setEditingCall] = useState<ServiceCall | null>(null);
  const [prefillId, setPrefillId] = useState<number | null>(null);
  const [prefillFromQR, setPrefillFromQR] = useState<ParsedServiceCallQR | null>(null);
  const [snack, setSnack] = useState<string | null>(null);
  const coldHint = useColdStartHint(loading && calls.length === 0, 3000);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  useEffect(() => {
    initFromCache();
    void fetch();
  }, [initFromCache, fetch]);

  useEffect(() => {
    if (fromCache && error) {
      setSnack('מציג גרסה מקומית - אין חיבור');
    }
  }, [fromCache, error]);

  const openCalls = useMemo(() => {
    return calls
      .filter((c) => c.status === 'פתוח')
      .sort((a, b) => {
        const t = compareScheduledTime(a.scheduledTime, b.scheduledTime);
        if (t !== 0) return t;
        return a.order - b.order;
      });
  }, [calls]);

  const doneCalls = useMemo(() => {
    return calls
      .filter((c) => c.status === 'בוצע')
      .sort((a, b) => {
        const ac = a.completedAt ?? '';
        const bc = b.completedAt ?? '';
        return bc.localeCompare(ac);
      });
  }, [calls]);

  const handleStatusChange = async (c: ServiceCall) => {
    try {
      if (c.status === 'בוצע') await markOpen(c.id);
      else await markDone(c.id);
    } catch (err) {
      setSnack(err instanceof Error ? err.message : 'שגיאה');
    }
  };

  const handleDelete = async (c: ServiceCall) => {
    if (!window.confirm(`למחוק את קריאה #${c.serviceCallId}?`)) return;
    try {
      await remove(c.id);
      setSnack('נמחק');
    } catch (err) {
      setSnack(err instanceof Error ? err.message : 'שגיאה במחיקה');
    }
  };

  const handleEdit = (c: ServiceCall) => {
    setEditingCall(c);
    setPrefillId(null);
    setFormOpen(true);
  };

  const handleAdd = () => {
    setEditingCall(null);
    setPrefillId(null);
    setFormOpen(true);
  };

  const handleScanResult = (parsed: ParsedServiceCallQR) => {
    setScannerOpen(false);
    setEditingCall(null);
    setPrefillId(parsed.serviceCallId);
    setPrefillFromQR(parsed);
    setFormOpen(true);
  };

  const handleFormSubmit = async (
    body: ServiceCallCreate | ServiceCallUpdate,
    isEdit: boolean,
  ) => {
    if (isEdit && editingCall) {
      await update(editingCall.id, body as ServiceCallUpdate);
      setSnack('הקריאה עודכנה');
    } else {
      await add(body as ServiceCallCreate);
      setSnack('הקריאה נוספה');
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const ids = openCalls.map((c) => c.id);
    const oldIndex = ids.indexOf(String(active.id));
    const newIndex = ids.indexOf(String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    const next = arrayMove(ids, oldIndex, newIndex);
    try {
      await reorder(next);
    } catch (err) {
      setSnack(err instanceof Error ? err.message : 'שגיאה בעדכון סדר');
    }
  };

  const handleLogout = async () => {
    await logout();
    reset();
  };

  const handleRefresh = () => {
    clearError();
    void fetch({ silent: true });
  };

  const showFullLoading = loading && calls.length === 0;

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppHeader
        user={user}
        mode={themeMode}
        onToggleMode={onToggleTheme}
        onLogout={handleLogout}
        onRefresh={handleRefresh}
        refreshing={refreshing || loading}
      />
      <AppNav />

      <Container maxWidth="md" sx={{ py: 3, px: { xs: 2, sm: 3 } }}>
        <Stack direction="row" spacing={1.25} sx={{ mb: 2.5 }}>
          <Button
            variant="outlined"
            startIcon={<QrCodeScannerRoundedIcon />}
            onClick={() => setScannerOpen(true)}
            sx={{ flexShrink: 0 }}
          >
            סרוק QR
          </Button>
          <Button
            variant="contained"
            startIcon={<AddRoundedIcon />}
            onClick={handleAdd}
            sx={{ flexShrink: 0 }}
          >
            הוסף קריאה
          </Button>
        </Stack>

        {error && !fromCache && (
          <Alert
            severity="error"
            onClose={clearError}
            sx={{ mb: 2 }}
            action={
              <Button color="inherit" size="small" onClick={handleRefresh}>
                נסה שוב
              </Button>
            }
          >
            {error}
          </Alert>
        )}

        {coldHint && (
          <Alert severity="info" sx={{ mb: 2 }}>
            טוען... (השרת מתעורר משינה, עד דקה בפעם הראשונה)
          </Alert>
        )}

        {showFullLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <Typography
              variant="subtitle1"
              sx={{ fontWeight: 700, mb: 1.25 }}
            >
              פתוחות ({openCalls.length})
            </Typography>

            {openCalls.length === 0 ? (
              <Alert severity="info" sx={{ mb: 2 }}>
                אין כרגע קריאות פתוחות. סרוק QR או הוסף קריאה ידנית.
              </Alert>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={openCalls.map((c) => c.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <Stack spacing={1.25}>
                    {openCalls.map((c) => (
                      <ServiceCallCard
                        key={c.id}
                        call={c}
                        sortable
                        onStatusChange={handleStatusChange}
                        onDelete={handleDelete}
                        onEdit={handleEdit}
                      />
                    ))}
                  </Stack>
                </SortableContext>
              </DndContext>
            )}

            <HistorySection
              calls={doneCalls}
              onStatusChange={handleStatusChange}
              onDelete={handleDelete}
              onEdit={handleEdit}
            />
          </>
        )}

        <Box sx={{ height: 96 }} />
      </Container>

      <ServiceCallForm
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingCall(null);
          setPrefillId(null);
          setPrefillFromQR(null);
        }}
        editingCall={editingCall}
        prefillServiceCallId={prefillId}
        prefillCustomer={prefillFromQR?.customer ?? null}
        prefillNotes={
          prefillFromQR?.machine ? `מכשיר: ${prefillFromQR.machine}` : null
        }
        onSubmit={handleFormSubmit}
      />

      <QRScannerDialog
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDecoded={handleScanResult}
      />

      <Snackbar
        open={Boolean(snack)}
        autoHideDuration={3500}
        onClose={() => setSnack(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          severity={fromCache ? 'warning' : 'success'}
          onClose={() => setSnack(null)}
          variant="filled"
          sx={{ borderRadius: 2 }}
        >
          {snack}
        </Alert>
      </Snackbar>
    </Box>
  );
};
