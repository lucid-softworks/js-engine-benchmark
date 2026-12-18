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
fn array_variants_handle_changing_inputs() {
    let seeds = [17, 0, 255, 17];
    let input = [257, 3, 3, 0, 511, 8, 91];
    for (family, variants) in [
        ("array-map", ["chain", "reordered"]),
        ("array-push", ["indexed", "iterator"]),
        ("array-sort", ["numeric", "compare"]),
        ("typed-arrays", ["compound", "offset"]),
    ] {
        for variant in variants {
            let name = format!("{family}-{variant}");
            let source = fs::read_to_string(format!("benchmarks/fundamentals/{name}.js")).unwrap();
            let script = format!(
                r#"{}
                {source}
                const standard = [1, 2, 3, 4].map(run);
                values.splice(0, values.length, ...{input:?});
                console.log(JSON.stringify([expected, standard, {seeds:?}.map(run)]));"#,
                include_str!("../fixtures.js"),
            );
            let output = Command::new("node").args(["-e", &script]).output().unwrap();
            assert!(
                output.status.success(),
                "{name}: {}",
                String::from_utf8_lossy(&output.stderr)
            );
            let [expected, standard, results]: [[i32; 4]; 3] =
                serde_json::from_slice(&output.stdout).unwrap();
            assert_eq!(expected, standard, "{name}");
            for (i, seed) in seeds.into_iter().enumerate() {
                let mut values = input;
                let fold = |acc: i32, x| acc.wrapping_mul(31).wrapping_add(x);
                let reference = match family {
                    "array-map" => {
                        seed + values
                            .iter()
                            .map(|x| 3 * x + seed)
                            .filter(|x| x % 5 != 0)
                            .sum::<i32>()
                    }
                    "array-push" => values.iter().rev().map(|x| 3 * x - seed).fold(seed, fold),
                    "array-sort" => {
                        for x in &mut values {
                            *x = *x * seed % 97;
                        }
                        values.sort_unstable();
                        values.into_iter().rev().fold(seed, fold)
                    }
                    "typed-arrays" => {
                        for i in 0..values.len() {
                            let mask = if i < 2 { 0 } else { 3 * values[i - 2] + seed };
                            values[i] = (values[i] ^ mask) & 255;
                        }
                        values.into_iter().fold(seed, fold)
                    }
                    _ => unreachable!(),
                };
                assert_eq!(results[i], reference, "{name}, seed {seed}");
            }
        }
    }
}

#[test]
fn changing_inputs_preserve_object_and_promise_results() {
    for (name, reference) in [
        ("objects-polymorphic", "32640*seed"),
        ("objects-dynamic", "21675+170*seed"),
        ("promise-all", "32640+256*seed"),
        ("promise-chain", "32640+seed"),
        ("deopt-types", "4096*seed"),
        ("deopt-shapes", "2048*(seed+1)+24"),
    ] {
        let source = fs::read_to_string(format!("benchmarks/fundamentals/{name}.js")).unwrap();
        let script = format!(
            r#"{}
        {source}
        values.reverse();
        (async()=>{{
          for (const seed of [9,0,7,1,9]) {{
            if(await run(seed)!==({reference})) throw Error("seed "+seed);
          }}
        }})();"#,
            include_str!("../fixtures.js")
        );
        let result = Command::new("node").args(["-e", &script]).output().unwrap();
        assert!(
            result.status.success(),
            "{name}: {}",
            String::from_utf8_lossy(&result.stderr)
        );
    }
}

#[test]
fn diagnostics_survive_report_round_trip() {
    let out = tempfile::tempdir().unwrap();
    let result = Command::new(env!("CARGO_BIN_EXE_jsbench"))
        .args([
            "run",
            "--engines",
            "node",
            "--samples",
            "1",
            "--filter",
            "deopt-types",
            "--out",
        ])
        .arg(out.path())
        .output()
        .unwrap();
    assert!(result.status.success(), "{:?}", result.stderr);
    let data: serde_json::Value =
        serde_json::from_slice(&fs::read(out.path().join("run.json")).unwrap()).unwrap();
    let m = &data["cases"]["fundamentals/deopt-types"]["node"];
    let d = &m["diagnostics"][0];
    assert_eq!(d["us"], m["samples_us"][0]);
    assert!(d["batch_count"].as_u64().unwrap() > 0);
    assert!(d["p99_us"].as_f64().unwrap() >= d["p95_us"].as_f64().unwrap());
    assert!(d["retained_bytes"].as_f64().unwrap() > 0.);
    let report = Command::new(env!("CARGO_BIN_EXE_jsbench"))
        .arg("report")
        .arg(out.path().join("run.json"))
        .output()
        .unwrap();
    assert!(report.status.success());
    assert_eq!(report.stdout, result.stdout);
}

#[test]
fn categories_share_weight_regardless_of_size() {
    let dir = tempfile::tempdir().unwrap();
    let path = dir.path().join("run.json");
    let fast = serde_json::json!({"node":{"samples_us":[2]},"bun":{"samples_us":[1]}});
    let data = serde_json::json!({
      "unix_seconds":1,"platform":"linux","cpu":"test","revision":"test","samples":1,
      "engines":{"node":{"version":"a","sha256":"a"},"bun":{"version":"b","sha256":"b"}},
      "cases":{
        "fundamentals/a":fast,"fundamentals/b":fast,
        "runtime/io":{"node":{"samples_us":[1]},"bun":{"samples_us":[2]}}
      }
    });
    fs::write(&path, data.to_string()).unwrap();
    let output = Command::new(env!("CARGO_BIN_EXE_jsbench"))
        .arg("report")
        .arg(path)
        .output()
        .unwrap();
    assert!(output.status.success());
    assert!(
        String::from_utf8(output.stdout)
            .unwrap()
            .contains("bun | b | 3/3 | 1.000×")
    );
}
