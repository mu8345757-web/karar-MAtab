import React, { useState } from 'react';
import {
  CheckCircle2,
  History,
  Moon,
  Save,
  Settings,
  Sun,
} from 'lucide-react';
import {
  loadAdminLogs,
  saveAdminSettings,
} from '../services/adminDashboardService';
import type { AdminActivityLog, AdminSettings } from '../types';

interface AdminSettingsPanelProps {
  settings: AdminSettings;
  onSettingsSaved: (next: AdminSettings) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  actorEmail: string;
}

export const AdminSettingsPanel: React.FC<AdminSettingsPanelProps> = ({
  settings,
  onSettingsSaved,
  darkMode,
  onToggleDarkMode,
  actorEmail,
}) => {
  const [draft, setDraft] = useState<AdminSettings>(settings);
  const [logs, setLogs] = useState<AdminActivityLog[]>(() => loadAdminLogs());
  const [logFilter, setLogFilter] = useState('');
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const cardClass = darkMode
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-[#dcece3] text-[#101f16]';
  const mutedText = darkMode ? 'text-slate-400' : 'text-[#526558]';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = await saveAdminSettings(draft, actorEmail);
    onSettingsSaved(next);
    setLogs(loadAdminLogs());
    setSavedMsg('Store settings saved and recorded in audit log.');
    setTimeout(() => setSavedMsg(null), 3000);
  };

  const filteredLogs = logs.filter((l) => {
    const q = logFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      l.summary.toLowerCase().includes(q) ||
      l.action.toLowerCase().includes(q) ||
      l.actorEmail.toLowerCase().includes(q) ||
      l.entityType.toLowerCase().includes(q)
    );
  });

  return (
    <div className="p-5 sm:p-7 flex flex-col gap-6 overflow-y-auto">
      {savedMsg ? (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
          <CheckCircle2 className="w-4 h-4" />
          {savedMsg}
        </div>
      ) : null}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Settings Form */}
        <form onSubmit={handleSave} className={`p-5 rounded-2xl border flex flex-col gap-4 ${cardClass}`}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold flex items-center gap-2">
              <Settings className="w-4 h-4 text-[#054223]" />
              Store &amp; Dashboard Settings
            </h3>
            <button
              type="button"
              onClick={onToggleDarkMode}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold ${
                darkMode
                  ? 'border-slate-700 bg-slate-800 text-amber-300'
                  : 'border-[#cbe5d5] bg-[#f4faf6] text-[#054223]'
              }`}
            >
              {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {darkMode ? 'Light Mode' : 'Dark Mode'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="flex flex-col gap-1">
              <span className={`font-bold ${mutedText}`}>Store Name</span>
              <input
                value={draft.storeName}
                onChange={(e) => setDraft({ ...draft, storeName: e.target.value })}
                className="px-3 py-2 rounded-lg border bg-transparent"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className={`font-bold ${mutedText}`}>Currency</span>
              <input
                value={draft.currency}
                onChange={(e) => setDraft({ ...draft, currency: e.target.value })}
                className="px-3 py-2 rounded-lg border bg-transparent"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className={`font-bold ${mutedText}`}>Contact Email</span>
              <input
                type="email"
                value={draft.contactEmail}
                onChange={(e) => setDraft({ ...draft, contactEmail: e.target.value })}
                className="px-3 py-2 rounded-lg border bg-transparent"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className={`font-bold ${mutedText}`}>Contact Phone</span>
              <input
                value={draft.contactPhone}
                onChange={(e) => setDraft({ ...draft, contactPhone: e.target.value })}
                className="px-3 py-2 rounded-lg border bg-transparent"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className={`font-bold ${mutedText}`}>Default Low-Stock Threshold</span>
              <input
                type="number"
                min={0}
                value={draft.defaultLowStockThreshold}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    defaultLowStockThreshold: Math.max(0, Math.floor(Number(e.target.value || 0))),
                  })
                }
                className="px-3 py-2 rounded-lg border bg-transparent"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className={`font-bold ${mutedText}`}>Default Tax Rate (%)</span>
              <input
                type="number"
                min={0}
                max={100}
                step="0.5"
                value={draft.taxRatePercent}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    taxRatePercent: Math.min(100, Math.max(0, Number(e.target.value || 0))),
                  })
                }
                className="px-3 py-2 rounded-lg border bg-transparent"
              />
            </label>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#054223] hover:bg-[#04321a] text-white text-xs font-bold"
            >
              <Save className="w-3.5 h-3.5" />
              Save Settings
            </button>
          </div>
        </form>

        {/* Audit Log */}
        <div className={`p-5 rounded-2xl border flex flex-col gap-3 ${cardClass}`}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold flex items-center gap-2">
              <History className="w-4 h-4 text-[#054223]" />
              Admin Activity Audit Log
            </h3>
            <input
              type="search"
              placeholder="Filter logs..."
              value={logFilter}
              onChange={(e) => setLogFilter(e.target.value)}
              className={`px-2.5 py-1 rounded-lg border text-xs w-40 ${
                darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-[#cbe5d5]'
              }`}
            />
          </div>

          <div className="max-h-72 overflow-y-auto flex flex-col gap-2">
            {filteredLogs.length === 0 ? (
              <p className={`text-xs py-6 text-center ${mutedText}`}>
                No admin activities recorded yet. Changes to inventory, settings, customers, and exports appear here.
              </p>
            ) : (
              filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className={`p-2.5 rounded-xl border text-xs ${
                    darkMode ? 'bg-slate-800/60 border-slate-700' : 'bg-[#f8fcfa] border-[#e1efe7]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">{log.action}</span>
                    <span className={`text-[10px] ${mutedText}`}>
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="mt-0.5">{log.summary}</div>
                  <div className={`text-[10px] mt-0.5 ${mutedText}`}>
                    Actor: {log.actorEmail} · Entity: {log.entityType}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
