# js-engine-benchmark

Compare Node.js, Bun and Lumen nightly with identical JavaScript programs.
The Rust runner measures 41 language workloads, six application workloads
and the cost of launching a fresh process.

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

Install runs `npm ci --prefix fixtures/vite-react` for the locked React app,
then fetches stable Node and Bun from npm and checks the Lumen nightly
runtime against its GitHub release digest. Binaries stay under .tools.
To use runtimes on PATH, run just the npm command above. Local installs take precedence over PATH.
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
calls (four for the Vite build). Each invocation cycles through four inputs and checks its result.
Reported times include the loop and checks. Async measurements include the
await. Fixtures are initialized outside the timer.

The default seven samples yield a median in microseconds per invocation.
Bounds use the sign test for at least 95% coverage assuming independent
samples. Fewer than six samples omit bounds. A failed check, crash, timeout
or missing timing invalidates the entire runtime result for that case.
Inspect the pass counts before comparing speed.

Speed is the geometric mean of Node median time divided by runtime median
time across workloads passed by every participant. A score of 2× means
twice Node's throughput. Startup measures wall time from spawn through exit
of a script printing a marker and is excluded from that score. Filesystem
caches are not flushed.

The application suite covers CSV export, dependency traversal, image blur,
order aggregation and HTTP log analysis using deterministic synthetic data.
The sixth case, `real-world/vite-react-build`, uses Vite to bundle a client-side
React Hello World app for production. Each call builds from HTML and JSX,
including React and React DOM. It checks that the HTML references the entry
bundle and that the bundle contains the greeting and current build ID.
The timing includes Vite and its native bundler, with output kept in memory.
Dependency installation, loading Vite, disk writes and browser rendering
are excluded. Run `target/release/jsbench run --filter vite-react-build`
to isolate it. A runtime unable to load Vite records a failure. With no
shared passing case, a filtered run writes the report and exits nonzero.

The fundamentals cover
collections, control flow, object access, async functions, JSON and more.

Run `--filter array` to compare the four original array workloads and eight
variants. Each pair computes the same result using different operations.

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
at 1×. Select a workload to compare absolute median timings, including
startup. All runtimes share one scale. Runs are spaced evenly in chronological
order, regardless of elapsed time. Hover, tap or focus the chart and use the
arrow keys to see the UTC timestamp and all runtime values for a run. The
legend shows the latest results even on an older snapshot. Expand
**View values by run** for exact values and links.

Failed or absent measurements leave gaps. Hardware, versions and the set of
passing workloads can change between runs. Check the linked reports before
attributing a change to the runtime.
