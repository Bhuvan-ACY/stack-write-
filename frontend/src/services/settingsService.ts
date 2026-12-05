import { idbGet, idbPut } from './indexedDb';
import { getAuthedSupabase } from './supabase/client';
import type { UserSettings } from '@/types/smartwrite';

export const DEFAULT_USER_SETTINGS: UserSettings = {
  theme: 'light',
  font_family: 'Inter',
  font_size: 16,
  editor_width: 'standard',
  line_spacing: 1.6,
  autosave_interval_sec: 10,
  recovery_interval_sec: 5,
  grouping_interval_ms: 0,
  stack_max_capacity: 512,
  show_stack_details: true,
};

interface StoredSettings {
  id: string;
  settings: UserSettings;
}

export async function getUserSettings(userId: string): Promise<UserSettings> {
  const cloud = await getAuthedSupabase();
  if (cloud && cloud.userId === userId) {
    const { data, error } = await cloud.supabase
      .from('user_settings')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (!error && data) {
      const merged: UserSettings = {
        theme: (data.theme as UserSettings['theme']) ?? DEFAULT_USER_SETTINGS.theme,
        font_family: (data.font_family as UserSettings['font_family']) ?? DEFAULT_USER_SETTINGS.font_family,
        font_size: Number(data.font_size ?? DEFAULT_USER_SETTINGS.font_size),
        editor_width: (data.editor_width as UserSettings['editor_width']) ?? DEFAULT_USER_SETTINGS.editor_width,
        line_spacing: Number(data.line_spacing ?? DEFAULT_USER_SETTINGS.line_spacing),
        autosave_interval_sec: Number(data.autosave_interval_sec ?? DEFAULT_USER_SETTINGS.autosave_interval_sec),
        recovery_interval_sec: Number(data.recovery_interval_sec ?? DEFAULT_USER_SETTINGS.recovery_interval_sec),
        grouping_interval_ms: Number(data.grouping_interval_ms ?? DEFAULT_USER_SETTINGS.grouping_interval_ms),
        stack_max_capacity: Number(data.stack_max_capacity ?? DEFAULT_USER_SETTINGS.stack_max_capacity),
        show_stack_details: Boolean(data.show_stack_details ?? DEFAULT_USER_SETTINGS.show_stack_details),
      };
      await idbPut('settings', { id: userId, settings: merged });
      return merged;
    }
  }

  const stored = await idbGet<StoredSettings>('settings', userId);
  return { ...DEFAULT_USER_SETTINGS, ...(stored?.settings ?? {}) };
}

export async function saveUserSettings(userId: string, settings: UserSettings): Promise<UserSettings> {
  await idbPut('settings', { id: userId, settings });

  const cloud = await getAuthedSupabase();
  if (cloud && cloud.userId === userId) {
    await cloud.supabase.from('user_settings').upsert({
      user_id: userId,
      ...settings,
      updated_at: new Date().toISOString(),
    });
  }

  return settings;
}
