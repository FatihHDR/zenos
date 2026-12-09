#!/usr/bin/env bash
# Code Ocean driver script (the capsule's "File to Run").
#
# Runs the measured part of Zenos end to end without network access:
#   1. guard the baked-in model weights (a silent Hugging Face download would
#      break reproducibility, so fail loudly instead)
#   2. ingest the corpus into an embedded Qdrant under /scratch
#   3. run the four PRD retrieval scenarios and write raw JSON to /results
#   4. run the test suite
#
# Generation metrics are deliberately *not* re-run here: they call an external
# LLM endpoint, which a reproducible run cannot reach. The recorded
# results/generation-*.json are the published artefacts instead.
#
# Both layouts resolve identically: the working directory is code/ locally and
# /code in a capsule, and the corpus is always one level up (data/ resp. /data).
set -euo pipefail

cd "$(dirname "$0")"
CODE_ROOT="$(pwd)"

export HF_HOME="${HF_HOME:-/opt/models}"
export HF_HUB_OFFLINE=1
export TRANSFORMERS_OFFLINE=1
export QDRANT_LOCAL_PATH="${QDRANT_LOCAL_PATH:-/scratch/qdrant}"
export RERANK_PROVIDER="${RERANK_PROVIDER:-local}"
export RETRIEVAL_CANDIDATES=25
export RERANK_TOP_N=5
export TOKENIZERS_PARALLELISM=false
# Both caches default to a temp directory, which does not survive the image
# build. In a capsule the postInstall script fills /opt, so point at those copies
# when they exist. Locally they are absent, and leaving the variables unset lets
# each library use its own default rather than failing the preflight.
if [[ -z "${TIKTOKEN_CACHE_DIR:-}" && -d /opt/tiktoken ]]; then
    export TIKTOKEN_CACHE_DIR=/opt/tiktoken
fi
if [[ -z "${FASTEMBED_CACHE_PATH:-}" && -d /opt/fastembed ]]; then
    export FASTEMBED_CACHE_PATH=/opt/fastembed
fi

RESULTS_OUT="${RESULTS_OUT:-../results/capsule}"
SCENARIOS="${CAPSULE_SCENARIOS:-1,2,3,4}"
PYTHON="${PYTHON:-python}"

echo "== Zenos capsule run =="
echo "code root : ${CODE_ROOT}"
echo "parent    : $(cd .. && pwd)"
echo "results   : ${RESULTS_OUT}"
echo "HF_HOME   : ${HF_HOME}"
echo "scenarios : ${SCENARIOS}"
echo

PYTHONPATH="${CODE_ROOT}/src" "${PYTHON}" - <<'PY'
import os
import sys
from pathlib import Path

from paths import SAMPLE_DOCS_DIR
from evaluation.offline import check_fastembed, check_models, check_tiktoken, missing_reports

REPOS = ["BAAI/bge-m3", "BAAI/bge-reranker-v2-m3"]
cache_root = Path(os.environ.get("HF_HOME", "/opt/models"))
print(f"cache root: {cache_root} (exists={cache_root.is_dir()})")

checks = check_models(REPOS) + [check_tiktoken(), check_fastembed()]
for check in checks:
    print(f"offline : {check.repo} -> {'ok' if check.ok else 'MISSING'} ({check.detail})")

missing = missing_reports(checks)
if missing:
    hub = cache_root / "hub"
    present = sorted(p.name for p in hub.iterdir()) if hub.is_dir() else []
    sys.exit(
        "\nOffline artefacts are incomplete, so the run would need network access.\n"
        f"Missing   : {', '.join(c.repo for c in missing)}\n"
        f"Looked in : {hub}\n"
        f"Repos there: {present or 'nothing'}\n"
        f"tiktoken  : {os.environ.get('TIKTOKEN_CACHE_DIR', '(unset)')}\n"
        f"fastembed : {os.environ.get('FASTEMBED_CACHE_PATH', '(unset)')}\n"
        "\nFix: Environment Editor -> Post-Install Script must contain code/postInstall,\n"
        "then rebuild the environment. Verify the build log ends with\n"
        "  postInstall: all offline artefacts present\n"
        "The environment is cached until its Dockerfile or packages change, so adding\n"
        "the script alone may not trigger a rebuild."
    )
if not SAMPLE_DOCS_DIR.is_dir():
    sys.exit(f"Corpus directory not found: {SAMPLE_DOCS_DIR}")
print(f"corpus  : ok ({SAMPLE_DOCS_DIR})")
PY

rm -rf "${QDRANT_LOCAL_PATH}"
mkdir -p "${QDRANT_LOCAL_PATH}" "${RESULTS_OUT}"

echo
echo "== 1/3 ingest corpus =="
"${PYTHON}" scripts/setup_db.py --recreate
"${PYTHON}" scripts/ingest.py --recreate

echo
echo "== 2/3 retrieval scenarios =="
IFS=',' read -r -a scenario_ids <<< "${SCENARIOS}"
for sid in "${scenario_ids[@]}"; do
    "${PYTHON}" scripts/evaluate_scenarios.py \
        --scenarios "${sid}" \
        --out "${RESULTS_OUT}/scenarios-${sid}.json"
done

if [[ "${CAPSULE_SKIP_TESTS:-0}" == "1" ]]; then
    echo
    echo "== 3/3 tests: skipped (CAPSULE_SKIP_TESTS=1) =="
else
    echo
    echo "== 3/3 test suite =="
    "${PYTHON}" -m pytest -q
fi

echo
echo "== done: artefacts in ${RESULTS_OUT} =="
ls -1 "${RESULTS_OUT}"
