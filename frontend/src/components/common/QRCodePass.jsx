import React from 'react';
import { CheckCircle2, Clock, QrCode, Building2 } from 'lucide-react';

/**
 * Deterministic SVG QR-Matrix Renderer for Hospital Check-In Passes.
 * Generates a crisp scannable-style QR matrix unique to the appointment code.
 */
export const QRCodePass = ({
  code = 'MQ-CHK-A24-0001',
  token = 'A-24',
  hospital = 'City Care Hospital',
  checkInStatus = 'Not Arrived',
  checkedInAt = null,
  onSimulateCheckIn = null,
  compact = false
}) => {
  // Deterministic 11x11 matrix seeded by code string
  const size = 11;
  let hash = 0;
  for (let i = 0; i < code.length; i++) {
    hash = (hash * 31 + code.charCodeAt(i)) >>> 0;
  }

  const cells = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      // Finder patterns in 3 corners (top-left, top-right, bottom-left)
      const inTopLeft = r < 3 && c < 3;
      const inTopRight = r < 3 && c >= size - 3;
      const inBottomLeft = r >= size - 3 && c < 3;

      let filled = false;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const lr = r >= size - 3 ? r - (size - 3) : r;
        const lc = c >= size - 3 ? c - (size - 3) : c;
        filled = lr === 0 || lr === 2 || lc === 0 || lc === 2 || (lr === 1 && lc === 1);
      } else {
        const bit = ((hash >> ((r * size + c) % 24)) ^ (r * 7 + c * 13)) & 1;
        filled = bit === 1;
      }
      if (filled) {
        cells.push({ r, c });
      }
    }
  }

  const isCheckedIn = checkInStatus === 'Checked-In';

  return (
    <div className={`rounded-2xl border p-4 transition-all ${
      isCheckedIn
        ? 'bg-emerald-50/70 border-emerald-200'
        : 'bg-slate-50 border-slate-200'
    }`}>
      <div className="flex items-center gap-4">
        {/* Crisp SVG QR Matrix */}
        <div className="bg-white p-2 rounded-xl border border-slate-200 shadow-sm flex-shrink-0">
          <svg
            width={compact ? 64 : 84}
            height={compact ? 64 : 84}
            viewBox={`0 0 ${size} ${size}`}
            className="block"
            shapeRendering="crispEdges"
          >
            <rect width={size} height={size} fill="#ffffff" />
            {cells.map(({ r, c }) => (
              <rect
                key={`${r}-${c}`}
                x={c}
                y={r}
                width={1}
                height={1}
                fill={isCheckedIn ? '#065f46' : '#0f172a'}
              />
            ))}
          </svg>
        </div>

        {/* QR Pass Details */}
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <QrCode className="w-3 h-3 text-emerald-600" />
              <span>QR Hospital Check-In Pass</span>
            </span>
            {isCheckedIn ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
                <CheckCircle2 className="w-3 h-3" />
                <span>Checked-In {checkedInAt ? `(${checkedInAt})` : ''}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                <Clock className="w-3 h-3" />
                <span>Not Arrived</span>
              </span>
            )}
          </div>

          <p className="font-mono text-xs font-black text-slate-900 tracking-wide truncate">
            {code}
          </p>

          <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
            <Building2 className="w-3 h-3 text-slate-400 flex-shrink-0" />
            <span className="truncate">Scan at {hospital} Reception Desk • Token {token}</span>
          </p>

          {!isCheckedIn && onSimulateCheckIn && (
            <button
              type="button"
              onClick={() => onSimulateCheckIn(code)}
              className="mt-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-emerald-700 text-white text-[11px] font-bold transition-colors inline-flex items-center gap-1.5"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Scan / Self Check-In at Hospital</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
