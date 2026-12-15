#![forbid(unsafe_code)]
mod arrays;
mod report;
use anyhow::{Context, Result, ensure};
use clap::Parser;
use rand::seq::SliceRandom;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::{
    collections::BTreeMap,
    fs,
    path::{Path, PathBuf},
    process::{Command, Stdio},
    time::{Duration, Instant, SystemTime, UNIX_EPOCH},
};
use wait_timeout::ChildExt;

#[derive(Parser)]
enum Cli {
    /// Fetch stable Node and Bun and the nightly Lumen runtime
    Install,
    /// Measure workloads in independent processes
    Run {
        #[arg(long, value_delimiter = ',', default_value = "node,bun,lumen")]
        engines: Vec<String>,
        /// Override or add an executable, e.g. lumen=/path/to/lumen-cli
        #[arg(long = "engine")]
        overrides: Vec<String>,
        #[arg(long, default_value = "")]
        filter: String,
        #[arg(long,default_value_t=7,value_parser=clap::value_parser!(u32).range(1..=500))]
        samples: u32,
        /// Replay a particular array challenge (random by default)
        #[arg(long, conflicts_with = "canonical_only")]
        array_seed: Option<u32>,
        /// Also check trusted private JS variants against Node, outside timing
        #[arg(long, conflicts_with = "canonical_only")]
        array_holdouts: Option<PathBuf>,
        /// Run only the original fixed workloads
        #[arg(long)]
        canonical_only: bool,
        #[arg(long, default_value = "results")]
        out: PathBuf,
    },
    /// Render a saved run as Markdown
    Report {
        #[arg(default_value = "results/run.json")]
        path: PathBuf,
    },
}
#[derive(Serialize, Deserialize)]
struct Engine {
    version: String,
    sha256: String,
}
#[derive(Serialize, Deserialize, Default)]
struct Measurement {
    samples_us: Vec<f64>,
    error: Option<String>,
}
type Cases = BTreeMap<String, BTreeMap<String, Measurement>>;
#[derive(Serialize, Deserialize)]
struct Run {
    unix_seconds: u64,
    platform: String,
    cpu: String,
    revision: String,
    samples: u32,
    engines: BTreeMap<String, Engine>,
    cases: Cases,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    arrays: Option<arrays::Results>,
}

fn execute(bin: &Path, script: Option<&Path>) -> Result<(String, f64)> {
    let stdout = tempfile::NamedTempFile::new()?;
    let stderr = tempfile::NamedTempFile::new()?;
    let mut cmd = Command::new(bin);
    if let Some(path) = script {
        cmd.arg(path);
    } else {
        cmd.arg("--version");
    }
    cmd.stdout(Stdio::from(stdout.reopen()?))
        .stderr(Stdio::from(stderr.reopen()?));
    let start = Instant::now();
    let mut child = cmd
        .spawn()
        .with_context(|| format!("launch {}", bin.display()))?;
    let Some(status) = child.wait_timeout(Duration::from_secs(15))? else {
        let _ = child.kill();
        child.wait()?;
        anyhow::bail!("timeout");
    };
    let us = start.elapsed().as_secs_f64() * 1e6;
    let err = fs::read_to_string(stderr.path())?;
    ensure!(
        status.success(),
        "{status} {}",
        err.chars().take(400).collect::<String>()
    );
    Ok((fs::read_to_string(stdout.path())?.trim().to_owned(), us))
}
fn sample(bin: &Path, path: &Path, cold: bool) -> Result<f64> {
    let (output, wall) = execute(bin, Some(path))?;
    if cold {
        ensure!(output == "ready", "missing ready marker");
        return Ok(wall);
    }
    // Every timed harness runs at least 100 ms of warmup and 200 ms
    // of measurement. Allow for coarse clocks at the process boundary.
    ensure!(
        wall >= 295_000.0,
        "process exited before warmup and measurement could finish"
    );
    let us: f64 = output.parse().context("missing or invalid timing")?;
    ensure!(us.is_finite() && us > 0.0, "invalid timing");
    Ok(us)
}
fn workloads(filter: &str) -> Result<BTreeMap<String, String>> {
    let mut cases = BTreeMap::new();
    cases.insert(
        "runtime/startup".to_owned(),
        "console.log('ready');".to_owned(),
    );
    for suite in ["fundamentals", "real-world"] {
        for file in fs::read_dir(Path::new("benchmarks").join(suite))? {
            let path = file?.path();
            if path.extension().is_none_or(|e| e != "js") {
                continue;
            }
            let name = path.file_stem().unwrap().to_string_lossy();
            let source = fs::read_to_string(&path)?;
            let harness = if source.contains("async function run(") {
                include_str!("../async.js")
            } else {
                include_str!("../harness.js")
            };
            cases.insert(
                format!("{suite}/{name}"),
                format!("{}\n{source}\n{harness}", include_str!("../fixtures.js")),
            );
        }
    }
    cases.retain(|name, _| name.contains(filter));

    Ok(cases)
}
fn resolve(name: &str) -> Result<PathBuf> {
    ensure!(
        !name.is_empty() && name.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-'),
        "invalid engine name"
    );
    let local = Path::new(".tools/bin").join(name);
    if local.is_file() {
        return Ok(local);
    }
    std::env::split_paths(&std::env::var_os("PATH").unwrap_or_default())
        .map(|p| p.join(name))
        .find(|p| p.is_file())
        .with_context(|| format!("missing {name}, run jsbench install"))
}
fn identify(bin: &Path) -> Result<Engine> {
    Ok(Engine {
        version: execute(bin, None)?.0,
        sha256: format!("{:x}", Sha256::digest(fs::read(bin)?)),
    })
}

