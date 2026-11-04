import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Independent test preview; never replace a developer's running dev cache.
  distDir: process.env.FORCE_TEST_BUILD_DIR || ".next",
  output: "export",
  trailingSlash: true,
  images: { loader: "custom", loaderFile: "./lib/editorial-image-loader.ts" },
  reactCompiler: true,
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
