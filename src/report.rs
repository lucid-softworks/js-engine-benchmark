use super::{Measurement, Run};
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
    let shared: Vec<_> = run
        .cases
        .iter()
        .filter(|(name, row)| {
            name.as_str() != "runtime/startup" && row.values().all(|m| sorted(m).is_some())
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
            let mut groups = std::collections::BTreeMap::new();
            for (name, row) in &shared {
                let group = name.split_once('/').map_or("other", |(group, _)| group);
                let (sum, count) = groups.entry(group).or_insert((0.0, 0usize));
                let node = median(&sorted(&row["node"]).unwrap());
                let current = median(&sorted(&row[engine]).unwrap());
                *sum += (node / current).ln();
                *count += 1;
            }
            let mean = groups
                .values()
                .map(|(sum, count)| sum / *count as f64)
                .sum::<f64>()
                / groups.len() as f64;
            format!("{:.3}×", mean.exp())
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
    writeln!(out,"\nSpeed gives each category equal weight across {} shared passing workloads, excluding startup. Higher is faster.\n\n## Median microseconds\n\nLower is faster. Brackets show a conservative 95% confidence interval where sample size permits.\n",shared.len()).unwrap();
    out.push_str("| Workload |");
    for engine in run.engines.keys() {
        write!(out, " {engine} |").unwrap();
    }
    out.push_str("\n|---|");
    out.push_str(&"---:|".repeat(run.engines.len()));
    for (name, row) in &run.cases {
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
    out.push_str("\n\nSee run.json for samples, binary hashes and failure details.\n");
    out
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
                error: Some("timeout".into()),
                ..Default::default()
            })
            .is_none()
        );
    }
}
