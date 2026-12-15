use std::fs;
use std::process::Command;

#[test]
fn startup_round_trip() {
    let out = tempfile::tempdir().unwrap();
    let first = Command::new(env!("CARGO_BIN_EXE_jsbench"))
        .args([
            "run",
            "--engines",
            "node",
            "--samples",
            "1",
            "--filter",
            "startup",
            "--out",
        ])
        .arg(out.path())
        .output()
        .unwrap();
    assert!(first.status.success(), "{:?}", first.stderr);
    let second = Command::new(env!("CARGO_BIN_EXE_jsbench"))
        .arg("report")
        .arg(out.path().join("run.json"))
        .output()
        .unwrap();
    assert!(second.status.success());
    assert_eq!(first.stdout, second.stdout);
    assert_eq!(
        first.stdout,
        fs::read(out.path().join("README.md")).unwrap()
    );
    assert!(String::from_utf8(first.stdout).unwrap().contains("1/1"));
}

#[test]
fn shared_scores_exclude_startup_and_failed_workloads() {
    let out = tempfile::tempdir().unwrap();
    let path = out.path().join("run.json");
    let data = serde_json::json!({
    "unix_seconds":1,"platform":"linux","cpu":"test","revision":"test","samples":1,
    "engines":{"node":{"version":"a","sha256":"a"},"bun":{"version":"b","sha256":"b"}},
    "cases":{
    "runtime/startup":{"node":{"samples_us":[3]},"bun":{"samples_us":[1]}},
    "fast":{"node":{"samples_us":[4]},"bun":{"samples_us":[1]}},
    "same":{"node":{"samples_us":[1]},"bun":{"samples_us":[1]}},
    "broken":{"node":{"samples_us":[2]},"bun":{"samples_us":[],"error":"timeout"}}
    }});
    fs::write(&path, data.to_string()).unwrap();
    let report = Command::new(env!("CARGO_BIN_EXE_jsbench"))
        .arg("report")
        .arg(path)
        .output()
        .unwrap();
    assert!(report.status.success());
    let text = String::from_utf8(report.stdout).unwrap();
    assert!(text.contains("3/4 | 2.000×"));
    assert!(text.contains("4/4 | 1.000×"));
    assert!(text.contains("Failed"));
}

#[test]
fn closure_workloads_handle_changing_inputs() {
    let seeds = [4, 0, 255, 17, 1, 4];
    for name in ["escaping", "mutable", "polymorphic", "dynamic"] {
        let source =
            fs::read_to_string(format!("benchmarks/fundamentals/closures-{name}.js")).unwrap();
        let script = format!(
            r#"{}
            {source}
            const standard = [1, 2, 3, 4].map(run);
            values.reverse();
            console.log(JSON.stringify([expected, standard, values, {seeds:?}.map(run)]));"#,
            include_str!("../fixtures.js"),
        );
        let output = Command::new("node").args(["-e", &script]).output().unwrap();
        assert!(
            output.status.success(),
            "{name}: {}",
            String::from_utf8_lossy(&output.stderr)
        );
        let (committed, standard, values, actual): ([i64; 4], [i64; 4], Vec<i64>, Vec<i64>) =
            serde_json::from_slice(&output.stdout).unwrap();
        assert_eq!(standard, committed, "{name}");
        let expected = seeds.map(|seed: i64| match name {
            // Each retained function sees four arguments spaced 64 apart.
            "escaping" => (0..64)
                .map(|i| (values[i] + seed) * (4 * (i as i64 + 1) + 384))
                .sum(),
            // Each update contributes to every subsequent read.
            "mutable" => {
                128 * seed
                    + (0..128)
                        .map(|i| (128 - i as i64) * (values[i] ^ seed))
                        .sum::<i64>()
            }
            "polymorphic" => (0..256)
                .map(|i| {
                    let x = i as i64;
                    [x + seed, x - seed, x * seed, x ^ seed][values[i] as usize % 4]
                })
                .sum(),
            "dynamic" => {
                let mask = values[seed as usize];
                let count = 128 + values[mask as usize] as usize % 128;
                values[..count].iter().map(|x| (x ^ mask) + seed).sum()
            }
            _ => unreachable!(),
        });
        assert_eq!(actual, expected, "{name}");
    }
}

