import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_USER_SETTINGS,
  getUserSettings,
  saveUserSettings,
} from '@/services/settingsService';
import { stackEngine } from '@/services/wasm/stackEngine';
import { useAuth } from './AuthContext';
import type { UserSettings } from '@/types/smartwrite';

interface SettingsContextValue {
  settings: UserSettings;
  updateSettings: (partial: Partial<UserSettings>) => Promise<void>;
  resetSettings: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_USER_SETTINGS);

  useEffect(() => {
    const uid = user?.id ?? 'guest';
    getUserSettings(uid).then((loaded) => {
      setSettings(loaded);
      if (stackEngine.isReady()) {
        stackEngine.configure({
          maxCapacity: loaded.stack_max_capacity,
          groupingIntervalMs: loaded.grouping_interval_ms,
        });
      }
    });
  }, [user?.id]);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  const updateSettings = async (partial: Partial<UserSettings>) => {
    const next = { ...settings, ...partial };
    setSettings(next);
    const uid = user?.id ?? 'guest';
    await saveUserSettings(uid, next);
    if (stackEngine.isReady()) {
      await stackEngine.configure({
        maxCapacity: next.stack_max_capacity,
        groupingIntervalMs: next.grouping_interval_ms,
      });
    }
  };

  const resetSettings = async () => {
    await updateSettings(DEFAULT_USER_SETTINGS);
  };

  return (
    <SettingsContext.Provider value={{ settings, updateSettings, resetSettings }}>
      {children}
    </SettingsContext.Provider>
  );
};

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
