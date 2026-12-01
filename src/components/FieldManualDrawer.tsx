import React, { useState } from 'react';
import { FIELD_MANUAL_SECTIONS } from '../content/fieldManual';
import type { ShiftDefinition } from '../engine/types';

interface FieldManualDrawerProps {
  open: boolean;
  shift: ShiftDefinition;
  onClose: () => void;
}

export const FieldManualDrawer: React.FC<FieldManualDrawerProps> = ({
  open,
  shift,
  onClose,
}) => {
  const [tab, setTab] = useState<'memo' | 'manual'>('memo');

  if (!open) return null;

  return (
    <div className="manual-backdrop" onClick={onClose}>
      <div
        className="manual-binder"
        role="dialog"
        aria-label="09号监听哨值班档案与操作规程"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="binder-header">
          <div>
            <div className="binder-stamp">TOP SECRET · 内部值班档 · STATION 09</div>
            <h2>{shift.code} · {shift.title}</h2>
          </div>
          <button type="button" className="binder-close" onClick={onClose}>
            合上档案 ✕
          </button>
        </div>

        <div className="binder-tabs">
          <button
            type="button"
            className={`binder-tab ${tab === 'memo' ? 'active' : ''}`}
            onClick={() => setTab('memo')}
          >
            本班交接便笺
          </button>
          <button
            type="button"
            className={`binder-tab ${tab === 'manual' ? 'active' : ''}`}
            onClick={() => setTab('manual')}
          >
            K-09 操作规程（四法则）
          </button>
        </div>

        <div className="binder-page">
          {tab === 'memo' ? (
            <div className="memo-sheet">
              <h3>{shift.briefingMemoTitle}</h3>
              {shift.briefingMemoBody.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
              <div className="memo-scribble-box">
                <div className="scribble-title">铅笔速记线索（桌面便条）</div>
                <ul>
                  {shift.memoNotes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="manual-sections">
              {FIELD_MANUAL_SECTIONS.map((sec) => (
                <article key={sec.id} className="manual-sec">
                  <div className="manual-sec-code">{sec.code}</div>
                  <h4>{sec.title}</h4>
                  {sec.body.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                  {sec.redMarginNote && (
                    <div className="red-margin-note">{sec.redMarginNote}</div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
