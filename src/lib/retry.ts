/**
 * Retry utility for handling failed operations with exponential backoff
 */

export interface RetryOptions {
  maxAttempts?: number
  baseDelay?: number
  maxDelay?: number
  backoffFactor?: number
  shouldRetry?: (error: Error, attempt: number) => boolean
}

export class RetryError extends Error {
  constructor(
    message: string,
    public readonly lastError: Error,
    public readonly attempts: number
  ) {
    super(message)
    this.name = 'RetryError'
  }
}

/**
 * Retry an async operation with exponential backoff
 */
export async function retry<T>(
  operation: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxAttempts = 3,
    baseDelay = 1000,
    maxDelay = 10000,
    backoffFactor = 2,
    shouldRetry = (error: Error, attempt: number) => {
      // Default retry logic for common Web3 errors
      const retryableErrors = [
        'network error',
        'timeout',
        'rate limit',
        'too many requests',
        'internal server error',
        'bad gateway',
        'service unavailable',
        'gateway timeout',
        'connection refused',
        'fetch failed'
      ]
      
      const errorMessage = error.message.toLowerCase()
      const isRetryable = retryableErrors.some(msg => errorMessage.includes(msg))
      
      return isRetryable && attempt < maxAttempts
    }
  } = options

  let lastError: Error
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation()
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))
      
      // Don't retry if we've reached max attempts or if error is not retryable
      if (attempt >= maxAttempts || !shouldRetry(lastError, attempt)) {
        break
      }
      
      // Calculate delay with exponential backoff
      const delay = Math.min(
        baseDelay * Math.pow(backoffFactor, attempt - 1),
        maxDelay
      )
      
      console.warn(`Operation failed (attempt ${attempt}/${maxAttempts}), retrying in ${delay}ms:`, lastError.message)
      
      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
  
  throw new RetryError(
    `Operation failed after ${maxAttempts} attempts`,
    lastError!,
    maxAttempts
  )
}

/**
 * Specific retry configuration for balance fetching operations
 */
export const balanceRetryOptions: RetryOptions = {
  maxAttempts: 3,
  baseDelay: 1000,
  maxDelay: 5000,
  backoffFactor: 2,
  shouldRetry: (error: Error, attempt: number) => {
    const errorMessage = error.message.toLowerCase()
    
    // Retry on network/RPC errors but not on contract/validation errors
    const retryableErrors = [
      'network error',
      'fetch failed',
      'timeout',
      'rate limit',
      'too many requests',
      'internal server error',
      'bad gateway',
      'service unavailable',
      'gateway timeout',
      'connection refused',
      'execution reverted', // Sometimes temporary
    ]
    
    // Don't retry on these errors
    const nonRetryableErrors = [
      'invalid address',
      'invalid chain',
      'user rejected',
      'unauthorized',
      'forbidden'
    ]
    
    const isNonRetryable = nonRetryableErrors.some(msg => errorMessage.includes(msg))
    if (isNonRetryable) return false
    
    const isRetryable = retryableErrors.some(msg => errorMessage.includes(msg))
    return isRetryable && attempt < 3
  }
}

/**
 * Specific retry configuration for chain switching operations
 */
export const chainSwitchRetryOptions: RetryOptions = {
  maxAttempts: 2, // Less aggressive for user-initiated actions
  baseDelay: 500,
  maxDelay: 2000,
  backoffFactor: 2,
  shouldRetry: (error: Error, attempt: number) => {
    const errorMessage = error.message.toLowerCase()
    
    // Only retry on network errors, not user rejections
    const retryableErrors = [
      'network error',
      'fetch failed',
      'timeout',
      'internal server error'
    ]
    
    const nonRetryableErrors = [
      'user rejected',
      'user denied',
      'unauthorized',
      'unsupported chain'
    ]
    
    const isNonRetryable = nonRetryableErrors.some(msg => errorMessage.includes(msg))
    if (isNonRetryable) return false
    
    const isRetryable = retryableErrors.some(msg => errorMessage.includes(msg))
    return isRetryable && attempt < 2
  }
}