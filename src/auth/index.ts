import { useState } from 'react'

export type AuthProviderName = 'google' | 'facebook' | 'apple'
export type AuthResult = 'not configured'

export interface AuthProvider {
  signInWithProvider(provider: AuthProviderName): Promise<AuthResult>
  signOut(): Promise<void>
}

export const stubAuthProvider: AuthProvider = {
  async signInWithProvider() {
    return 'not configured'
  },
  async signOut() {},
}

export function useAuth(provider: AuthProvider = stubAuthProvider) {
  const [notice, setNotice] = useState('')

  const signInWithProvider = async (providerName: AuthProviderName) => {
    const result = await provider.signInWithProvider(providerName)
    if (result === 'not configured') {
      setNotice('Sign-in is coming soon. You can start a video chat without an account.')
    }
  }

  return {
    notice,
    clearNotice: () => setNotice(''),
    signInWithProvider,
    signOut: () => provider.signOut(),
  }
}
