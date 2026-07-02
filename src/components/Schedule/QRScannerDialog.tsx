import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import PhotoLibraryRoundedIcon from '@mui/icons-material/PhotoLibraryRounded';
import FlipCameraIosRoundedIcon from '@mui/icons-material/FlipCameraIosRounded';
import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

/**
 * Parsed payload of a service-call QR.
 *
 * SmartPrint QRs use a simple key-value format:
 *   TYPE:ServiceCall;CUST:<url-encoded name>;ID:17870;YEAR:2026;CODE:25091;MACHINE:MX421ade_701793530FMYW
 *
 * Words inside CUST are joined with "_" instead of spaces.
 */
export interface ParsedServiceCallQR {
  serviceCallId: number;
  customer?: string;
  year?: number;
  customerCode?: number;
  machine?: string;
  rawText: string;
}

/**
 * Parses a SmartPrint service-call QR payload.
 * Falls back to extracting any number for legacy/plain QRs.
 */
export function parseServiceCallQR(text: string): ParsedServiceCallQR | null {
  if (!text) return null;

  // Try the structured format first.
  const fields: Record<string, string> = {};
  for (const part of text.split(';')) {
    const colon = part.indexOf(':');
    if (colon === -1) continue;
    const key = part.slice(0, colon).trim().toUpperCase();
    const value = part.slice(colon + 1).trim();
    if (key) fields[key] = value;
  }

  const decodeHebrew = (raw: string | undefined): string | undefined => {
    if (!raw) return undefined;
    try {
      return decodeURIComponent(raw).replace(/_/g, ' ').trim();
    } catch {
      return raw.replace(/_/g, ' ').trim();
    }
  };

  if (fields.ID) {
    const id = Number(fields.ID);
    if (!Number.isNaN(id)) {
      return {
        serviceCallId: id,
        customer: decodeHebrew(fields.CUST),
        year: fields.YEAR ? Number(fields.YEAR) : undefined,
        customerCode: fields.CODE ? Number(fields.CODE) : undefined,
        machine: fields.MACHINE ? fields.MACHINE.replace(/_/g, ' ') : undefined,
        rawText: text,
      };
    }
  }

  // Fallback: any QR that contains a number → treat the first run of digits as the id.
  const m = text.match(/\d+/);
  if (m) {
    const id = Number(m[0]);
    if (!Number.isNaN(id)) {
      return { serviceCallId: id, rawText: text };
    }
  }

  return null;
}

interface Props {
  open: boolean;
  onClose: () => void;
  /** Called with the parsed QR payload. The form is opened pre-filled with these fields. */
  onDecoded: (parsed: ParsedServiceCallQR) => void;
}

const SCANNER_ELEMENT_ID = 'qr-scanner-region';
const FILE_SCANNER_ELEMENT_ID = 'qr-file-scanner-region';

const getCameraScore = (label: string): number => {
  const l = label.toLowerCase();
  let score = 0;

  // Rear/back cameras are preferred
  if (l.includes('back') || l.includes('rear') || l.includes('אחור') || l.includes('אחורית')) {
    score += 10;
  }
  if (l.includes('primary') || l.includes('ראשי') || l.includes('ראשית')) {
    score += 15;
  }
  if (l.includes('camera 0') || l.includes('lens 0') || l.includes('0')) {
    score += 5;
  }

  // Front/selfie cameras are penalized
  if (l.includes('front') || l.includes('selfie') || l.includes('קדמ') || l.includes('קדמית') || l.includes('1')) {
    score -= 20;
  }

  // Secondary lenses (wide, macro, depth, telephoto) are penalized
  if (
    l.includes('wide') || 
    l.includes('ultra') || 
    l.includes('macro') || 
    l.includes('depth') || 
    l.includes('tele') ||
    l.includes('רחב') ||
    l.includes('רחבה') ||
    l.includes('מאקרו')
  ) {
    score -= 15;
  }

  return score;
};

