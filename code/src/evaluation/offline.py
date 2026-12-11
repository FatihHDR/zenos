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
    """Verify ``repo`` can be loaded *by name* with the network switched off.

    Two failures are possible and only the second is obvious. A repo directory
    that holds no weights is the dangerous case: the loader finds the snapshot,
    then silently downloads the missing shard. The subtler one is a snapshot
    without a ``refs/main`` entry — ``from_pretrained("BAAI/bge-m3")`` resolves
    the name through that ref, so a cache written by a pinned-commit
    ``snapshot_download`` is invisible to it even though the weights sit on disk.
    """
    directory = _repo_dir(cache_root, repo)
    if not directory.is_dir():
        return ModelCheck(repo, False, f"no cache directory at {directory}")

    ref = directory / "refs" / "main"
    if not ref.is_file():
        return ModelCheck(
            repo,
            False,
            f"no refs/main in {directory}; the name cannot be resolved offline",
        )

    revision = ref.read_text(encoding="utf-8").strip()
    snapshot = directory / "snapshots" / revision
    if not snapshot.is_dir():
        return ModelCheck(repo, False, f"refs/main points at missing snapshot {revision}")

    weights = [p for p in snapshot.rglob("*") if p.suffix in WEIGHT_SUFFIXES and p.is_file()]
    if not weights:
        return ModelCheck(repo, False, f"snapshot {snapshot} contains no {WEIGHT_SUFFIXES} weights")

    total = sum(p.stat().st_size for p in weights) / 2**30
    return ModelCheck(repo, True, f"{len(weights)} weight file(s), {total:.2f} GiB")


def check_models(repos: Iterable[str], cache_root: Optional[Path] = None) -> List[ModelCheck]:
    """Check every repo; ``cache_root`` defaults to ``$HF_HOME`` or the HF default."""
    root = Path(cache_root or os.environ.get("HF_HOME") or Path.home() / ".cache" / "huggingface")
    return [check_model(repo, root) for repo in repos]


def missing_reports(checks: Iterable[ModelCheck]) -> List[ModelCheck]:
    return [check for check in checks if not check.ok]


def _cache_dir(explicit: Optional[Path], env_var: str, default: str) -> Path:
    """Resolve a cache directory the way the library itself does.

    Explicit argument first, then the environment variable, then the library's
    own default. Mirroring the default matters: locally the caches land in
    ``tempfile.gettempdir()`` and a guard that only honoured the env var would
    report a false failure on a machine where the cache is perfectly warm.
    """
    if explicit is not None:
        return Path(explicit)
    from_env = os.environ.get(env_var) or None
    if from_env:
        return Path(from_env)
    import tempfile

    return Path(tempfile.gettempdir()) / default


def check_tiktoken(cache_dir: Optional[Path] = None) -> ModelCheck:
    """Verify the cl100k_base BPE file is cached.

    ``TokenChunker`` calls ``tiktoken.get_encoding("cl100k_base")``, which
    downloads the BPE file from ``openaipublic.blob.core.windows.net`` on first
    use unless it is already cached. tiktoken reads ``$TIKTOKEN_CACHE_DIR``,
    then ``$DATA_GYM_CACHE_DIR``, then a temp directory — the temp fallback does
    not survive an image rebuild, which is why the capsule pins it to /opt.
    """
    if cache_dir is None and not os.environ.get("TIKTOKEN_CACHE_DIR"):
        # Honour tiktoken's other env var before falling back to the temp dir.
        fallback = os.environ.get("DATA_GYM_CACHE_DIR") or None
        if fallback:
            cache_dir = Path(fallback)

    directory = _cache_dir(cache_dir, "TIKTOKEN_CACHE_DIR", "data-gym-cache")
    if not directory.is_dir():
        return ModelCheck("tiktoken", False, f"no cache directory at {directory}")
    entries = [p for p in directory.iterdir() if p.is_file() and p.stat().st_size > 0]
    if not entries:
        return ModelCheck("tiktoken", False, f"{directory} is empty")
    return ModelCheck("tiktoken", True, f"{len(entries)} cache file(s) in {directory}")


def check_fastembed(cache_dir: Optional[Path] = None) -> ModelCheck:
    """Verify the FastEmbed ONNX models used by the test suite are cached.

    ``BGEM3EmbeddingExtractor`` falls back to FastEmbed when FlagEmbedding fails
    to load, and FastEmbed has no ``bge-m3`` — it substitutes
    ``BAAI/bge-large-en-v1.5`` plus ``Qdrant/bm25``. Those are what the tests
    exercise, so they must be present for the suite to run offline.

    ``bm25`` needs its own check. FastEmbed 0.8 declares ``model_file='mock.file'``
    for that model, a file its repo does not contain, so the Hugging Face offline
    path can never validate — it falls through to the GCS path, which wants the
    model unpacked in a flat ``<cache>/bm25`` directory. A ``models--Qdrant--bm25``
    snapshot alone therefore looks fine and still fails to load.
    """
    directory = _cache_dir(cache_dir, "FASTEMBED_CACHE_PATH", "fastembed_cache")
    if not directory.is_dir():
        return ModelCheck("fastembed", False, f"no cache directory at {directory}")

    dense = directory / "models--BAAI--bge-large-en-v1.5"
    if not (dense / "snapshots").is_dir() or not any((dense / "snapshots").rglob("*.onnx")):
        return ModelCheck("fastembed", False, f"no bge-large-en-v1.5 onnx model under {dense}")

    sparse = directory / "bm25"
    if not sparse.is_dir() or not any(sparse.iterdir()):
        return ModelCheck(
            "fastembed",
            False,
            f"no flat {sparse} directory (FastEmbed's only offline route for bm25)",
        )

    return ModelCheck("fastembed", True, f"dense + sparse cached in {directory}")


def require_offline_ready(repos: Iterable[str], cache_root: Optional[Path] = None) -> None:
    """Raise ``RuntimeError`` listing every artefact that is not fully cached."""
    checks = check_models(repos, cache_root)
    checks += [check_tiktoken(), check_fastembed()]
    missing = missing_reports(checks)
    if missing:
        listing = "\n".join(f"  - {c.repo}: {c.detail}" for c in missing)
        raise RuntimeError(
            "Offline artefacts are not fully cached, so the run would need "
            f"network access:\n{listing}\n"
            "Bake them into the image with the postInstall script."
        )
