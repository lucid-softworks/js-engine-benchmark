//! Seeded challenges are independent of the historical benchmark series.
//! Only the timed programs receive expected answers. For the held-out
//! checks the parent compares the engine's output with a separate Node run.
use super::{Cases, Engine, execute};
use anyhow::{Context, Result, ensure};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::{
    collections::BTreeMap,
    fs,
    path::{Path, PathBuf},
};

type Checks = BTreeMap<String, BTreeMap<String, Option<String>>>;

#[derive(Serialize, Deserialize)]
pub struct Results {
    pub seed: u32,
    pub oracle: Engine,
    pub cases: Cases,
    pub checks: Checks,
}

impl Results {
    pub fn passed(&self, engine: &str) -> bool {
        self.checks
            .values()
            .all(|row| matches!(row.get(engine), Some(None)))
            && self.cases.values().all(|row| {
                row.get(engine)
                    .is_some_and(|m| m.error.is_none() && !m.samples_us.is_empty())
            })
    }
}

const FAMILIES: [(&str, [&str; 2]); 4] = [
    ("array-map", ["chain", "reordered"]),
    ("array-push", ["iterator", "indexed"]),
    ("array-sort", ["numeric", "compare"]),
    ("typed-arrays", ["compound", "offset"]),
];

// Keep replay independent of the Rust rand crate's RNG version.
fn expand(template: &str, family: &str, seed: u32) -> String {
    template
        .replace("RANDOM_SEED", &seed.to_string())
        .replace("FAMILY", family)
        .replace(
            "FRACTIONS",
            if family == "array-push" {
                "false"
            } else {
                "true"
            },
        )
        .replace(
            "SPARSE",
            if family == "array-map" {
                "true"
            } else {
                "false"
            },
        )
        .replace("SCALE", &(2 + seed % 13).to_string())
        .replace("DIVISOR", &(3 + (seed >> 8) % 11).to_string())
        .replace("DIRECTION", if seed & 0x10000 == 0 { "1" } else { "-1" })
        .replace("LAG", &(1 + (seed >> 20) % 5).to_string())
}

fn answers(node: &Path, path: &Path, family: &str, seed: u32) -> Result<[f64; 4]> {
    let source = concat!(
        include_str!("../arrays/fixtures.js"),
        "\n",
        include_str!("../arrays/reference.js")
    );
    fs::write(path, expand(source, family, seed))?;
    let raw = execute(node, Some(path))?.0;
    serde_json::from_str(&raw).context("expected four numeric answers from the Node oracle")
}

fn check(
    bins: &BTreeMap<String, PathBuf>,
    path: &Path,
    source: &str,
    expected: &serde_json::Value,
) -> Result<BTreeMap<String, Option<String>>> {
    fs::write(path, source)?;
    Ok(bins
        .iter()
        .map(|(name, bin)| {
            let result = execute(bin, Some(path)).and_then(|(raw, _)| {
                let actual: serde_json::Value = serde_json::from_str(&raw)?;
                let a = actual.as_array().context("expected an array")?;
                let b = expected.as_array().context("invalid oracle response")?;
                ensure!(
                    a.len() == b.len()
                        && a.iter()
                            .zip(b)
                            .all(|(x, y)| x == y || (x.is_number() && x.as_f64() == y.as_f64())),
                    "expected {expected}, got {actual}"
                );
                Ok(())
            });
            if let Err(e) = &result {
                eprintln!("  {name} {e}");
            }
            (name.clone(), result.err().map(|e| e.to_string()))
        })
        .collect())
}

// Reviewers can keep additional variants outside the checkout. Identify
// them by content, so replay does not depend on the directory layout.
fn private_checks(
    dir: &Path,
    node: &Path,
    bins: &BTreeMap<String, PathBuf>,
    path: &Path,
    held: u32,
    checks: &mut Checks,
) -> Result<()> {
    let mut found = false;
    for entry in fs::read_dir(dir)? {
        let file = entry?.path();
        if file.extension().is_none_or(|e| e != "js") {
            continue;
        }
        let source = fs::read_to_string(file)?;
        let id = format!("holdout/{:x}", Sha256::digest(source.as_bytes()));
        let script = format!(
            "{}\n{source}\nfor(let i=0;i<64;i++) run(1+i%4);\nconsole.log(JSON.stringify([2,4,1,3,2].map(run)));",
            expand(include_str!("../arrays/fixtures.js"), "private", held)
        );
        fs::write(path, &script)?;
        let reference: [f64; 5] = serde_json::from_str(&execute(node, Some(path))?.0)
            .context("private run(seed) must return a finite number")?;
        checks.insert(
            id,
            check(bins, path, &script, &serde_json::json!(reference))?,
        );
        found = true;
    }
    ensure!(found, "no .js files in array holdout directory");
    Ok(())
}

