"""Check the committed BigInt outputs with Python's arbitrary-precision integers."""

import json
import math
import re
from pathlib import Path

CASES = Path(__file__).resolve().parents[1] / "benchmarks" / "fundamentals"
VALUES = [(73 * i + 19) % 256 for i in range(256)]
MOD = 1_000_000_007


def reference(case, seed):
    x = seed
    if case in ("bigint", "bigint-runtime"):
        a, b, m, n = 31, 7, MOD, 64
        if case == "bigint-runtime":
            v = VALUES[seed - 1]
            a, b = 2 * v + 1, VALUES[seed + 3]
            m, n = MOD + VALUES[seed + 7], 32 + v % 64
        # Evaluate the geometric series directly, without modular inverses.
        power = a**n
        return (x * power + b * ((power - 1) // (a - 1))) % m
    if case == "bigint-gcd":
        total = 0
        for i in range(seed - 1, 32, 4):
            a = (VALUES[i] + 1) * MOD + i
            b = (i + 1) * 982451653 + VALUES[i + 32]
            total = 31 * total + math.gcd(a, b)
        return total % MOD
    if case.startswith("bigint-wide-"):
        base = 2 ** int(case.split("-")[-1])
        factor = (base - 1) // 7 + base // 2
        x = base - 1 - seed
        for _ in range(32):
            high, low = divmod(x * factor, base)
            x = high ^ low
        return x % MOD
    if case == "bigint-signed":
        x = -seed
        total = 0
        for _ in range(64):
            # JavaScript truncates division toward zero and preserves dividend sign.
            y = -37 * x - 11
            x = abs(y) % MOD * (-1 if y < 0 else 1)
            total += abs(x) // 13 * (1 if x < 0 else -1)
        return total
    for _ in range(64):
        if case == "bigint-nonlinear":
            x = (pow(x, 2, MOD) + 17) % MOD
        elif case == "bigint-bitwise":
            x ^= x // 2**17
            x = x * (2654435761 + 128) % 2**64
        else:
            raise ValueError(case)
    return x % MOD


if __name__ == "__main__":
    for case in (
        "bigint",
        "bigint-runtime",
        "bigint-nonlinear",
        "bigint-signed",
        "bigint-bitwise",
        "bigint-gcd",
        "bigint-wide-128",
        "bigint-wide-256",
        "bigint-wide-1024",
    ):
        path = CASES / f"{case}.js"
        match = re.search(r"const\s+expected\s*=\s*(\[[^\]]+\])", path.read_text())
        if not match:
            raise SystemExit(f"{path.name} has no expected output array")
        expected = json.loads(match[1])
        actual = [reference(case, seed) for seed in range(1, 5)]
        if actual != expected:
            raise SystemExit(f"{path.name} expected {expected}, reference gave {actual}")
        print(path.name, actual)
