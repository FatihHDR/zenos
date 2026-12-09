"""Tests for the offline-readiness guard used by the Code Ocean run script.

The guard exists because a Reproducible Run has no network: a model cache that is
present but incomplete is the dangerous case, since the loader would silently
download the missing shard. These tests pin that behaviour with synthetic caches.
"""

import pytest

from evaluation.offline import (
    check_model,
    check_models,
    missing_reports,
    require_offline_ready,
)

REPO = "BAAI/bge-m3"


def _make_repo(cache_root, repo=REPO, *, revision="abc123", weights=("pytorch_model.bin",)):
    """Create a fake HF cache entry: <cache>/hub/models--org--name/snapshots/<rev>/."""
    snapshot = cache_root / "hub" / ("models--" + repo.replace("/", "--")) / "snapshots" / revision
    snapshot.mkdir(parents=True, exist_ok=True)
    for name in weights:
        (snapshot / name).write_bytes(b"x" * 1024)
    return snapshot


def test_complete_cache_is_ok(tmp_path):
    _make_repo(tmp_path)
    result = check_model(REPO, tmp_path)
    assert result.ok is True
    assert "1 weight file" in result.detail


def test_missing_cache_directory_is_reported(tmp_path):
    result = check_model(REPO, tmp_path)
    assert result.ok is False
    assert "no cache directory" in result.detail


def test_repo_without_snapshots_is_reported(tmp_path):
    (tmp_path / "hub" / "models--BAAI--bge-m3").mkdir(parents=True)
    result = check_model(REPO, tmp_path)
    assert result.ok is False
    assert "no snapshot" in result.detail


def test_snapshot_without_weights_is_reported(tmp_path):
    """A snapshot holding only config files would still trigger a download."""
    _make_repo(tmp_path, weights=())
    (next((tmp_path / "hub").rglob("snapshots")) / "abc123" / "config.json").write_text("{}")

    result = check_model(REPO, tmp_path)
    assert result.ok is False
    assert "no ('.bin', '.safetensors') weights" in result.detail


@pytest.mark.parametrize("filename", ["model.safetensors", "pytorch_model.bin"])
def test_either_weight_format_counts_as_present(tmp_path, filename):
    _make_repo(tmp_path, weights=(filename,))
    assert check_model(REPO, tmp_path).ok is True


def test_require_offline_ready_lists_every_missing_repo(tmp_path):
    _make_repo(tmp_path, REPO)
    with pytest.raises(RuntimeError) as excinfo:
        require_offline_ready([REPO, "BAAI/bge-reranker-v2-m3"], cache_root=tmp_path)

    message = str(excinfo.value)
    assert "BAAI/bge-reranker-v2-m3" in message
    assert "postInstall" in message
    assert REPO not in message


def test_require_offline_ready_passes_when_all_cached(tmp_path):
    _make_repo(tmp_path, REPO)
    _make_repo(tmp_path, "BAAI/bge-reranker-v2-m3", weights=("model.safetensors",))
    require_offline_ready([REPO, "BAAI/bge-reranker-v2-m3"], cache_root=tmp_path)


def test_check_models_and_missing_reports_agree(tmp_path):
    _make_repo(tmp_path, REPO)
    checks = check_models([REPO, "BAAI/bge-reranker-v2-m3"], cache_root=tmp_path)
    assert len(checks) == 2
    assert [c.repo for c in missing_reports(checks)] == ["BAAI/bge-reranker-v2-m3"]
