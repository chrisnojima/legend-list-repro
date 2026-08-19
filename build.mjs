import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const here = path.dirname(fileURLToPath(import.meta.url));
const require_ = createRequire(path.join(here, "package.json"));

const args = process.argv.slice(2);
const watch = args.includes("--watch");

// Secondary / experimentation only. By default the bundle uses the @legendapp/list version
// installed from npm by this repo's own package.json (pinned to 3.3.7) — that is the only path
// needed to see the behaviour this repo demonstrates.
//
// --lib=<path> points "@legendapp/list/react" at some other build instead (for example a local
// checkout's dist/react.mjs, or its src/react.ts). Nothing in the README depends on it.
const libArg = args.find((a) => a.startsWith("--lib="));
const libOverride = libArg ? path.resolve(here, libArg.slice("--lib=".length)) : undefined;
const libLabel = libOverride ? `local:${path.relative(here, libOverride)}` : "npm@3.3.7";

const plugins = [
    // esbuild resolves each bare specifier starting from its importer's directory. If a --lib
    // override points outside this repo, that build's own "react" imports would resolve against
    // its directory and could silently bundle a second, incompatible React copy. Anchor every
    // react/react-dom resolution at this repo's node_modules regardless of the importer.
    {
        name: "single-react-copy",
        setup(build) {
            build.onResolve({ filter: /^(react|react-dom)(\/.*)?$/ }, (a) => {
                try {
                    return { path: require_.resolve(a.path) };
                } catch (error) {
                    return { errors: [{ text: String(error) }] };
                }
            });
        },
    },
];

if (libOverride) {
    plugins.unshift({
        name: "legend-list-override",
        setup(build) {
            build.onResolve({ filter: /^@legendapp\/list\/react$/ }, () => ({ path: libOverride }));
        },
    });
}

const options = {
    absWorkingDir: here,
    banner: { js: `/* @legendapp/list scroll repro — lib=${libLabel} */` },
    bundle: true,
    define: {
        __DEV__: "true",
        "process.env.NODE_ENV": '"development"',
        __REPRO_LIB__: JSON.stringify(libLabel),
    },
    entryPoints: [path.join(here, "app.tsx")],
    // iife, not esm: index.html opens over file://, where module scripts are blocked by CORS.
    format: "iife",
    jsx: "automatic",
    logLevel: "info",
    outfile: path.join(here, "bundle.js"),
    plugins,
    sourcemap: true,
    target: ["chrome120"],
};

if (watch) {
    const ctx = await esbuild.context(options);
    await ctx.watch();
    console.log(`watching (lib=${libLabel})`);
} else {
    await esbuild.build(options);
    console.log(`built bundle.js (lib=${libLabel})`);
}
