# js-engine-benchmark

Compare Node.js, Bun and Lumen nightly with identical JavaScript programs.
The Rust runner measures 21 language workloads, five application workloads
and the cost of launching a fresh process.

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

Install fetches stable Node and Bun from npm and checks the Lumen nightly
runtime against its GitHub release digest. Binaries stay under .tools.
Skip installation to use PATH. Local installs take precedence over PATH.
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
calls. Each invocation cycles through four inputs and checks its result.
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
It does not model an entire production application. The fundamentals cover
collections, control flow, object access, async functions, JSON and more.
Expected values were generated on Node and are committed for review.
These checks are regression signals, not a conformance suite.

## Publishing and development

The nightly workflow runs at 05:17 UTC and can be dispatched manually.
Runs from main publish a GitHub release with the Markdown dashboard and
raw JSON. Hosted runner hardware can vary. Compare runtimes within the
same run and confirm suspected regressions on a quiet, fixed machine.

Add a standalone .js file under benchmarks/fundamentals or benchmarks/real-world.
Define function run(seed) or async function run(seed) and a constant named
expected with four numeric outputs for seeds 1 through 4. Review the values,
then run all engines with --filter and the new filename stem.

```sh
cargo fmt --check
cargo clippy --locked --all-targets -- -D warnings
cargo nextest run --locked --all-features
cargo test --locked
cargo audit
cargo deny check
```

Inspired by [ahaoboy/js-engine-benchmark](https://github.com/ahaoboy/js-engine-benchmark).
Released under the MIT license.
