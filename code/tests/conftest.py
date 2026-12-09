"""Pytest configuration and fixtures for the Zenos test suite."""

import sys
from pathlib import Path

CODE_ROOT = Path(__file__).parent.parent
SRC_DIR = CODE_ROOT / "src"
EVAL_DIR = CODE_ROOT.parent / "data" / "eval"

# Make `src/` importable during tests without installing the package
sys.path.insert(0, str(SRC_DIR))
# Make the evaluation dataset builder importable too
sys.path.insert(0, str(EVAL_DIR))
