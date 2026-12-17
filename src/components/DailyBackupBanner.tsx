import React from 'react';
import { Download, FileSpreadsheet, ShieldAlert, X } from 'lucide-react';
import { Language } from '../types';

interface DailyBackupBannerProps {
  lang: Language;
  onExportCsv: () => void;
  onExportJson: () => void;
  onDismiss: () => void;
}

export const DailyBackupBanner: React.FC<DailyBackupBannerProps> = ({
  lang,
  onExportCsv,
  onExportJson,
  onDismiss,
}) => {
  const isHi = lang === 'hi';

  return (
    <div
      role="status"
      data-testid="daily-backup-banner"
      className="no-print mb-2 px-3 py-2 rounded-2xl glass-panel specular-card border border-amber-500/35 bg-amber-950/25 flex flex-wrap items-center justify-between gap-2 text-xs animate-card-enter"
    >
      <div className="flex items-center gap-2 min-w-0">
        <ShieldAlert width={16} height={16} className="w-4 h-4 text-amber-400 flex-shrink-0" />
        <span className="text-[11px] font-medium text-amber-200 leading-snug">
          {isHi
            ? 'बैकअप शेष है — आज का CSV/JSON सेव करें'
            : "Backup pending — save today's CSV/JSON"}
        </span>
      </div>

      <div className="flex items-center gap-1.5 ml-auto">
        <button
          type="button"
          onClick={onExportCsv}
          className="h-7 px-2.5 rounded-full bg-zinc-900/90 hover:bg-zinc-800 border border-amber-500/40 text-amber-200 font-bold text-[10px] flex items-center gap-1 transition active:scale-95"
        >
          <FileSpreadsheet width={16} height={16} className="w-3.5 h-3.5" />
          <span>{isHi ? 'CSV एक्सपोर्ट' : 'Export CSV'}</span>
        </button>

        <button
          type="button"
          onClick={onExportJson}
          className="h-7 px-2.5 rounded-full bg-amber-600 hover:bg-amber-500 border border-amber-400/40 text-white font-bold text-[10px] flex items-center gap-1 transition active:scale-95"
        >
          <Download width={16} height={16} className="w-3.5 h-3.5" />
          <span>{isHi ? 'JSON बैकअप' : 'Backup JSON'}</span>
        </button>

        <button
          type="button"
          onClick={onDismiss}
          aria-label={isHi ? 'बैकअप रिमाइंडर बंद करें' : 'Dismiss backup reminder'}
          className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
        >
          <X width={16} height={16} className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
