/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Allow reading static conversation assets
  webpack: (config) => {
    return config;
  },
};

export default nextConfig;