pub fn run(
    bins: &BTreeMap<String, PathBuf>,
    path: &Path,
    filter: &str,
    seed: u32,
    holdouts: Option<&Path>,
    samples: u32,
) -> Result<Option<Results>> {
    let mut selected = Vec::new();
    for (family, variants) in FAMILIES {
        for variant in variants {
            let name = format!("generalization/{family}-{variant}");
            if name.contains(filter) {
                selected.push((family, name));
            }
        }
    }
    if selected.is_empty() {
        ensure!(
            holdouts.is_none(),
            "array holdouts require a matching array challenge"
        );
        return Ok(None);
    }
    let node = match bins.get("node") {
        Some(p) => p.clone(),
        None => super::resolve("node").context("array checks require a Node oracle")?,
    };
    let mut results = Results {
        seed,
        oracle: super::identify(&node)?,
        cases: BTreeMap::new(),
        checks: BTreeMap::new(),
    };
    eprintln!("Array challenge seed {seed}");
    let held = seed ^ 0xa5a5_5a5a;
    let fixtures = include_str!("../arrays/fixtures.js");
    let mut expected = BTreeMap::new();
    for (family, name) in &selected {
        if !expected.contains_key(*family) {
            expected.insert(
                *family,
                (
                    answers(&node, path, family, seed)?,
                    answers(&node, path, family, held)?,
                ),
            );
            // Replay the unmodified canonical function on a longer fixture
            // (the original sort and byte cases read fixed indices).
            let canonical = fs::read_to_string(format!("benchmarks/fundamentals/{family}.js"))?;
            let script = format!(
                "{}\nconst values = inputs[3].values;\n{canonical}\nconsole.log(JSON.stringify([17, 0, -9, 255, 17].map(run)));",
                expand(fixtures, "array-push", held)
            );
            fs::write(path, &script)?;
            let reference: [f64; 5] = serde_json::from_str(&execute(&node, Some(path))?.0)?;
            results.checks.insert(
                format!("fundamentals/{family}"),
                check(bins, path, &script, &serde_json::json!(reference))?,
            );
        }
        eprintln!("Checking {name}");
        let template = fs::read_to_string(format!("benchmarks/{name}.js"))?;
        let source = expand(&format!("{fixtures}\n{template}"), family, held);
        let script = format!(
            "{source}\nfor (let i=0;i<64;i++) run(1+i%4);\nconsole.log(JSON.stringify([3,1,4,2,3].map(run)));"
        );
        let [a, b, c, d] = expected[family].1;
        results.checks.insert(
            name.clone(),
            check(bins, path, &script, &serde_json::json!([c, a, d, b, c]))?,
        );
    }
    let semantics = include_str!("../arrays/semantics.js");
    fs::write(path, semantics)?;
    let reference: Vec<serde_json::Value> = serde_json::from_str(&execute(&node, Some(path))?.0)?;
    results.checks.insert(
        "observable operations".into(),
        check(bins, path, semantics, &reference.into())?,
    );
    if let Some(dir) = holdouts {
        private_checks(dir, &node, bins, path, held, &mut results.checks)?;
    }
    for (family, name) in selected {
        let template = fs::read_to_string(format!("benchmarks/{name}.js"))?;
        let source = expand(&format!("{fixtures}\n{template}"), family, seed);
        let expected = serde_json::to_string(&expected[family].0)?;
        fs::write(
            path,
            format!(
                "{source}\nconst expected={expected};\n{}",
                include_str!("../harness.js")
            ),
        )?;
        results
            .cases
            .insert(name.clone(), super::measure(bins, path, &name, samples));
    }
    Ok(Some(results))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn fixture_replay_and_holdout_are_distinct() {
        let fixture = include_str!("../arrays/fixtures.js");
        let first = expand(fixture, "array-map", 0);
        assert_eq!(first, expand(fixture, "array-map", 0));
        assert_ne!(first, expand(fixture, "array-map", 0xa5a5_5a5a));
        let node = super::super::resolve("node").unwrap();
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("oracle.js");
        for (family, _) in FAMILIES {
            let original = answers(&node, &path, family, 17).unwrap();
            assert_eq!(original, answers(&node, &path, family, 17).unwrap());
            assert_ne!(
                original,
                answers(&node, &path, family, 17 ^ 0xa5a5_5a5a).unwrap()
            );
        }
    }
}
