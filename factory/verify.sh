#!/bin/bash
# verify.sh — cumulative binary-truth gate.
#
#   ./verify.sh          # everything, including tests
#   ./verify.sh --quick  # skips tests — pre-commit edit loop
#
# Every gate prints what it did not prove; the footer collects the rest.
set -u
cd "$(dirname "$0")" || exit 1

QUICK=0
[ "${1:-}" = "--quick" ] && QUICK=1

echo "========================================"
echo " PROJECT_NAME verify.sh — cumulative"
echo "========================================"
echo

PASS=1

# Add project-specific gates here (vet, build, test, lint, etc.)

# Per-subsystem gates (when they exist).
for gate in */verify_*.sh; do
  [ -f "$gate" ] || continue
  name=$(basename "$gate" .sh)
  echo "=== $name ==="
  bash "$gate" && echo "  ok    $name" || { echo "  FAIL  $name"; PASS=0; }
  echo
done

echo "========================================"
echo "NOT PROVEN by this run: [list what this gate does not test]."
if [ "$PASS" -eq 1 ]; then
  [ "$QUICK" -eq 1 ] && echo "ALL GATES PASSED (quick — tests not run)" || echo "ALL GATES PASSED"
else
  echo "SOME GATES FAILED"
  exit 1
fi
