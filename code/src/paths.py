"""Filesystem layout, resolved once so the same relative paths work everywhere.

The repository is laid out as ``code/`` and ``data/`` siblings::

    zenos/
      code/     src/ scripts/ tests/ ...
      data/     sample_docs/ eval/ raw/
      results/

A Code Ocean capsule has exactly the same shape from the code's point of view:
the working directory is ``/code`` and the data and results panes are mounted at
``/data`` and ``/results``. Because both layouts put ``data`` one level *above*
the code root, resolving every path upward from ``code/`` keeps a single set of
relative paths valid locally and in the capsule — no environment branching.

Do not import :mod:`config` here; this module stays dependency-free so scripts
can import it before the rest of the package is on ``sys.path``.
"""

from pathlib import Path

CODE_ROOT = Path(__file__).resolve().parent.parent
PROJECT_ROOT = CODE_ROOT.parent

DATA_DIR = PROJECT_ROOT / "data"
SAMPLE_DOCS_DIR = DATA_DIR / "sample_docs"
RAW_DATA_DIR = DATA_DIR / "raw"
EVAL_DIR = DATA_DIR / "eval"
RESULTS_DIR = PROJECT_ROOT / "results"
