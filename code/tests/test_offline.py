"""Tests for the offline-readiness guard used by the Code Ocean run script.

The guard exists because a Reproducible Run has no network: a model cache that is
present but incomplete is the dangerous case, since the loader would silently
download the missing shard. These tests pin that behaviour with synthetic caches.

The contract with `code/postInstall` is also pinned here: the paths it downloads
to are exactly the ones the guard inspects, so the two cannot drift apart.
"""

import re
from pathlib import Path

import pytest

from evaluation.offline import (
    check_fastembed,
    check_tiktoken,
    check_model,
    check_models,
    missing_reports,
    require_offline_ready,
)

REPO = "BAAI/bge-m3"
CODE_ROOT = Path(__file__).resolve().parents[1]
POST_INSTALL = CODE_ROOT / "postInstall"
RUN_SCRIPT = CODE_ROOT / "run.sh"


def _make_repo(cache_root, repo=REPO, *, revision="abc123", weights=("pytorch_model.bin",), ref=True):
    """Create a fake HF cache entry: <cache>/hub/models--org--name/{refs,snapshots}."""
    directory = cache_root / "hub" / ("models--" + repo.replace("/", "--"))
    snapshot = directory / "snapshots" / revision
    snapshot.mkdir(parents=True, exist_ok=True)
    for name in weights:
        (snapshot / name).write_bytes(b"x" * 1024)
    if ref:
        (directory / "refs").mkdir(parents=True, exist_ok=True)
        (directory / "refs" / "main").write_text(revision)
    return snapshot


def _make_fastembed(cache_dir, *, dense=True, flat_sparse=True):
    """Mirror the layout FastEmbed needs offline: a dense snapshot plus a flat bm25."""
    if dense:
        snap = cache_dir / "models--BAAI--bge-large-en-v1.5" / "snapshots" / "rev1"
        snap.mkdir(parents=True, exist_ok=True)
        (snap / "model.onnx").write_bytes(b"onnx")
    if flat_sparse:
        (cache_dir / "bm25").mkdir(parents=True, exist_ok=True)
        (cache_dir / "bm25" / "config.json").write_text("{}")


def test_complete_cache_is_ok(tmp_path):
    _make_repo(tmp_path)
    result = check_model(REPO, tmp_path)
    assert result.ok is True
    assert "1 weight file" in result.detail


def test_missing_cache_directory_is_reported(tmp_path):
    result = check_model(REPO, tmp_path)
    assert result.ok is False
    assert "no cache directory" in result.detail


def test_snapshot_without_refs_main_cannot_be_resolved_by_name(tmp_path):
    """A pinned snapshot_download writes snapshots/<sha> but no refs/main.

    The weights are on disk, so a naive check passes, but from_pretrained() asks
    for the model by name and resolves it through refs/main — offline that fails.
    This was a real capsule failure.
    """
    _make_repo(tmp_path, ref=False)
    result = check_model(REPO, tmp_path)
    assert result.ok is False
    assert "no refs/main" in result.detail


def test_refs_main_pointing_at_a_missing_snapshot_is_reported(tmp_path):
    _make_repo(tmp_path, revision="abc123")
    ref = tmp_path / "hub" / "models--BAAI--bge-m3" / "refs" / "main"
    ref.write_text("deadbeef")

    result = check_model(REPO, tmp_path)
    assert result.ok is False
    assert "missing snapshot" in result.detail


def test_snapshot_without_weights_is_reported(tmp_path):
    """A snapshot holding only config files would still trigger a download."""
    _make_repo(tmp_path, weights=())
    (next((tmp_path / "hub").rglob("snapshots")) / "abc123" / "config.json").write_text("{}")

    result = check_model(REPO, tmp_path)
    assert result.ok is False
    assert "contains no" in result.detail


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