fn measure(
    bins: &BTreeMap<String, PathBuf>,
    path: &Path,
    name: &str,
    samples: u32,
) -> BTreeMap<String, Measurement> {
    eprintln!("{name}");
    let mut order: Vec<_> = bins.iter().collect();
    let mut row: BTreeMap<String, Measurement> = BTreeMap::new();
    for _ in 0..samples {
        order.shuffle(&mut rand::rng());
        for &(engine, bin) in &order {
            let m = row.entry(engine.clone()).or_default();
            if m.error.is_some() {
                continue;
            }
            match sample(bin, path, name == "runtime/startup") {
                Ok(us) => m.samples_us.push(us),
                Err(e) => {
                    eprintln!("  {engine} {e}");
                    m.error = Some(e.to_string());
                }
            }
        }
    }
    row
}
fn main() -> Result<()> {
    let cli = Cli::parse();
    let Cli::Run {
        engines,
        overrides,
        filter,
        array_seed,
        array_holdouts,
        canonical_only,
        samples,
        out,
    } = cli
    else {
        match cli {
            Cli::Install => ensure!(
                Command::new("bash").arg("install.sh").status()?.success(),
                "install failed"
            ),
            Cli::Report { path } => print!(
                "{}",
                report::render(&serde_json::from_slice(&fs::read(path)?)?)
            ),
            _ => unreachable!(),
        }
        return Ok(());
    };
    let mut bins = BTreeMap::new();
    for pair in overrides {
        let (name, path) = pair.split_once('=').context("expected name=path")?;
        bins.insert(name.to_string(), PathBuf::from(path));
    }
    for name in engines {
        if let std::collections::btree_map::Entry::Vacant(entry) = bins.entry(name) {
            let bin = resolve(entry.key())?;
            entry.insert(bin);
        }
    }
    let mut run = Run {
        unix_seconds: SystemTime::now().duration_since(UNIX_EPOCH)?.as_secs(),
        platform: format!("{}-{}", std::env::consts::OS, std::env::consts::ARCH),
        cpu: fs::read_to_string("/proc/cpuinfo")
            .unwrap_or_default()
            .lines()
            .find(|l| l.starts_with("model name"))
            .and_then(|l| l.split_once(':'))
            .map_or("unknown", |(_, v)| v.trim())
            .to_owned(),
        revision: Command::new("git")
            .args(["rev-parse", "HEAD"])
            .output()
            .ok()
            .filter(|o| o.status.success())
            .map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string())
            .unwrap_or_default(),
        samples,
        engines: BTreeMap::new(),
        cases: BTreeMap::new(),
        arrays: None,
    };
    for (name, bin) in &bins {
        let info = identify(bin)?;
        eprintln!("{name} {}", info.version);
        run.engines.insert(name.clone(), info);
    }
    let dir = tempfile::tempdir()?;
    let path = dir.path().join("case.js");
    for (name, source) in workloads(&filter)? {
        fs::write(&path, source)?;
        let row = measure(&bins, &path, &name, samples);
        run.cases.insert(name, row);
    }
    if !canonical_only {
        run.arrays = arrays::run(
            &bins,
            &path,
            &filter,
            array_seed.unwrap_or_else(rand::random),
            array_holdouts.as_deref(),
            samples,
        )?;
    }
    ensure!(
        !run.cases.is_empty() || run.arrays.is_some(),
        "no matching cases"
    );
    fs::create_dir_all(&out)?;
    fs::write(out.join("run.json"), serde_json::to_vec_pretty(&run)?)?;
    let md = report::render(&run);
    fs::write(out.join("README.md"), &md)?;
    print!("{md}");
    if let Some(arrays) = &run.arrays {
        ensure!(
            bins.keys().all(|name| arrays.passed(name)),
            "array challenge failed; see run.json"
        );
    }
    ensure!(
        run.cases.is_empty()
            || run
                .cases
                .values()
                .any(|row| row.values().all(|m| m.error.is_none())),
        "no shared passing cases"
    );
    Ok(())
}
