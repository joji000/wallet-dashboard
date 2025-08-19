#!/usr/bin/env node

/**
 * Simple bundle analyzer script for the crypto wallet dashboard
 * This script provides basic bundle size analysis without requiring webpack-bundle-analyzer
 */

const fs = require('fs')
const path = require('path')

function getFileSize(filePath) {
  try {
    const stats = fs.statSync(filePath)
    return stats.size
  } catch (error) {
    return 0
  }
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

function analyzeBuildOutput() {
  const buildDir = path.join(process.cwd(), '.next')
  
  if (!fs.existsSync(buildDir)) {
    console.log('❌ Build directory not found. Run "npm run build" first.')
    return
  }

  console.log('📦 Bundle Size Analysis')
  console.log('========================')

  // Analyze static files
  const staticDir = path.join(buildDir, 'static')
  if (fs.existsSync(staticDir)) {
    const chunks = path.join(staticDir, 'chunks')
    if (fs.existsSync(chunks)) {
      const files = fs.readdirSync(chunks)
      let totalSize = 0
      
      console.log('\n📄 JavaScript Chunks:')
      files
        .filter(file => file.endsWith('.js'))
        .sort((a, b) => {
          const sizeA = getFileSize(path.join(chunks, a))
          const sizeB = getFileSize(path.join(chunks, b))
          return sizeB - sizeA
        })
        .forEach(file => {
          const filePath = path.join(chunks, file)
          const size = getFileSize(filePath)
          totalSize += size
          
          let category = '📦'
          if (file.includes('framework')) category = '⚛️ '
          else if (file.includes('main')) category = '🏠'
          else if (file.includes('webpack')) category = '📦'
          else if (file.includes('polyfills')) category = '🔧'
          
          console.log(`  ${category} ${file}: ${formatBytes(size)}`)
        })
      
      console.log(`\n📊 Total JS Size: ${formatBytes(totalSize)}`)
    }

    // Analyze CSS files
    const cssDir = path.join(staticDir, 'css')
    if (fs.existsSync(cssDir)) {
      const cssFiles = fs.readdirSync(cssDir)
      let totalCssSize = 0
      
      if (cssFiles.length > 0) {
        console.log('\n🎨 CSS Files:')
        cssFiles.forEach(file => {
          const filePath = path.join(cssDir, file)
          const size = getFileSize(filePath)
          totalCssSize += size
          console.log(`  🎨 ${file}: ${formatBytes(size)}`)
        })
        console.log(`\n📊 Total CSS Size: ${formatBytes(totalCssSize)}`)
      }
    }
  }

  // Check for build manifest
  const buildManifest = path.join(buildDir, 'build-manifest.json')
  if (fs.existsSync(buildManifest)) {
    try {
      const manifest = JSON.parse(fs.readFileSync(buildManifest, 'utf8'))
      console.log('\n📋 Build Manifest Summary:')
      console.log(`  Pages: ${Object.keys(manifest.pages || {}).length}`)
      console.log(`  Root Main Files: ${(manifest.rootMainFiles || []).length}`)
    } catch (error) {
      console.log('⚠️  Could not parse build manifest')
    }
  }

  // Performance recommendations
  console.log('\n💡 Performance Recommendations:')
  console.log('  • Enable gzip compression on your server')
  console.log('  • Consider code splitting for large components')
  console.log('  • Use dynamic imports for non-critical features')
  console.log('  • Optimize images with Next.js Image component')
  console.log('  • Enable tree shaking by using ES modules')
}

function checkOptimizations() {
  console.log('\n🔍 Optimization Checklist:')
  
  // Check Next.js config
  const nextConfig = path.join(process.cwd(), 'next.config.js')
  if (fs.existsSync(nextConfig)) {
    const config = fs.readFileSync(nextConfig, 'utf8')
    console.log('  ✅ Next.js config found')
    
    if (config.includes('optimizePackageImports')) {
      console.log('  ✅ Package import optimization enabled')
    } else {
      console.log('  ⚠️  Consider enabling optimizePackageImports')
    }
    
    if (config.includes('removeConsole')) {
      console.log('  ✅ Console removal in production enabled')
    } else {
      console.log('  ⚠️  Consider removing console logs in production')
    }
  }

  // Check for performance utilities
  const perfFile = path.join(process.cwd(), 'src/lib/performance.ts')
  if (fs.existsSync(perfFile)) {
    console.log('  ✅ Performance monitoring utilities found')
  }

  const cacheFile = path.join(process.cwd(), 'src/lib/cache.ts')
  if (fs.existsSync(cacheFile)) {
    console.log('  ✅ Caching utilities found')
  }

  const debounceFile = path.join(process.cwd(), 'src/lib/debounce.ts')
  if (fs.existsSync(debounceFile)) {
    console.log('  ✅ Debouncing utilities found')
  }
}

// Run analysis
analyzeBuildOutput()
checkOptimizations()

console.log('\n🚀 Analysis complete!')
console.log('Run "npm run build" to generate fresh build statistics.')