# js-engine-benchmark

Compare Node.js, Bun and Lumen nightly with identical JavaScript programs.
The Rust runner measures 33 language workloads, five application workloads
and the cost of launching a fresh process. Eight additional array workloads
have a separate score and mandatory correctness checks.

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

## Array generalization

The default run and `--filter array` include the four original array cases
and eight seeded variants. Only the original cases contribute to the
historical score and dashboard. The Markdown report and the `arrays` field
in run.json show the extra timings, score and pass/fail results separately.

| Family | Two implementations |
| --- | --- |
| Map | Map before filtering, or filter before mapping and reduce from the right |
| Push | Iterate with `for...of` or index explicitly, then drain in reverse order |
| Sort | Numeric subtraction or a three-way comparator, checking the full ordered sequence |
| Typed arrays | Compound updates or explicit stores in a view with a nonzero offset |

Each run draws a fresh 32-bit seed. All runtimes and samples get identical
programs and inputs. The seed selects arithmetic constants, sort direction,
byte dependencies, and four arrays of different lengths. Inputs include
negative integers, fractional values and sparse map inputs. Compare scores
within a run, or replay the recorded seed and checkout revision.

```sh
target/release/jsbench run --filter array --array-seed 310519
target/release/jsbench run --filter generalization
target/release/jsbench run --filter array --canonical-only
```

Node is required as the reference even when excluded from timing. Its
version and executable hash are recorded. Independent algorithms compute
the four answers for each pair outside the timer. The usual harness checks
every timed call. Before timing the variants, the runner also compares
outputs from fresh processes against Node without embedding the reference
answers in the probes. A full array run has 13 checks per runtime.

- Four replay the original functions with new data and extra seeds.
- Eight warm up the variants on a second seed and check a different call order.
- One exercises getters, holes, species, iterator and method replacement,
  comparator side effects and overlapping typed-array views.

A failed check or timed variant withholds that runtime's generalization
score and makes the command exit unsuccessfully after saving results.
The runner also rejects timings from processes that exit before the
warmup and measurement periods could have elapsed, allowing 5 ms for clock
resolution. These checks expose narrow optimizations and incorrect results.
A public harness cannot establish that a hostile executable reports honest times.

### Private review cases

For code the runtime authors have not seen, supply a directory of trusted
local `.js` files with `--array-holdouts /path/to/private-cases`. Each file
defines a synchronous `run(seed)` returning a finite number for seeds 1–4.
It can read `inputs[seed - 1].values` and `inputs[seed - 1].shift`.
The runner warms each case, then checks repeated calls in a different order
against Node. These checks affect eligibility only. Each file is identified
by its SHA-256 in run.json. Keep the files for replay and review errors
before sharing logs. Every selected runtime executes the supplied code.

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
startup. Each chart uses its own vertical scale and UTC timestamps. The
number above each plot is the latest result across the archive, even on an
older snapshot. Expand **View values by run** for exact values and links.

Failed or absent measurements leave gaps. Hardware, versions and the set of
passing workloads can change between runs. Check the linked reports before
attributing a change to the runtime.
