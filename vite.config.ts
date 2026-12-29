import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// Side-effect type import: vite-react-ssg augments vite's UserConfig with the
// `ssgOptions` key below. Without this, TypeScript rejects it as unknown.
import type {} from "vite-react-ssg";

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],

  build: {
    target: "es2020",
    // Inline anything under 4kb as a data URI — saves round trips on the
    // small SVGs used across the section headings.
    assetsInlineLimit: 4096,
    cssCodeSplit: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        // Only chunk the client build. During the SSR pass Rollup treats
        // react-router-dom as external, and naming an external module in
        // manualChunks is a hard error.
        manualChunks: isSsrBuild
          ? undefined
          : (id) => {
              if (!id.includes("node_modules")) return;
              // three.js is only needed by the home page's scenes, which are
              // imported on demand. Keep React
              // itself OUT of this chunk: if it lands here, every page depends on
              // three.js and the lazy import saves nothing.
              if (/node_modules\/three\//.test(id))
                return "three";
              if (/node_modules\/(react-router|react-router-dom|@remix-run)\//.test(id)) return "router";
              if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return "react";
            },
      },
    },
  },

  ssgOptions: {
    entry: "src/main.tsx",
    // nested => /services/web/ becomes /services/web/index.html, which is what
    // makes the trailing-slash canonical strategy work on a static host.
    dirStyle: "nested",
    // Only pre-render routes we explicitly declare; dynamic params are handled
    // by each route's getStaticPaths.
    includeAllRoutes: false,
    /**
     * The "*" catch-all is a dynamic route, so the default filter drops it and
     * no 404 page gets emitted. Add it explicitly: vercel.json points its 404
     * handler at /404/index.html, which is what makes unknown URLs return a
     * real 404 status instead of the soft 404 the old setup produced.
     */
    includedRoutes: (paths) => [...paths.filter((p) => !p.includes("*")), "/404"],
    script: "defer",
    formatting: "none",
    // Inlines above-the-fold CSS into each page and defers the rest. Directly
    // targets First Contentful Paint / Largest Contentful Paint.
    beastiesOptions: {
      preload: "swap",
      pruneSource: false,
      reduceInlineStyles: false,
      logLevel: "warn",
    },
  },
}));
