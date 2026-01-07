/**
 * Utility functions for public job sharing
 */

/**
 * Generate a public URL for a job share token
 */
export function getPublicJobUrl(token: string): string {
  const baseUrl = window.location.origin
  return `${baseUrl}/public/project/${token}`
}

/**
 * Hash a password using Web Crypto API
 * Returns a promise that resolves to the hashed password
 */
export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(password)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  const hashHex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('')
  return hashHex
}

/**
 * Validate a password against a hash
 * Returns a promise that resolves to true if password matches
 */
export async function validatePassword(
  password: string,
  hash: string,
): Promise<boolean> {
  const passwordHash = await hashPassword(password)
  return passwordHash === hash
}

/**
 * Generate a unique token for public sharing
 * Uses crypto.randomUUID() for secure random token generation
 */
export function generateShareToken(): string {
  return crypto.randomUUID()
}