export const QRScannerDialog = ({ open, onClose, onDecoded }: Props) => {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const hasDecodedRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [scanningFile, setScanningFile] = useState(false);

  const [cameras, setCameras] = useState<Array<{ id: string; label: string }>>([]);
  const [activeCameraId, setActiveCameraId] = useState<string | null>(null);

  /**
   * Scan a QR from an uploaded image file. Doesn't need camera permission —
   * works on any device. Uses html5-qrcode's `scanFile` which decodes the
   * first QR found in the image.
   */
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Reset the input so the same file can be picked again after an error.
    if (e.target) e.target.value = '';
    if (!file) return;

    setError(null);
    setScanningFile(true);
    let fileScanner: Html5Qrcode | null = null;
    try {
      // scanFile() needs its own (hidden) Html5Qrcode instance.
      fileScanner = new Html5Qrcode(FILE_SCANNER_ELEMENT_ID, {
        verbose: false,
        experimentalFeatures: { useBarCodeDetectorIfSupported: true },
      });
      const text = await fileScanner.scanFile(file, /* showImage */ false);
      const parsed = parseServiceCallQR(text);
      if (!parsed) {
        setError('לא נמצא מספר קריאה בתמונה');
        return;
      }
      onDecoded(parsed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err ?? '');
      setError(
        msg
          ? `לא הצלחתי לקרוא QR מהתמונה: ${msg}`
          : 'לא הצלחתי לקרוא QR מהתמונה. ודא שהתמונה חדה ושה-QR מלא בה.',
      );
    } finally {
      setScanningFile(false);
      // No need to await; scanFile already finished.
      try {
        fileScanner?.clear();
      } catch {
        /* ignore */
      }
    }
  };

  useEffect(() => {
    if (!open) {
      hasDecodedRef.current = false;
      return;
    }

    let cancelled = false;
    setError(null);
    setStarting(true);

    const start = async () => {
      // Check if secure context or camera APIs are available
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError(
          'גישה למצלמה דורשת חיבור מאובטח (HTTPS) או עבודה מ-localhost. בדפדפנים בנייד, חיבורי HTTP רגילים חוסמים גישה למצלמה.'
        );
        setStarting(false);
        return;
      }

      // If there is an existing scanner running, stop it completely first to release the lock!
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            await scannerRef.current.stop();
          }
          scannerRef.current.clear();
        } catch (e) {
          console.warn('Failed to stop previous scanner instance', e);
        }
        scannerRef.current = null;
      }

      if (cancelled) return;

      // Wait up to 15 attempts (450ms) for the element to mount in the DOM (accounts for Dialog animations/transitions)
      let element = document.getElementById(SCANNER_ELEMENT_ID);
      let attempts = 0;
      while (!element && attempts < 15) {
        await new Promise((resolve) => setTimeout(resolve, 30));
        element = document.getElementById(SCANNER_ELEMENT_ID);
        attempts++;
      }

      if (!element) {
        setError('שגיאה: אלמנט המצלמה לא נמצא בדף.');
        setStarting(false);
        return;
      }

      if (cancelled) return;

      try {
        const scanner = new Html5Qrcode(SCANNER_ELEMENT_ID, {
          verbose: false,
          experimentalFeatures: { useBarCodeDetectorIfSupported: true },
        });
        scannerRef.current = scanner;

        const cameraIdOrFacingMode = activeCameraId || { facingMode: 'environment' };

        // High resolution is critical for dense QRs: the camera defaults to
        // 640x480 otherwise, which doesn't have enough pixels to decode them.
        // videoConstraints replaces cameraIdOrConfig in html5-qrcode, so the
        // selected deviceId must be embedded here to keep camera switching working.
        const videoConstraints: MediaTrackConstraints = {
          ...(activeCameraId
            ? { deviceId: { exact: activeCameraId } }
            : { facingMode: 'environment' }),
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        };

        await scanner.start(
          cameraIdOrFacingMode,
          {
            fps: 10, // 10 fps is optimal for processing dense QR codes on mobile CPUs
            // No qrbox: scan the ENTIRE frame. A qrbox window rejects codes
            // that fall outside it, and with a cropped preview the visible
            // guide didn't match the decoded region anyway.
            videoConstraints,
          },
          (decodedText: string) => {
            if (hasDecodedRef.current) return;
            hasDecodedRef.current = true;

            const parsed = parseServiceCallQR(decodedText);
            if (!parsed) {
              setError('לא נמצא מספר קריאה בקוד שנסרק');
              hasDecodedRef.current = false;
              return;
            }
            // Stop the scanner before invoking the callback to release the camera.
            scanner
              .stop()
              .catch(() => {
                /* already stopped */
              })
              .finally(() => {
                scannerRef.current = null; // Clean up ref so cleanup function doesn't stop it again
                try {
                  scanner.clear();
                } catch {
                  /* ignore */
                }
                onDecoded(parsed);
              });
          },
          () => {
            // Per-frame failures are noisy — ignore.
          }
        );

        if (cancelled) {
          await scanner.stop().catch(() => {});
          return;
        }

        // Query cameras after successful initialization (ensures permission is granted and labels are visible)
        try {
          const devices = await Html5Qrcode.getCameras();
          if (devices && devices.length > 0) {
            setCameras(devices);

            // Find the best primary rear camera
            const sortedDevices = [...devices].sort((a, b) => getCameraScore(b.label) - getCameraScore(a.label));
            const bestCamera = sortedDevices[0];

            if (bestCamera) {
              let runningDeviceId: string | undefined;
              try {
                runningDeviceId = scanner.getRunningTrackSettings()?.deviceId;
              } catch (e) {
                console.warn('Failed to get running track settings', e);
              }

              // Only update state (and trigger restart) if the running camera is not already the best one
              if (activeCameraId !== bestCamera.id) {
                if (runningDeviceId && runningDeviceId === bestCamera.id) {
                  // Silently align activeCameraId state without restarting
                  setActiveCameraId(runningDeviceId);
                } else {
                  // Re-start with the best camera
                  setActiveCameraId(bestCamera.id);
                }
              }
            }
          }
        } catch (err) {
          console.warn('Failed to query camera devices after startup', err);
        }
      } catch (err) {
        scannerRef.current = null;
        let msg = 'לא ניתן לפתוח מצלמה';
        if (err instanceof Error) {
          if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
            msg = 'גישה למצלמה נדחתה. יש לאשר הרשאת מצלמה בהגדרות הדפדפן עבור אתר זה.';
          } else {
            msg = `לא ניתן לפתוח מצלמה: ${err.message}`;
          }
        } else if (typeof err === 'string') {
          msg = `לא ניתן לפתוח מצלמה: ${err}`;
        }
        setError(msg);
      } finally {
        setStarting(false);
      }
    };

    void start();

    return () => {
      cancelled = true;
      const scanner = scannerRef.current;
      if (scanner) {
        scanner
          .stop()
          .catch(() => {
            /* ignore */
          })
          .finally(() => {
            try {
              scanner.clear();
            } catch {
              /* ignore */
            }
            scannerRef.current = null;
          });
      }
    };
  }, [open, onDecoded, activeCameraId]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      slotProps={{ paper: { sx: { m: { xs: 1, sm: 4 } } } }}
    >
      <DialogTitle sx={{ pb: 1.5 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            סרוק קוד QR
          </Typography>
          <Stack direction="row" spacing={1} alignItems="center">
            {cameras.length > 1 && (
              <IconButton
                onClick={() => {
                  const currentIndex = cameras.findIndex((c) => c.id === activeCameraId);
                  const nextIndex = (currentIndex + 1) % cameras.length;
                  setActiveCameraId(cameras[nextIndex].id);
                }}
                title="החלף מצלמה"
                color="primary"
                size="small"
              >
                <FlipCameraIosRoundedIcon />
              </IconButton>
            )}
            <IconButton onClick={onClose} size="small" edge="end">
              <CloseRoundedIcon />
            </IconButton>
          </Stack>
        </Stack>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={1.5}>
          <Typography variant="body2" color="text.secondary">
            הצמד את מצלמת הטלפון לקוד ה-QR של הקריאה. הסריקה תתבצע אוטומטית.
          </Typography>

          <Box
            id={SCANNER_ELEMENT_ID}
            sx={{
              width: '100%',
              borderRadius: 2,
              overflow: 'hidden',
              backgroundColor: '#000',
              // Show the FULL camera frame (contain, not cover-crop): what the
              // user sees is exactly what gets scanned. The previous square
              // cover-crop hid parts of the frame that were still being
              // decoded, making the guide box misleading.
              '& video': {
                width: '100% !important',
                maxHeight: '55vh',
                objectFit: 'contain !important',
              },
            }}
          />

          {starting && (
            <Alert severity="info">פותח מצלמה...</Alert>
          )}

          {/* Fallback: upload a photo of the QR (no camera permission needed) */}
          <Divider sx={{ my: 0.5 }}>
            <Typography variant="caption" color="text.secondary">
              או
            </Typography>
          </Divider>

          <Button
            variant="outlined"
            startIcon={<PhotoLibraryRoundedIcon />}
            onClick={() => fileInputRef.current?.click()}
            disabled={scanningFile}
            fullWidth
          >
            {scanningFile ? 'סורק תמונה...' : 'העלה תמונה של QR'}
          </Button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />

          {/* Hidden region used by html5-qrcode for file-based scans */}
          <Box id={FILE_SCANNER_ELEMENT_ID} sx={{ display: 'none' }} />

          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} color="inherit">
          סגור
        </Button>
      </DialogActions>
    </Dialog>
  );
};
