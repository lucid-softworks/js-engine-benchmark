# js-engine-benchmark

Compare Node.js, Bun and Lumen nightly with identical JavaScript programs.
The Rust runner measures 104 cases covering 71 language workloads, 24 application
workloads, eight runtime workloads and process startup.

[Dashboard](https://lucid-softworks.github.io/js-engine-benchmark/) ·
[Latest report](https://github.com/lucid-softworks/js-engine-benchmark/releases/latest) ·
[History and raw samples](https://github.com/lucid-softworks/js-engine-benchmark/releases) ·
[Nightly workflow](https://github.com/lucid-softworks/js-engine-benchmark/actions/workflows/nightly.yml)

## Run locally

Use Linux with glibc or macOS on x86-64 or arm64. From the checkout root,
use stable Rust, Node with npm, Bash and an authenticated GitHub CLI.
Mise pins the build tools. The measured runtimes are installed separately.

```sh
cargo build --release --locked
target/release/jsbench install
target/release/jsbench run
```

Install runs `npm ci --prefix fixtures/vite-react` and
`npm ci --prefix fixtures/apps --ignore-scripts` for the locked fixtures,
then fetches stable Node and Bun from npm and checks the Lumen nightly
runtime against its GitHub release digest. Binaries stay under .tools.
To use runtimes on PATH, run just the npm commands above. Local installs take precedence over PATH.
Use Lumen's runtime CLI, which provides performance.now().

```sh
target/release/jsbench run --engines node,bun --filter json --samples 11
target/release/jsbench run --engine lumen=/path/to/lumen-cli --out results/local
target/release/jsbench report results/local/run.json
```

The default output is results/README.md and results/run.json. Use a different
output directory to keep a previous run. The JSON includes individual
process measurements, runtime versions, executable SHA-256 hashes, checkout
revision, timestamp, platform, Linux CPU model and failure details.

## Reading the results

Each round runs the selected runtimes sequentially in shuffled order. Each
sample gets a fresh process with a 15 second deadline. The JavaScript harness
warms up for at least 100 ms and measures at least 200 ms in groups of 64
calls (four for heavier workloads). Each invocation cycles through four inputs and checks its result.
Reported times include the loop and checks. Async measurements include the
await. Fixtures are initialized outside the timer.

The default seven samples yield a median in microseconds per invocation.
Bounds use the sign test for at least 95% coverage assuming independent
samples. Fewer than six samples omit bounds. A failed check, crash, timeout
or missing timing invalidates the entire runtime result for that case.
Inspect the pass counts before comparing speed. Expand a failed cell on the
dashboard to see its error.

Speed compares each Node median with the corresponding runtime median.
We take the geometric mean of those ratios within each category, then the
geometric mean of the category scores. Only workloads passed by every
participant qualify. Categories with no shared results are omitted.
A score of 2× means twice Node's throughput. Startup measures wall time from spawn through exit
of a script printing a marker and is excluded from that score. Filesystem
caches are not flushed.

Five application cases cover CSV export, dependency traversal, image blur,
order aggregation and HTTP log analysis using deterministic synthetic data.
Another case, `real-world/vite-react-build`, uses Vite to bundle a client-side
React Hello World app for production. Each call builds from HTML and JSX,
including React and React DOM. It checks that the HTML references the entry
bundle and that the bundle contains the greeting and current build ID.
The timing includes Vite and its native bundler, with output kept in memory.
Dependency installation, loading Vite, disk writes and browser rendering
are excluded. Run `target/release/jsbench run --filter vite-react-build`
to isolate it. A runtime unable to load Vite records a failure. With no
shared passing case, a filtered run writes the report and exits nonzero.

### Coverage

- **Fundamentals** include property shapes, dynamic keys, enumeration,
  allocation pressure, calls, exceptions, promise chains and fan-out,
  sparse and mixed arrays, mutation, searches, string keys, regex captures,
  Unicode, arithmetic, coercion, accessors, iterators, proxies, weak
  collections, DataView, dates, symbols and private fields. The two
  `deopt-` workloads change shapes or types after 2,000 iterations.
  These exercise transitions without assuming an engine optimizes the loop.
- **Real world** adds React server rendering, Zod validation, TypeScript
  transpilation, Prettier, Markdown, JSON API processing, Babel, Terser,
  ESLint, GraphQL, HTML parsing, Handlebars, Lodash, date-fns, Fuse.js,
  pako, Immer and syntax highlighting. Shared library fixtures live in
  [fixtures/apps](fixtures/apps). Validate checksums when upgrading packages.
- **Runtime** covers SQLite in memory, HTTP and WebSocket loopback, directory
  traversal, stream backpressure, SHA-256 and Ed25519, worker message
  cloning and ESM imports. Each HTTP call starts a server on an ephemeral
  loopback port and fetches 16 responses concurrently. Each ESM call loads
  date-fns in a fresh worker, including worker startup to avoid module cache
  hits. The separate worker case measures startup and structured cloning.
  Missing APIs, crashes, wrong answers and timeouts count against compatibility.

### Diagnostics

The first call uses seed 1 before warmup, after script and fixture loading.
Warm throughput includes validation and batch timing. Each process reports
nearest-rank p95 and p99 of the first 1,024 warm batch averages, or all
batches if fewer. Small batch counts give coarse estimates, and averaging
can hide individual pauses. Raw JSON includes the batch count.
Peak RSS comes from `process.resourceUsage()`. Retained heap is the whole
process's used JS heap after explicit GC, including fixtures. Node runs with
`--expose-gc` except for startup. Memory probes run outside the timer and
unsupported metrics are omitted from comparisons. The dashboard shows
medians across processes. Archived runs without diagnostics still load.

Run `--filter array` to compare array workloads. These pairs compute the
same result using different operations.

- `array-map-chain` and `array-map-reordered` change the order of mapping and filtering.
- `array-push-indexed` and `array-push-iterator` fill a stack by index or iteration.
- `array-sort-numeric` and `array-sort-compare` sort duplicate keys in descending order.
- `typed-arrays-compound` and `typed-arrays-offset` update bytes directly or through a view.

The original `closures` workload measures a local, immutable capture. Run
`--filter closures` to include four other patterns.

- `closures-escaping` retains 64 distinct closures and calls each four times.
- `closures-mutable` shares a changing binding between a writer and a reader.
- `closures-polymorphic` calls four different functions at one call site.
- `closures-dynamic` derives a capture and loop bound from fixture data.

Expected values were generated on Node and are committed for review.
The Rust integration tests check the four new closure workloads
with additional seeds and reversed fixture data outside the timed harness.
These checks are regression signals, not a conformance suite.

## Publishing and development

The workflow runs on pushes to main, nightly at 05:17 UTC and on manual
dispatch. Only main publishes. Each run gets a GitHub Release with run.json
and the Markdown report. These releases are the permanent archive until
deleted. Actions artifacts are temporary copies. Results stay out of Git.

GitHub Pages deploys the latest report and up to 29 previous runs from
the release archive. Each snapshot includes the original downloadable JSON.
The static site makes no API requests. Enable GitHub Actions as the Pages
source in repository settings when deploying a fork.

Build a local dashboard with Node 22 or later. Supply one or more JSON
files, then open public/index.html directly.

```sh
node --test site/build.test.mjs
node site/build.mjs results/run.json
```

Hosted runner hardware can vary. Compare runtimes within the
same run and confirm suspected regressions on a quiet, fixed machine.

See [CONTRIBUTING.md](CONTRIBUTING.md) for adding workloads, integrating
correctness checks into the normal tests, and validating a PR.

Inspired by [ahaoboy/js-engine-benchmark](https://github.com/ahaoboy/js-engine-benchmark).
Released under the MIT license.

### Reading performance trends

Choose **Trends** to compare up to 30 published runs. The overall chart
shows each runtime's speed relative to Node.js for that run. Node.js stays
at 1×. Category charts isolate fundamentals, real-world and runtime cases.
The fixed suite uses the intersection of shared passing workload names
across the entire displayed history. Equal weight per workload retains
the original aggregation method. Compatibility shows pass percentages
including startup. Historical scores are recomputed from raw samples.
See the [scoring example](docs/scoring) for a comparison on identical inputs.
Select a workload to compare absolute median timings, including
startup. All runtimes share one scale. Runs are spaced evenly in chronological
order, regardless of elapsed time. Hover, tap or focus the chart and use the
arrow keys to see the UTC timestamp and all runtime values for a run. The
legend shows the latest results even on an older snapshot. Expand
**View values by run** for exact values and links.

Failed or absent measurements leave gaps. Hardware, versions and the set of
passing workloads can change between runs. Check the linked reports before
attributing a change to the runtime.