def test_require_offline_ready_passes_when_all_cached(tmp_path, monkeypatch):
    """All four artefacts must be present; the two cache-dir ones come from env."""
    _make_repo(tmp_path, REPO)
    _make_repo(tmp_path, "BAAI/bge-reranker-v2-m3", weights=("model.safetensors",))

    tiktoken_dir = tmp_path / "tiktoken"
    tiktoken_dir.mkdir()
    (tiktoken_dir / "9b5ad71b2ce5302211f9c61530b329a4922fc6a4").write_bytes(b"bpe")

    fastembed_dir = tmp_path / "fastembed"
    _make_fastembed(fastembed_dir)

    monkeypatch.setenv("TIKTOKEN_CACHE_DIR", str(tiktoken_dir))
    monkeypatch.setenv("FASTEMBED_CACHE_PATH", str(fastembed_dir))

    require_offline_ready([REPO, "BAAI/bge-reranker-v2-m3"], cache_root=tmp_path)


def test_check_models_and_missing_reports_agree(tmp_path):
    _make_repo(tmp_path, REPO)
    checks = check_models([REPO, "BAAI/bge-reranker-v2-m3"], cache_root=tmp_path)
    assert len(checks) == 2
    assert [c.repo for c in missing_reports(checks)] == ["BAAI/bge-reranker-v2-m3"]


def test_post_install_uses_hf_home_and_hub_cache():
    """The build must write where the guard reads: $HF_HOME/hub."""
    text = POST_INSTALL.read_text(encoding="utf-8")
    assert "MODELS=/opt/models" in text
    assert 'HF_HOME="${MODELS}"' in text
    assert 'HUB_CACHE="${MODELS}/hub"' in text


def test_post_install_does_not_use_removed_cli_command():
    """`huggingface-cli` was renamed to `hf` in huggingface_hub 1.0.

    Depending on what pip resolves, the old command is absent, so the build would
    fail and the weights would silently never land. The Python API is stable.
    """
    text = POST_INSTALL.read_text(encoding="utf-8")
    code = "\n".join(
        line for line in text.splitlines() if not line.lstrip().startswith("#")
    )
    assert "huggingface-cli" not in code
    assert "snapshot_download" in code


def test_post_install_pins_both_models_by_commit():
    """Floating `main` would let two builds of the same capsule differ."""
    text = POST_INSTALL.read_text(encoding="utf-8")
    pins = dict(re.findall(r'"(BAAI/[\w.-]+)":\s*"([0-9a-f]{40})"', text))
    assert set(pins) == {"BAAI/bge-m3", "BAAI/bge-reranker-v2-m3"}
    for repo, sha in pins.items():
        assert len(sha) == 40, repo


def test_post_install_writes_refs_main_for_pinned_snapshots():
    """A pinned sha leaves no refs/main, and offline name lookup needs it.

    Without this the build stores the weights and every run still fails with
    "couldn't find them in the cached files".
    """
    text = POST_INSTALL.read_text(encoding="utf-8")
    assert '"refs" / "main"' in text
    assert "ref.write_text(revision)" in text


def test_post_install_materialises_the_flat_bm25_directory():
    """FastEmbed can only load bm25 offline from a flat <cache>/bm25."""
    text = POST_INSTALL.read_text(encoding="utf-8")
    assert 'CACHE / "bm25"' in text
    assert "shutil.copy2" in text


def test_post_install_verifies_by_loading_not_by_listing():
    """A filesystem check passed while the run could not load the models."""
    text = POST_INSTALL.read_text(encoding="utf-8")
    assert "AutoTokenizer.from_pretrained(repo)" in text
    assert "SparseTextEmbedding(model_name=\"Qdrant/bm25\")" in text


def test_post_install_verifies_the_same_repos_the_run_checks():
    """The build-time check and the run-time guard must cover the same models."""
    install_text = POST_INSTALL.read_text(encoding="utf-8")
    run_text = RUN_SCRIPT.read_text(encoding="utf-8")
    for repo in ("BAAI/bge-m3", "BAAI/bge-reranker-v2-m3"):
        assert repo in install_text, repo
        assert repo in run_text, repo


def test_run_script_does_not_build_a_doubled_data_path():
    """`$(cd .. && pwd)/data` yields `//data` from /code — the bug this pins."""
    text = RUN_SCRIPT.read_text(encoding="utf-8")
    assert "$(cd .. && pwd)/data" not in text


