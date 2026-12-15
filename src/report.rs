use super::{Cases, Measurement, Run};
use std::fmt::Write;

fn median(sorted: &[f64]) -> f64 {
    let mid = sorted.len() / 2;
    (sorted[mid] + sorted[(sorted.len() - 1) / 2]) / 2.
}

// Invert the two-sided sign test for an exact, distribution-free median interval.
fn interval(sorted: &[f64]) -> Option<(f64, f64)> {
    let n = sorted.len();
    let mut mass = 0.5_f64.powi(n as i32);
    let mut tail = mass;
    let mut bounds = None;
    for k in 0..n / 2 {
        if tail > 0.025 {
            break;
        }
        bounds = Some((sorted[k], sorted[n - 1 - k]));
        mass *= (n - k) as f64 / (k + 1) as f64;
        tail += mass;
    }
    bounds
}

fn sorted(m: &Measurement) -> Option<Vec<f64>> {
    if m.error.is_some() || m.samples_us.is_empty() {
        return None;
    }
    let mut values = m.samples_us.clone();
    values.sort_by(f64::total_cmp);
    Some(values)
}

pub fn render(run: &Run) -> String {
    let mut out = format!(
        "# JavaScript benchmark results\n\n{} · {} · {} processes per case · Unix time {}\n\n",
        run.platform, run.cpu, run.samples, run.unix_seconds
    );
    if !run.cases.is_empty() {
        canonical(&mut out, run);
    }
    if let Some(arrays) = &run.arrays {
        writeln!(out,"\n\n## Array generalization\n\nSeed `{}` · Node oracle `{}`. These workloads are scored separately. All timed cases and held-out checks must pass.\n",arrays.seed,arrays.oracle.version).unwrap();
        writeln!(
            out,
            "| Runtime | Semantic checks | Speed vs Node |\n|---|---:|---:|"
        )
        .unwrap();
        for engine in run.engines.keys() {
            let passed = arrays
                .checks
                .values()
                .filter(|row| matches!(row.get(engine), Some(None)))
                .count();
            let speed = if arrays.passed(engine) && arrays.passed("node") {
                let sum: f64 = arrays
                    .cases
                    .values()
                    .map(|row| {
                        (median(&sorted(&row["node"]).unwrap())
                            / median(&sorted(&row[engine]).unwrap()))
                        .ln()
                    })
                    .sum();
                format!("{:.3}×", (sum / arrays.cases.len() as f64).exp())
            } else {
                "—".to_string()
            };
            writeln!(
                out,
                "| {engine} | {passed}/{} | {speed} |",
                arrays.checks.len()
            )
            .unwrap();
        }
        out.push_str("\n### Generalization medians in microseconds\n\n");
        table(&mut out, run, &arrays.cases);
    }
    out.push_str("\n\nSee run.json for samples, binary hashes and failure details.\n");
    out
}

fn canonical(out: &mut String, run: &Run) {
    let shared: Vec<_> = run
        .cases
        .iter()
        .filter(|(name, row)| {
            !name.starts_with("runtime/") && row.values().all(|m| sorted(m).is_some())
        })
        .collect();
    let relative = run.engines.contains_key("node") && !shared.is_empty();
    writeln!(
        out,
        "| Runtime | Version | Passed | Speed vs Node |\n|---|---|---:|---:|"
    )
    .unwrap();
    for (engine, info) in &run.engines {
        let passed = run
            .cases
            .values()
            .filter(|row| sorted(&row[engine]).is_some())
            .count();
        let speed = if relative {
            let sum: f64 = shared
                .iter()
                .map(|(_, row)| {
                    let node = median(&sorted(&row["node"]).unwrap());
                    let current = median(&sorted(&row[engine]).unwrap());
                    (node / current).ln()
                })
                .sum();
            format!("{:.3}×", (sum / shared.len() as f64).exp())
        } else {
            "—".into()
        };
        writeln!(
            out,
            "| {engine} | {} | {passed}/{} | {speed} |",
            info.version,
            run.cases.len()
        )
        .unwrap();
    }
    writeln!(out,"\nSpeed uses the geometric mean over {} shared passing workloads, excluding startup. Higher is faster.\n\n## Median microseconds\n\nLower is faster. Brackets show a conservative 95% confidence interval where sample size permits.\n",shared.len()).unwrap();
    table(out, run, &run.cases);
}

fn table(out: &mut String, run: &Run, cases: &Cases) {
    out.push_str("| Workload |");
    for engine in run.engines.keys() {
        write!(out, " {engine} |").unwrap();
    }
    out.push_str("\n|---|");
    out.push_str(&"---:|".repeat(run.engines.len()));
    for (name, row) in cases {
        write!(out, "\n| {name} |").unwrap();
        for m in row.values() {
            if let Some(v) = sorted(m) {
                write!(out, " {:.3}", median(&v)).unwrap();
                if let Some((lo, hi)) = interval(&v) {
                    write!(out, " [{lo:.3}, {hi:.3}]").unwrap();
                }
                out.push_str(" |");
            } else {
                out.push_str(" Failed |");
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn even_and_odd() {
        assert_eq!(median(&[1., 3.]), 2.);
        assert_eq!(median(&[1., 2., 10.]), 2.);
    }
    #[test]
    fn confidence_requires_enough_samples() {
        assert_eq!(interval(&[1.; 5]), None);
        assert_eq!(interval(&[1., 2., 3., 4., 5., 6., 7.]), Some((1., 7.)));
        assert_eq!(
            interval(&[1., 2., 3., 4., 5., 6., 7., 8., 9., 10.]),
            Some((2., 9.))
        );
    }
    #[test]
    fn errors_invalidate_partial_results() {
        assert!(
            sorted(&Measurement {
                samples_us: vec![1.],
                error: Some("timeout".into())
            })
            .is_none()
        );
    }
}
