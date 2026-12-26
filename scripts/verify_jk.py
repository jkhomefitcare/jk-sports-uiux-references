#!/usr/bin/env python3
"""JK Home Fitcare production verification (stdlib only).

Checks, against BASE_URL (default https://www.jkhomefitcare.in):
  a) Unauthenticated requests to protected APIs return 401.
  b) CSP (script-src) allows *.clerk.accounts.dev and checkout.razorpay.com.
  c) Error responses are shaped {error:{code,message}} and never echo SQL,
     bound parameters, or sensitive fields (otp_hash, visit_token, terms_ip).
  d) Sensitive APIs send Cache-Control: no-store.

Exit code 0 = all pass, 1 = any failure. Read-only: the only POSTs send
invalid payloads that are rejected before any write.
"""
import json
import os
import sys
import urllib.error
import urllib.request

BASE = os.environ.get("BASE_URL", "https://www.jkhomefitcare.in").rstrip("/")
FAILURES = []


def check(name, ok, detail=""):
    status = "PASS" if ok else "FAIL"
    print(f"[{status}] {name}" + (f" — {detail}" if detail and not ok else ""))
    if not ok:
        FAILURES.append(name)


def request(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(
        BASE + path,
        data=data,
        method=method,
        headers={"Content-Type": "application/json", "User-Agent": "verify_jk/1.0"},
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as res:
            return res.status, dict(res.headers), res.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read().decode("utf-8", "replace")
    except Exception as e:  # network error
        return 0, {}, str(e)


LEAK_MARKERS = [
    "insert into", "select * from", "update bookings", "delete from",
    "otp_hash", "terms_ip", "visit_token", "$1", "parameter $",
    "syntax error", "at position",
]


def check_error_shape(name, status, body, expect_status=None):
    if expect_status is not None:
        check(f"{name}: HTTP {expect_status}", status == expect_status, f"got {status}: {body[:200]}")
    ok_shape = False
    try:
        payload = json.loads(body)
        err = payload.get("error") or {}
        ok_shape = isinstance(err.get("code"), str) and isinstance(err.get("message"), str)
    except Exception:
        ok_shape = False
    check(f"{name}: shaped error", ok_shape, body[:200])
    leaked = [m for m in LEAK_MARKERS if m in body.lower()]
    check(f"{name}: no SQL/PII leak", not leaked, f"markers={leaked} body={body[:200]}")


def main():
    print(f"Verifying {BASE}")

    # (b) CSP
    status, headers, _ = request("GET", "/")
    csp = headers.get("Content-Security-Policy", "")
    script_src = ""
    for part in csp.split(";"):
        part = part.strip()
        if part.startswith("script-src"):
            script_src = part
    check("CSP script-src allows *.clerk.accounts.dev", "*.clerk.accounts.dev" in script_src, script_src or csp[:200])
    check("CSP script-src allows checkout.razorpay.com", "checkout.razorpay.com" in script_src, script_src or csp[:200])

    # (a) unauthenticated 401s + (d) no-store
    for path in ["/api/admin/state", "/api/admin/services", "/api/trainer/state", "/api/customer/workouts"]:
        status, headers, body = request("GET", path)
        check(f"GET {path} unauthenticated -> 401", status == 401, f"got {status}: {body[:160]}")
        check(f"GET {path} Cache-Control no-store", "no-store" in headers.get("Cache-Control", ""), headers.get("Cache-Control", ""))

    # (c) error shaping — validation errors must be shaped and leak-free
    status, _, body = request("GET", "/api/bookings?phone=123")
    check_error_shape("GET /api/bookings?phone=123", status, body, expect_status=400)

    status, _, body = request("POST", "/api/bookings", {})
    check_error_shape("POST /api/bookings {} (invalid)", status, body, expect_status=400)

    status, _, body = request("POST", "/api/payments/verify", {"orderId": "x", "paymentId": "y", "signature": "z"})
    # 400 (bad signature / payload) is expected; never 500-with-leak or HTML.
    check_error_shape("POST /api/payments/verify (bad sig)", status, body, expect_status=400)

    print()
    if FAILURES:
        print(f"FAILED ({len(FAILURES)}): {', '.join(FAILURES)}")
        return 1
    print("ALL CHECKS PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
