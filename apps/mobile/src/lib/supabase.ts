/**
 * Supabase client for the Expo driver app.
 *
 * Uses expo-secure-store as the session storage backend so the JWT is stored
 * in the platform keychain (iOS Keychain / Android Keystore) rather than
 * AsyncStorage (which is unencrypted on disk).
 *
 * Returns null when EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY
 * are not set, or when AUTH_ENABLED=false — callers treat null as "no auth".
 */
import * as SecureStore from 'expo-secure-store';
import { createClient } from '@supabase/supabase-js';
import { AUTH_ENABLED, SUPABASE_ANON_KEY, SUPABASE_URL } from './config';

const SecureStoreAdapter = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

export const supabase =
  AUTH_ENABLED && SUPABASE_URL && SUPABASE_ANON_KEY
    ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          storage: SecureStoreAdapter,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        },
      })
    : null;
