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
