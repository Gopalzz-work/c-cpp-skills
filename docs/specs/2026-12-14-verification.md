# Local verification CLI

Goal: provide one offline command for trusted CMake projects and Arduino sketches. Keep the agent's report short.
Non-goals: tool installation, uploading, CI, formal certification, running untrusted builds or changing release settings.

1. A native C11 CLI runs without JavaScript or third-party libraries. Bound inputs, storage, loops and child waits. Separate Windows and POSIX code. Use Power of Ten and CERT rules for design and tests. Keep the interactive installer separate. Give each run its own logs and JSON report.
2. Prove host builds, nonempty CTest suites, lint and optional format checks. Fail closed on missing required checks.
3. Use separate host trees for ASan + UBSan, TSan, coverage and bounded fuzzing. Show measurements and enforce configured thresholds.
4. Compile each configured board without upload. Check flash and static RAM limits. Do not infer hardware behavior.
5. Preserve existing files. Only the interactive installer can offer configuration templates. Keep project instructions short and portable.

6. Measure improvement rather than asserting a multiplier. Use a separate comparison of baseline and candidate latency, peak memory and output digests. Require equal work. A 100x target is a threshold, not a guarantee. Stress the actual CLI parser under sanitizers.

Test locally on Windows and Linux where available. No external publication in this change.
