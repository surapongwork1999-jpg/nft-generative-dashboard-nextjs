import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "silver-useful-rodent-299.mypinata.cloud",
        pathname: "/ipfs/**", // Allow images from Pinata IPFS
      },
      {
        protocol: "https",
        hostname: "gateway.pinata.cloud",
        pathname: "/ipfs/**",
      },
      {
        protocol: "https",
        hostname: "*.mypinata.cloud",
        pathname: "/ipfs/**",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
        pathname: "/**",
      },
    ],
  },
  webpack: (config) => {
    // Add alias for artifacts
    config.resolve.alias['@artifacts'] = path.resolve(__dirname, 'nft-contract/artifacts');

    // Add rule to handle JSON files from the nft-contract/artifacts directory
    config.module.rules.push({
      test: /\.json$/,
      include: path.resolve(__dirname, 'nft-contract/artifacts'),
      type: 'json',
    });

    return config;
  },
};

export default nextConfig;