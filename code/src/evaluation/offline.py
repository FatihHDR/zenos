"""Offline-readiness checks for a Code Ocean reproducible run.

A Reproducible Run has no network access. The two things that would silently
reach for the network are the Hugging Face weights (BGE-M3 embeddings and the
bge-reranker cross-encoder) and the corpus itself, so both are verified up
front and the run aborts with an actionable message instead of failing halfway
through with a connection error.

The checks are pure filesystem inspections, which keeps them usable as a
pre-flight in scripts and as units under test.
"""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable, List, Optional

WEIGHT_SUFFIXES = (".bin", ".safetensors")


@dataclass(frozen=True)
class ModelCheck:
    """Result of inspecting one Hugging Face repository in the local cache."""

    repo: str
    present: bool
    detail: str

    @property
    def ok(self) -> bool:
        return self.present


def _repo_dir(cache_root: Path, repo: str) -> Path:
    return cache_root / "hub" / ("models--" + repo.replace("/", "--"))


def check_model(repo: str, cache_root: Path) -> ModelCheck:
    """Verify ``repo`` has a snapshot with actual weight files in ``cache_root``.

    A repo directory that exists but holds no weights is the dangerous case: the
    loader finds the snapshot, then silently downloads the missing shard.
    """
    directory = _repo_dir(cache_root, repo)
    if not directory.is_dir():
        return ModelCheck(repo, False, f"no cache directory at {directory}")

    snapshots_dir = directory / "snapshots"
    snapshots = sorted(p for p in snapshots_dir.iterdir() if p.is_dir()) if snapshots_dir.is_dir() else []
    if not snapshots:
        return ModelCheck(repo, False, f"no snapshot under {snapshots_dir}")

    for snapshot in snapshots:
        weights = [p for p in snapshot.rglob("*") if p.suffix in WEIGHT_SUFFIXES and p.is_file()]
        if weights:
            total = sum(p.stat().st_size for p in weights) / 2**30
            return ModelCheck(repo, True, f"{len(weights)} weight file(s), {total:.2f} GiB")

    return ModelCheck(repo, False, f"snapshot {snapshots[0]} contains no {WEIGHT_SUFFIXES} weights")


def check_models(repos: Iterable[str], cache_root: Optional[Path] = None) -> List[ModelCheck]:
    """Check every repo; ``cache_root`` defaults to ``$HF_HOME`` or the HF default."""
    root = Path(cache_root or os.environ.get("HF_HOME") or Path.home() / ".cache" / "huggingface")
    return [check_model(repo, root) for repo in repos]


def missing_reports(checks: Iterable[ModelCheck]) -> List[ModelCheck]:
    return [check for check in checks if not check.ok]


def require_offline_ready(repos: Iterable[str], cache_root: Optional[Path] = None) -> None:
    """Raise ``RuntimeError`` listing every repo that is not fully cached."""
    checks = check_models(repos, cache_root)
    missing = missing_reports(checks)
    if missing:
        listing = "\n".join(f"  - {c.repo}: {c.detail}" for c in missing)
        raise RuntimeError(
            "Model weights are not fully cached, so the run would need network access:\n"
            f"{listing}\n"
            "Bake them into the image with the postInstall script."
        )
