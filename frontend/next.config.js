/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The `shared` workspace is shipped as TypeScript source, so Next must
  // transpile it as part of the build.
  transpilePackages: ["shared"],
};

module.exports = nextConfig;
