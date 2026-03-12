import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {},
  webpack: (config) => {
    // react-pdf requires canvas on the server side but we only render PDFs
    // in the browser, so we stub it out to avoid build errors.
    config.resolve.alias.canvas = false;
    return config;
  },
};

export default nextConfig;
