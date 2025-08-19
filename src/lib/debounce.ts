/**
 * Creates a debounced version of a function that delays invoking func until after wait milliseconds
 * have elapsed since the last time the debounced function was invoked.
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number,
  immediate = false
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null
  let result: ReturnType<T>

  return function executedFunction(...args: Parameters<T>) {
    const later = () => {
      timeout = null
      if (!immediate) result = func(...args)
    }

    const callNow = immediate && !timeout

    if (timeout) {
      clearTimeout(timeout)
    }
    
    timeout = setTimeout(later, wait)

    if (callNow) result = func(...args)
  }
}

/**
 * Creates a throttled version of a function that only invokes func at most once per every wait milliseconds.
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let inThrottle: boolean
  let lastFunc: NodeJS.Timeout
  let lastRan: number

  return function executedFunction(...args: Parameters<T>) {
    if (!inThrottle) {
      func(...args)
      lastRan = Date.now()
      inThrottle = true
    } else {
      clearTimeout(lastFunc)
      lastFunc = setTimeout(() => {
        if (Date.now() - lastRan >= wait) {
          func(...args)
          lastRan = Date.now()
        }
      }, Math.max(wait - (Date.now() - lastRan), 0))
    }
  }
}

/**
 * Creates a debounced async function that cancels previous pending calls
 */
export function debounceAsync<T extends (...args: any[]) => Promise<any>>(
  func: T,
  wait: number
): (...args: Parameters<T>) => Promise<ReturnType<T>> {
  let timeout: NodeJS.Timeout | null = null
  let abortController: AbortController | null = null

  return function executedFunction(...args: Parameters<T>): Promise<ReturnType<T>> {
    return new Promise((resolve, reject) => {
      // Cancel previous timeout
      if (timeout) {
        clearTimeout(timeout)
      }

      // Abort previous request if it exists
      if (abortController) {
        abortController.abort()
      }

      // Create new abort controller for this request
      abortController = new AbortController()
      const currentController = abortController

      timeout = setTimeout(async () => {
        try {
          // Check if this request was aborted
          if (currentController.signal.aborted) {
            reject(new Error('Request was cancelled'))
            return
          }

          const result = await func(...args)
          
          // Check again if aborted during execution
          if (currentController.signal.aborted) {
            reject(new Error('Request was cancelled'))
            return
          }

          resolve(result)
        } catch (error) {
          if (!currentController.signal.aborted) {
            reject(error)
          }
        }
      }, wait)
    })
  }
}