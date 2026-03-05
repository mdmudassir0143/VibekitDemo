import type { NextConfig } from 'next'
import { webpackFallback } from '@txnlab/use-wallet'

const nextConfig: NextConfig = {
  reactStrictMode: true,
  webpack: (config) => {
    config.resolve.fallback = {
      ...config.resolve.fallback,
      ...webpackFallback,
    }
    return config
  },
}

export default nextConfig
