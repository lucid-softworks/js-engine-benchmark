# Comparing scores across the suite change

The same run can have two scores. With one vote per workload, the
[December 18 run at 12:45 UTC](https://lucid-softworks.github.io/js-engine-benchmark/run-1797597940.json)
gives 41 votes to fundamentals and six to applications. Equal category
weighting gives each of these groups half the weight. Startup remains
separate. Once the runtime group has shared results each group gets a third.

For example, Lumen moves from 0.697× to 0.531× on the same samples.
The change comes entirely from weighting. To reproduce the earlier figure,
select **Equal weight per workload** in Trends. To compare runs before and
after adding workloads, select **Fixed suite**. This uses the same set of
workload names in every displayed run. Changes to code, timing probes or
hardware can still affect the results.

| Before | After |
| --- | --- |
| ![Desktop with per-workload scoring](before-1280-light.png) | ![Desktop with category scoring](after-1280-light.png) |
| ![Mobile with per-workload scoring](before-390-dark.png) | ![Mobile with category scoring](after-390-dark.png) |