def test_check_tiktoken_flags_missing_dir(tmp_path):
    """An explicit path that does not exist must fail, not fall back."""
    assert check_tiktoken(tmp_path / "nope").ok is False


def test_check_tiktoken_uses_temp_default_when_unset(tmp_path, monkeypatch):
    """With no env var, tiktoken reads a temp dir — the check must mirror that.

    Reporting failure here would be a false alarm on a machine with a warm cache.
    """
    monkeypatch.delenv("TIKTOKEN_CACHE_DIR", raising=False)
    monkeypatch.delenv("DATA_GYM_CACHE_DIR", raising=False)
    monkeypatch.setattr("tempfile.gettempdir", lambda: str(tmp_path))
    (tmp_path / "data-gym-cache").mkdir()
    (tmp_path / "data-gym-cache" / "abc").write_bytes(b"bpe")

    result = check_tiktoken()
    assert result.ok is True
    assert "data-gym-cache" in result.detail


def test_check_tiktoken_flags_empty_dir(tmp_path):
    (tmp_path).mkdir(exist_ok=True)
    result = check_tiktoken(tmp_path)
    assert result.ok is False
    assert "empty" in result.detail


def test_check_tiktoken_accepts_populated_dir(tmp_path):
    (tmp_path / "9b5ad71b2ce5302211f9c61530b329a4922fc6a4").write_bytes(b"bpe")
    assert check_tiktoken(tmp_path).ok is True


def test_check_fastembed_requires_the_dense_model(tmp_path):
    _make_fastembed(tmp_path, dense=False)
    result = check_fastembed(tmp_path)
    assert result.ok is False
    assert "bge-large-en-v1.5" in result.detail


def test_check_fastembed_requires_the_flat_bm25_directory(tmp_path):
    """A models--Qdrant--bm25 snapshot is not enough.

    FastEmbed 0.8 declares model_file='mock.file' for bm25, so its HF offline
    path can never validate and it falls through to the GCS path, which reads a
    flat <cache>/bm25 directory. Without it the run fails at ingest.
    """
    _make_fastembed(tmp_path, flat_sparse=False)
    (tmp_path / "models--Qdrant--bm25" / "snapshots" / "rev1").mkdir(parents=True)
    result = check_fastembed(tmp_path)
    assert result.ok is False
    assert "flat" in result.detail


def test_check_fastembed_accepts_the_offline_layout(tmp_path):
    _make_fastembed(tmp_path)
    assert check_fastembed(tmp_path).ok is True


def test_check_fastembed_requires_onnx_payload_not_just_a_directory(tmp_path):
    """An empty model directory still makes the loader reach for the network."""
    (tmp_path / "models--qdrant--bge-large-en-v1.5-onnx").mkdir()
    (tmp_path / "models--Qdrant--bm25").mkdir()
    result = check_fastembed(tmp_path)
    assert result.ok is False
    assert "onnx" in result.detail


def test_post_install_mirrors_fastembed_under_baai_name():
    """The environment checker keys off the model name, FastEmbed off the repo."""
    text = POST_INSTALL.read_text(encoding="utf-8")
    assert "models--Qdrant--bge-large-en-v1.5-onnx" in text
    assert "models--BAAI--bge-large-en-v1.5" in text


def test_post_install_disables_offline_mode_for_downloads():
    """The build must clear offline mode, or the weights can never be downloaded.

    huggingface_hub derives offline mode as
    ``HF_HUB_OFFLINE or TRANSFORMERS_OFFLINE``. Clearing only the first leaves
    the build offline and the download fails with OfflineModeIsEnabled — the
    exact failure seen in a real Code Ocean build.
    """
    text = POST_INSTALL.read_text(encoding="utf-8")

    # Every fetching command must clear both variables.
    fetching = [
        line.strip() for line in text.splitlines()
        if "snapshot_download" in line or "from fastembed import" in line
    ]
    assert fetching, "expected snapshot_download / fastembed steps"

    guards = [
        line.strip() for line in text.splitlines()
        if line.strip().startswith("env -u")
    ]
    assert len(guards) >= 2, guards
    for guard in guards:
        assert "-u HF_HUB_OFFLINE" in guard, guard
        assert "-u TRANSFORMERS_OFFLINE" in guard, (
            f"TRANSFORMERS_OFFLINE alone keeps huggingface_hub offline: {guard}"
        )


