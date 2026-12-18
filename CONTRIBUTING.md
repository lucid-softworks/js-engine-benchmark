# Contributing to js-engine-benchmark

Follow [Run locally](README.md#run-locally) to build the runner and install
the runtimes. Run the commands below from the repository root.

## Pull request titles

Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/)
for PR titles, such as `feat(arrays): add sparse array workloads` or
`docs: explain the scoring formula`. Start with `build`, `chore`, `ci`,
`docs`, `feat`, `fix`, `perf`, `refactor`, `revert`, `style`, or `test`.
You can add a scope in parentheses without spaces. For a breaking change,
put `!` immediately before the colon, as in `feat(cli)!: rename --out`.
Follow the colon with one space and a description.

## Add a workload

Decide whether the case needs a timing or a correctness check.

- **Measure performance** by adding a workload to the existing suite. For
  example, to compare two ways of sorting, add a sibling workload and
  run both with the same `--filter`. Cases passed by all engines count toward
  their category’s score. Explain the additional coverage and weighting in the PR.
- **Check correctness** with an integration test when only the inputs or
  expected behavior change. For example, run the same sort on duplicate
  keys and compare the result with an independent calculation.

Keep workload PRs focused on the JavaScript files, tests and documentation.
Avoid per-workload CLI flags, runner branches, fixture generators, runtime
dependencies and separate scores. If a new measurement needs infrastructure,
propose it in a separate PR and explain which workloads can share it and
how it affects comparisons with earlier runs.

### Write the timed case

1. Add one standalone `.js` file directly under `benchmarks/fundamentals/`
   for a language feature or `benchmarks/real-world/` for an application
   workload, or `benchmarks/runtime/` for host APIs. Use a descriptive,
   hyphenated filename. The runner discovers these files automatically.
2. Define `function run(seed)` or `async function run(seed)` and
   `const expected = [...]` in that same file. Supply four numeric results
   in seed order, 1 through 4. Compute the result from the input and review
   the expected values independently. Every invocation must produce the
   same answer for a given seed, including after calls with other seeds.
3. Use the shared fixtures and harness. Keep setup outside `run` unless
   setup is part of the operation being measured. Return a result that
   depends on the work. Leave timing, warmup, output, and result checks to
   the runner. Do not add a second script, a custom timer, or changes to
   the CI command to register a workload.
4. Preserve existing cases when adding complementary coverage. Describe
   the new behavior in the README and update the workload count. Adding
   cases changes the weighting within a category.

See [closures-dynamic.js](benchmarks/fundamentals/closures-dynamic.js)
for a complete example.

## Keep correctness checks in the normal tests

The shared harness checks every timed invocation against `expected`.
For additional coverage, such as a different input order, extra seeds,
or an independent calculation, add a Rust `#[test]` to
[tests/cli.rs](tests/cli.rs). See `closure_workloads_handle_changing_inputs`.
Keep these checks outside the timed workload.

Both `cargo test` and Nextest must pick up the checks automatically.
Do not require contributors or CI to name a separate JavaScript test
file. The dashboard test command is for the dashboard only.

## Verify the change

Run the normal tests and the affected workloads. Replace `closures`
with the filename stem or a substring shared by the group.

```sh
cargo test --locked
cargo nextest run --locked --all-features
cargo build --release --locked
target/release/jsbench run --filter closures --samples 7 --out results/local
```

Check that the report lists every intended case and all three engines
passed. Inspect failures in `results/local/run.json` even if the command
exited successfully. CI also runs the full suite on Node with one sample.

Before opening a PR, run the formatting, lint, and dependency checks.

```sh
cargo fmt --check
cargo clippy --locked --all-targets -- -D warnings
cargo audit
cargo deny check
```

Include the commands and results in the PR. Keep generated reports and
runtime binaries out of Git.
