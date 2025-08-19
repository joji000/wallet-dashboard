/**
 * Performance monitoring utilities for the crypto wallet dashboard
 */
import React from 'react'

interface PerformanceMetrics {
  balanceFetchTime: number
  tokenFetchTime: number
  chainSwitchTime: number
  cacheHitRate: number
  totalApiCalls: number
  cachedApiCalls: number
}

class PerformanceMonitor {
  private metrics: PerformanceMetrics = {
    balanceFetchTime: 0,
    tokenFetchTime: 0,
    chainSwitchTime: 0,
    cacheHitRate: 0,
    totalApiCalls: 0,
    cachedApiCalls: 0,
  }

  private timers = new Map<string, number>()

  // Start timing an operation
  startTimer(operation: string): void {
    this.timers.set(operation, performance.now())
  }

  // End timing and record the duration
  endTimer(operation: keyof PerformanceMetrics): number {
    const startTime = this.timers.get(operation)
    if (!startTime) {
      console.warn(`Timer for ${operation} was not started`)
      return 0
    }

    const duration = performance.now() - startTime
    this.metrics[operation] = duration
    this.timers.delete(operation)
    
    return duration
  }

  // Record API call statistics
  recordApiCall(fromCache: boolean = false): void {
    this.metrics.totalApiCalls++
    if (fromCache) {
      this.metrics.cachedApiCalls++
    }
    
    // Update cache hit rate
    this.metrics.cacheHitRate = (this.metrics.cachedApiCalls / this.metrics.totalApiCalls) * 100
  }

  // Get current metrics
  getMetrics(): PerformanceMetrics {
    return { ...this.metrics }
  }

  // Reset all metrics
  reset(): void {
    this.metrics = {
      balanceFetchTime: 0,
      tokenFetchTime: 0,
      chainSwitchTime: 0,
      cacheHitRate: 0,
      totalApiCalls: 0,
      cachedApiCalls: 0,
    }
    this.timers.clear()
  }

  // Log performance summary
  logSummary(): void {
    if (process.env.NODE_ENV === 'development') {
      console.group('🚀 Performance Metrics')
      console.log(`Balance Fetch Time: ${this.metrics.balanceFetchTime.toFixed(2)}ms`)
      console.log(`Token Fetch Time: ${this.metrics.tokenFetchTime.toFixed(2)}ms`)
      console.log(`Chain Switch Time: ${this.metrics.chainSwitchTime.toFixed(2)}ms`)
      console.log(`Cache Hit Rate: ${this.metrics.cacheHitRate.toFixed(1)}%`)
      console.log(`Total API Calls: ${this.metrics.totalApiCalls}`)
      console.log(`Cached API Calls: ${this.metrics.cachedApiCalls}`)
      console.groupEnd()
    }
  }
}

// Export singleton instance
export const performanceMonitor = new PerformanceMonitor()

// React hook for performance monitoring
export function usePerformanceMonitor() {
  return {
    startTimer: performanceMonitor.startTimer.bind(performanceMonitor),
    endTimer: performanceMonitor.endTimer.bind(performanceMonitor),
    recordApiCall: performanceMonitor.recordApiCall.bind(performanceMonitor),
    getMetrics: performanceMonitor.getMetrics.bind(performanceMonitor),
    logSummary: performanceMonitor.logSummary.bind(performanceMonitor),
  }
}

// Utility to measure component render time
export function measureRender<T extends React.ComponentType<any>>(
  Component: T,
  displayName?: string
): T {
  if (process.env.NODE_ENV === 'production') {
    return Component
  }

  const MeasuredComponent = (props: any) => {
    const renderStart = performance.now()
    
    React.useEffect(() => {
      const renderEnd = performance.now()
      const renderTime = renderEnd - renderStart
      
      if (renderTime > 16) { // Only log if render takes longer than 1 frame (16ms)
        console.log(`🐌 Slow render: ${displayName || Component.name} took ${renderTime.toFixed(2)}ms`)
      }
    })

    return React.createElement(Component, props)
  }

  MeasuredComponent.displayName = `Measured(${displayName || Component.name})`
  return MeasuredComponent as T
}

// Bundle size analyzer (development only)
export function analyzeBundleSize(): void {
  if (process.env.NODE_ENV === 'development' && typeof window !== 'undefined') {
    // Estimate bundle size based on loaded scripts
    const scripts = Array.from(document.querySelectorAll('script[src]'))
    let totalSize = 0

    scripts.forEach(script => {
      const src = script.getAttribute('src')
      if (src && src.includes('/_next/')) {
        // This is a rough estimation - in production you'd use webpack-bundle-analyzer
        fetch(src, { method: 'HEAD' })
          .then(response => {
            const size = parseInt(response.headers.get('content-length') || '0')
            totalSize += size
            console.log(`📦 Script: ${src.split('/').pop()} - ${(size / 1024).toFixed(2)}KB`)
          })
          .catch(() => {
            // Ignore errors for bundle analysis
          })
      }
    })

    setTimeout(() => {
      console.log(`📦 Estimated total bundle size: ${(totalSize / 1024).toFixed(2)}KB`)
    }, 1000)
  }
}