'use client'

import { cn } from '@/lib/utils'
import { Loader2 } from 'lucide-react'

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
  text?: string
  fullScreen?: boolean
}

export function LoadingSpinner({ 
  size = 'md', 
  className, 
  text,
  fullScreen = false 
}: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'h-4 w-4',
    md: 'h-6 w-6',
    lg: 'h-8 w-8'
  }

  const textSizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg'
  }

  const content = (
    <div className={cn(
      "flex items-center justify-center gap-2",
      fullScreen && "min-h-[200px]",
      className
    )}>
      <Loader2 className={cn(
        "animate-spin text-primary",
        sizeClasses[size]
      )} />
      {text && (
        <span className={cn(
          "text-muted-foreground",
          textSizeClasses[size]
        )}>
          {text}
        </span>
      )}
    </div>
  )

  if (fullScreen) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        {content}
      </div>
    )
  }

  return content
}

// Skeleton loading components for better UX
export function BalanceCardSkeleton() {
  return (
    <div className="w-full p-6 border rounded-lg space-y-4 animate-pulse">
      <div className="h-6 bg-muted rounded w-32"></div>
      <div className="space-y-3">
        <div className="h-4 bg-muted rounded w-24"></div>
        <div className="flex justify-between">
          <div className="h-4 bg-muted rounded w-16"></div>
          <div className="h-4 bg-muted rounded w-20"></div>
        </div>
      </div>
      <div className="space-y-3">
        <div className="h-4 bg-muted rounded w-28"></div>
        <div className="space-y-2">
          <div className="flex justify-between">
            <div className="h-4 bg-muted rounded w-12"></div>
            <div className="h-4 bg-muted rounded w-16"></div>
          </div>
          <div className="flex justify-between">
            <div className="h-4 bg-muted rounded w-14"></div>
            <div className="h-4 bg-muted rounded w-18"></div>
          </div>
        </div>
      </div>
      <div className="h-8 bg-muted rounded w-full"></div>
    </div>
  )
}

export function AccountListSkeleton() {
  return (
    <div className="w-full space-y-6">
      <div className="space-y-2">
        <div className="h-7 bg-muted rounded w-48"></div>
        <div className="h-5 bg-muted rounded w-32"></div>
      </div>
      <div className="grid gap-6 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 2 }).map((_, i) => (
          <BalanceCardSkeleton key={i} />
        ))}
      </div>
    </div>
  )
}