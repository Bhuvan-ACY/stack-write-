import React, { useState } from 'react';
import { Save, RotateCcw } from 'lucide-react';
import {
  BrutalBadge,
  BrutalButton,
  BrutalCard,
  BrutalInput,
} from '@/components/ui/BrutalPrimitives';
import { useAuth } from '@/context/AuthContext';
import { useSettings } from '@/context/SettingsContext';
import { useToast } from '@/context/ToastContext';

export const SettingsPage: React.FC = () => {
  const { user, updateDisplayName, isCloudMode } = useAuth();
  const { settings, updateSettings, resetSettings } = useSettings();
  const { pushToast } = useToast();
  const [nameInput, setNameInput] = useState(user?.display_name ?? '');

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateDisplayName(nameInput);
    pushToast({ title: 'Profile Updated', tone: 'success' });
  };

  return (
    <div className="mx-auto max-w-[1000px] px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div>
        <BrutalBadge tone="yellow">Configuration</BrutalBadge>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold uppercase">
          Settings &amp; Preferences
        </h1>
      </div>

      {/* Profile & Account */}
      <BrutalCard className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold uppercase">Profile &amp; Account</h2>
          <BrutalBadge tone={isCloudMode ? 'blue' : 'neutral'}>
            {isCloudMode ? 'Supabase Cloud' : 'Local IndexedDB'}
          </BrutalBadge>
        </div>
        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
          <BrutalInput
            label="Display Name"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
          />
          <BrutalInput label="Email" value={user?.email ?? ''} disabled />
          <BrutalButton type="submit" variant="green">
            <Save className="h-4 w-4" /> Save Profile
          </BrutalButton>
        </form>
      </BrutalCard>

      {/* Appearance & Editor */}
      <BrutalCard className="p-6 space-y-5">
        <h2 className="font-display text-xl font-bold uppercase">Appearance &amp; Editor</h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="font-display text-xs font-bold uppercase tracking-wider">Theme</label>
            <div className="mt-2 flex gap-2">
              {(['light', 'dark'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => void updateSettings({ theme: t })}
                  className={`flex-1 border-3 border-primary-black py-2 font-display text-xs font-bold uppercase ${
                    settings.theme === t ? 'bg-accent-yellow text-primary-black' : 'bg-white text-ink'
                  }`}
                >
                  {t} Mode
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="font-display text-xs font-bold uppercase tracking-wider">
              Editor Width
            </label>
            <div className="mt-2 flex gap-2">
              {(['narrow', 'standard', 'wide'] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => void updateSettings({ editor_width: w })}
                  className={`flex-1 border-3 border-primary-black py-2 font-display text-xs font-bold uppercase ${
                    settings.editor_width === w
                      ? 'bg-accent-yellow text-primary-black'
                      : 'bg-white text-ink'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="font-display text-xs font-bold uppercase tracking-wider">
              Font Family
            </label>
            <select
              value={settings.font_family}
              onChange={(e) =>
                void updateSettings({
                  font_family: e.target.value as typeof settings.font_family,
                })
              }
              className="mt-2 w-full border-3 border-primary-black bg-white p-2.5 font-sans text-sm text-primary-black"
            >
              <option value="Inter">Inter (Bauhaus Body)</option>
              <option value="Space Grotesk">Space Grotesk (Geometric)</option>
              <option value="JetBrains Mono">JetBrains Mono (Code)</option>
              <option value="Georgia">Georgia (Editorial)</option>
            </select>
          </div>

          <div>
            <label className="font-display text-xs font-bold uppercase tracking-wider">
              Font Size ({settings.font_size}px) &amp; Line Spacing ({settings.line_spacing})
            </label>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <input
                type="number"
                min={12}
                max={28}
                value={settings.font_size}
                onChange={(e) => void updateSettings({ font_size: Number(e.target.value) })}
                className="border-3 border-primary-black border-b-4 bg-white p-2 font-mono text-sm text-primary-black"
              />
              <input
                type="number"
                step={0.1}
                min={1.2}
                max={2.4}
                value={settings.line_spacing}
                onChange={(e) => void updateSettings({ line_spacing: Number(e.target.value) })}
                className="border-3 border-primary-black border-b-4 bg-white p-2 font-mono text-sm text-primary-black"
              />
            </div>
          </div>
        </div>
      </BrutalCard>

      {/* C Stack, Autosave & Recovery Preferences */}
      <BrutalCard className="p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold uppercase">
            C Engine, Autosave &amp; Recovery
          </h2>
          <BrutalButton
            size="sm"
            variant="outline"
            onClick={() =>
              void resetSettings().then(() =>
                pushToast({ title: 'Settings Reset to Defaults', tone: 'info' })
              )
            }
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
          </BrutalButton>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <BrutalInput
            label="C Stack Max Capacity (frames)"
            type="number"
            min={16}
            max={4096}
            value={settings.stack_max_capacity}
            onChange={(e) => void updateSettings({ stack_max_capacity: Number(e.target.value) })}
          />
          <BrutalInput
            label="Typing Grouping Interval (ms, 0 = per keystroke)"
            type="number"
            min={0}
            max={3000}
            step={50}
            value={settings.grouping_interval_ms}
            onChange={(e) => void updateSettings({ grouping_interval_ms: Number(e.target.value) })}
          />
          <BrutalInput
            label="Autosave Interval (seconds)"
            type="number"
            min={3}
            max={120}
            value={settings.autosave_interval_sec}
            onChange={(e) => void updateSettings({ autosave_interval_sec: Number(e.target.value) })}
          />
          <BrutalInput
            label="Recovery Snapshot Interval (seconds)"
            type="number"
            min={2}
            max={60}
            value={settings.recovery_interval_sec}
            onChange={(e) => void updateSettings({ recovery_interval_sec: Number(e.target.value) })}
          />
        </div>

        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.show_stack_details}
            onChange={(e) => void updateSettings({ show_stack_details: e.target.checked })}
            className="h-5 w-5 accent-action-blue border-2 border-primary-black"
          />
          <span className="font-display text-xs font-bold uppercase">
            Show Detailed C Operation IDs &amp; Selection Offsets in Stack Visualizer
          </span>
        </label>
      </BrutalCard>

      {/* Keyboard Shortcuts Reference */}
      <BrutalCard className="p-6 space-y-4">
        <h2 className="font-display text-xl font-bold uppercase">Keyboard Shortcuts (WASM Bound)</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 font-mono text-xs">
          {[
            ['Ctrl + Z', 'Undo (C Stack)'],
            ['Ctrl + Y', 'Redo (C Stack)'],
            ['Ctrl + Shift + Z', 'Redo (C Stack)'],
            ['Ctrl + S', 'Save Document'],
            ['Ctrl + B', 'Bold'],
            ['Ctrl + I', 'Italic'],
            ['Ctrl + U', 'Underline'],
          ].map(([key, action]) => (
            <div key={key} className="border-2 border-primary-black bg-surface-low p-2.5">
              <span className="inline-block border border-primary-black bg-accent-yellow px-1.5 py-0.5 font-bold text-primary-black">
                {key}
              </span>
              <p className="mt-1 text-ink-muted">{action}</p>
            </div>
          ))}
        </div>
      </BrutalCard>
    </div>
  );
};