#[test]
fn array_challenge_is_separate_replayable_and_checks_holdouts() {
    let dir = tempfile::tempdir().unwrap();
    let private = dir.path().join("private");
    fs::create_dir(&private).unwrap();
    fs::write(
        private.join("hidden.js"),
        "function run(seed) { const a=inputs[seed-1].values; return a.length + a[0]; }",
    )
    .unwrap();
    let run = Command::new(env!("CARGO_BIN_EXE_jsbench"))
        .args([
            "run",
            "--engines",
            "node",
            "--filter",
            "array",
            "--array-seed",
            "4294967295",
            "--samples",
            "1",
            "--array-holdouts",
        ])
        .arg(&private)
        .arg("--out")
        .arg(dir.path())
        .output()
        .unwrap();
    assert!(
        run.status.success(),
        "{}",
        String::from_utf8_lossy(&run.stderr)
    );
    let path = dir.path().join("run.json");
    let json: serde_json::Value = serde_json::from_slice(&fs::read(&path).unwrap()).unwrap();
    assert_eq!(json["cases"].as_object().unwrap().len(), 4);
    let arrays = &json["arrays"];
    assert_eq!(arrays["seed"], u32::MAX);
    assert_eq!(arrays["cases"].as_object().unwrap().len(), 8);
    let checks = arrays["checks"].as_object().unwrap();
    assert_eq!(checks.len(), 14);
    assert!(checks.keys().any(|key| key.starts_with("holdout/")));
    assert!(checks.values().all(|row| row["node"].is_null()));
    let report = Command::new(env!("CARGO_BIN_EXE_jsbench"))
        .arg("report")
        .arg(path)
        .output()
        .unwrap();
    assert_eq!(run.stdout, report.stdout);
    let md = String::from_utf8(report.stdout).unwrap();
    assert!(md.contains("4/4 | 1.000×"));
    assert!(md.contains("14/14 | 1.000×"));
}

#[cfg(unix)]
#[test]
fn a_timing_alone_cannot_pass_the_array_challenge() {
    use std::os::unix::fs::PermissionsExt;
    let dir = tempfile::tempdir().unwrap();
    let fake = dir.path().join("fake");
    fs::write(&fake, "#!/bin/sh\necho 0.01\n").unwrap();
    fs::set_permissions(&fake, fs::Permissions::from_mode(0o755)).unwrap();
    let result = Command::new(env!("CARGO_BIN_EXE_jsbench"))
        .args(["run", "--engines", "node", "--engine"])
        .arg(format!("fake={}", fake.display()))
        .args([
            "--samples",
            "1",
            "--filter",
            "array-sort-numeric",
            "--array-seed",
            "0",
            "--out",
        ])
        .arg(dir.path())
        .output()
        .unwrap();
    assert!(!result.status.success());
    let json: serde_json::Value =
        serde_json::from_slice(&fs::read(dir.path().join("run.json")).unwrap()).unwrap();
    let arrays = &json["arrays"];
    assert!(arrays["checks"]["observable operations"]["fake"].is_string());
    assert!(
        arrays["cases"]["generalization/array-sort-numeric"]["fake"]["error"]
            .as_str()
            .unwrap()
            .contains("warmup")
    );
    assert!(
        String::from_utf8(result.stdout)
            .unwrap()
            .contains("| fake | 0/3 | — |")
    );
}

#[test]
fn canonical_only_preserves_historical_shape() {
    let out = tempfile::tempdir().unwrap();
    let result = Command::new(env!("CARGO_BIN_EXE_jsbench"))
        .args([
            "run",
            "--engines",
            "node",
            "--samples",
            "1",
            "--filter",
            "array-map",
            "--canonical-only",
            "--out",
        ])
        .arg(out.path())
        .output()
        .unwrap();
    assert!(result.status.success());
    let json: serde_json::Value =
        serde_json::from_slice(&fs::read(out.path().join("run.json")).unwrap()).unwrap();
    assert!(json.get("arrays").is_none());
    assert_eq!(json["cases"].as_object().unwrap().len(), 1);
}
