import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'standalone',
  serverExternalPackages: ['simple-git', 'npm-check-updates'],
}

export default nextConfig
