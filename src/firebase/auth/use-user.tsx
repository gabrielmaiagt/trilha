'use client';
import { useFirebase } from '@/firebase/provider';
import type { User } from 'firebase/auth';
import type { IdTokenResult } from 'firebase/auth';

export interface UserHookResult {
  user: User | null;
  isUserLoading: boolean;
  userError: Error | null;
  tokenResult: IdTokenResult | null;
}

/**
 * Hook specifically for accessing the authenticated user's state.
 * This provides the User object, loading status, and any auth errors.
 * @returns {UserHookResult} Object with user, isUserLoading, userError.
 */
export const useUser = (): UserHookResult => {
  const { user, isUserLoading, userError, tokenResult } = useFirebase(); // Leverages the main hook
  return { user, isUserLoading, userError, tokenResult };
};
