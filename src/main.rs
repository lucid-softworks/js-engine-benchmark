#![forbid(unsafe_code)]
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
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    diagnostics: Vec<Diagnostics>,
    samples_us: Vec<f64>,
    error: Option<String>,
}
#[derive(Serialize, Deserialize)]
struct Diagnostics {
    us: f64,
    first_us: f64,
    p95_us: f64,
    p99_us: f64,
    batch_count: usize,
    peak_kib: Option<f64>,
    retained_bytes: Option<f64>,
}
#[derive(Serialize, Deserialize)]
struct Run {
    unix_seconds: u64,
    platform: String,
    cpu: String,
    revision: String,
    samples: u32,
    engines: BTreeMap<String, Engine>,
    cases: BTreeMap<String, BTreeMap<String, Measurement>>,
}

fn execute(bin: &Path, script: Option<&Path>, expose_gc: bool) -> Result<(String, f64)> {
    let stdout = tempfile::NamedTempFile::new()?;
    let stderr = tempfile::NamedTempFile::new()?;
    let mut cmd = Command::new(bin);
    if let Some(path) = script {
        if expose_gc {
            cmd.arg("--expose-gc");
        }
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
fn sample(bin: &Path, path: &Path, cold: bool, node: bool) -> Result<(f64, Option<Diagnostics>)> {
    let (output, wall) = execute(bin, Some(path), node && !cold)?;
    if cold {
        ensure!(output == "ready", "missing ready marker");
        return Ok((wall, None));
    }
    let data: Diagnostics = serde_json::from_str(&output).context("missing or invalid timing")?;
    let us = data.us;
    ensure!(us.is_finite() && us > 0.0, "invalid timing");
    Ok((us, Some(data)))
}
fn workloads(filter: &str) -> Result<BTreeMap<String, String>> {
    let mut cases = BTreeMap::new();
    cases.insert(
        "runtime/startup".to_owned(),
        "console.log('ready');".to_owned(),
    );
    for suite in ["fundamentals", "real-world", "runtime"] {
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
                format!(
                    "{}\n{source}\n{}\n{harness}",
                    include_str!("../fixtures.js"),
                    include_str!("../diagnostics.js")
                ),
            );
        }
    }
    cases.retain(|name, _| name.contains(filter));
    ensure!(!cases.is_empty(), "no matching cases");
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
fn main() -> Result<()> {
    let cli = Cli::parse();
    let Cli::Run {
        engines,
        overrides,
        filter,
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
    };
    for (name, bin) in &bins {
        let version = execute(bin, None, false)?.0;
        // Hash incrementally so children do not inherit a binary-sized RSS peak.
        let mut digest = Sha256::new();
        std::io::copy(&mut fs::File::open(bin)?, &mut digest)?;
        eprintln!("{name} {version}");
        run.engines.insert(
            name.clone(),
            Engine {
                version,
                sha256: format!("{:x}", digest.finalize()),
            },
        );
    }
    let dir = tempfile::tempdir()?;
    let path = dir.path().join("case.js");
    let mut order: Vec<_> = bins.iter().collect();
    for (name, source) in workloads(&filter)? {
        fs::write(&path, source)?;
        eprintln!("{name}");
        let row = run.cases.entry(name.clone()).or_default();
        for _ in 0..samples {
            order.shuffle(&mut rand::rng());
            for &(engine, bin) in &order {
                let m = row.entry(engine.clone()).or_default();
                if m.error.is_some() {
                    continue;
                }
                match sample(bin, &path, name == "runtime/startup", engine == "node") {
                    Ok((us, data)) => {
                        m.samples_us.push(us);
                        m.diagnostics.extend(data)
                    }
                    Err(e) => {
                        eprintln!("  {engine} {e}");
                        m.error = Some(e.to_string());
                    }
                }
            }
        }
    }
    fs::create_dir_all(&out)?;
    fs::write(out.join("run.json"), serde_json::to_vec_pretty(&run)?)?;
    let md = report::render(&run);
    fs::write(out.join("README.md"), &md)?;
    print!("{md}");
    ensure!(
        run.cases
            .values()
            .any(|row| row.values().all(|m| m.error.is_none())),
        "no shared passing cases"
    );
    Ok(())
}