def test_post_install_caches_tiktoken_and_fastembed():
    """Both default to a temp dir at run time, so the build must pre-seed them."""
    text = POST_INSTALL.read_text(encoding="utf-8")
    assert "TIKTOKEN_DIR=/opt/tiktoken" in text
    assert "FASTEMBED_DIR=/opt/fastembed" in text
    assert 'export TIKTOKEN_CACHE_DIR="${TIKTOKEN_DIR}"' in text
    assert 'export FASTEMBED_CACHE_PATH="${FASTEMBED_DIR}"' in text
    assert 'tiktoken.get_encoding("cl100k_base")' in text


def test_post_install_checks_for_cpu_only_torch():
    """FlagEmbedding pulls the PyPI torch, which declares nvidia-* deps on Linux."""
    text = POST_INSTALL.read_text(encoding="utf-8")
    assert "download.pytorch.org/whl/cpu" in text


def test_post_install_installs_pinned_cpu_torch_from_pytorch_index():
    """`2.14.0+cpu` is a PyTorch-index-only label; the pin must live there."""
    text = POST_INSTALL.read_text(encoding="utf-8")
    assert "TORCH_CPU_VERSION=2.14.0+cpu" in text
    assert 'torch==${TORCH_CPU_VERSION}' in text


def test_capsule_requirements_pin_versions_tested():
    """The capsule must reproduce the tested environment, not `latest`.

    Code Ocean's editor resolves the newest release of each package; several are
    a major version ahead of what the code targets (pymupdf 1.x→2.x,
    anthropic 1.x→2.x, openai 1.x→3.x).
    """
    pins = (CODE_ROOT.parent / "capsule-requirements.txt").read_text(encoding="utf-8")
    for expected in ("pymupdf==1.28.2", "anthropic==1.13.0", "openai==1.109.1"):
        assert expected in pins, expected


def test_capsule_requirements_contains_only_pypi_installable_versions():
    """A `+cpu` local version label is not published on PyPI.

    The Code Ocean package manager validates against PyPI and rejects it as an
    invalid version, so torch is installed by postInstall from the PyTorch index
    instead — and must not appear here.
    """
    pins = (CODE_ROOT.parent / "capsule-requirements.txt").read_text(encoding="utf-8")
    entries = [
        line.strip() for line in pins.splitlines()
        if line.strip() and not line.strip().startswith("#")
    ]
    for line in entries:
        version = line.split("==")[-1]
        assert "+" not in version, f"local version label not on PyPI: {line}"

    names = {line.split("==")[0].strip().lower().split("[")[0] for line in entries}
    assert "torch" not in names, "torch must be installed by postInstall, not from PyPI"


def test_run_script_exports_the_cache_dirs_the_build_fills():
    """run.sh must read the caches postInstall wrote, not temp defaults."""
    text = RUN_SCRIPT.read_text(encoding="utf-8")
    assert "export TIKTOKEN_CACHE_DIR=/opt/tiktoken" in text
    assert "export FASTEMBED_CACHE_PATH=/opt/fastembed" in text


def test_run_script_treats_fastembed_as_optional():
    """Scenarios use BGE-M3; only two fallback tests need FastEmbed.

    A stale environment image without /opt/fastembed must not block the run.
    """
    text = RUN_SCRIPT.read_text(encoding="utf-8")
    assert "required = check_models(REPOS) + [check_tiktoken()]" in text
    assert "optional = [check_fastembed()]" in text
    assert "sys.exit(3 if fastembed_missing else 0)" in text
    assert "--ignore=tests/test_embeddings.py" in text
    assert "--deselect=tests/test_pipeline.py::test_end_to_end_ingestion_pipeline" in text
    assert 'if [[ "${preflight_status}" -ne 0 && "${preflight_status}" -ne 3 ]]' in text
