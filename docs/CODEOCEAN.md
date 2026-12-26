# Publishing Zenos as a Code Ocean capsule

This is the checklist for turning this repository into a public, citable Code
Ocean capsule. It records **why** each step is needed, because most of the
failures here are silent rather than loud.

Code Ocean does not run a GitHub repository. It runs a *capsule*: a fixed
filesystem layout plus a headless driver script, executed **with no network
access** during a Reproducible Run. Anything that reaches for the network is
removed by hand before submission.

## The layout, and why it is shaped this way

```
zenos/
  code/          -> mounted at /code in the capsule
    run          -> the "File to Run" (driver script)
    postInstall   -> paste into the Environment Editor
    src/ scripts/ tests/
  data/          -> mounted at /data
    sample_docs/ eval/ raw/
  results/       -> mounted at /results
```

The repository root mirrors the capsule root. That is deliberate: Code Ocean's
working directory is `/code`, and the data and results panes are `/data` and
`/results`, so `code/` and `data/` as siblings make every relative path
(`../data/sample_docs`, `../results`) valid **locally and in the capsule**
without branching on an environment variable. `src/paths.py` resolves them
once, and `data/eval/sample_corpus.py` locates `code/` the same way.

## 1. Repository prerequisites

- [x] `LICENSE` — MIT for `code/`. Code Ocean requires a license when publishing.
- [x] `data/LICENSE.md` — the corpus is *not* MIT: the statute is public domain
      (UU 28/2014 Pasal 42), the Wikipedia digest is CC BY-SA 4.0.
- [x] `code/run.sh` and `code/postInstall` committed and executable.
- [ ] Push to GitHub. The import below copies the default branch as-is.

Copy, don't clone: sidebar `+` → **Copy from Git** →
`https://github.com/FatihHDR/zenos`. *Clone from Git* maintains a live link but
requires the organization-level Git Provider integration, which a personal
account does not have. With *Copy*, a GitHub change needs a re-import — simpler
to reason about for a published artefact.

After the import, verify that `code/` and `data/` landed as `/code` and `/data`
and not inside **Other Files**.

## 2. Environment

Python 3.12 starter environment with CPU compute.

1. Install the versions in **`code/capsule-requirements.txt`** (it lives inside
   `code/`, so it mounts at `/code` in the capsule and the test suite can check
   the pins), not `code/requirements.txt` and not the editor's defaults. The editor offers the
   *latest* release of every package; several of those are a major version ahead
   of what this code was written and tested against — `pymupdf` 1.x → 2.x,
   `anthropic` 1.x → 2.x, `openai` 1.x → 3.x, `fastapi` 0.162 → 0.166. The
   capsule should reproduce the tested environment, not a newer one.
2. Paste `code/postInstall` into **Environment Editor → Post-Install Script**.

### The generated Dockerfile has a trap

The Environment Editor writes a Dockerfile from the packages you tick, and it
puts the `ENV` lines **above** the `RUN pip install`:

```dockerfile
ENV HF_HOME=/opt/models
ENV HF_HUB_OFFLINE=1        # <-- blocks postInstall's downloads
ENV TRANSFORMERS_OFFLINE=1
ENV QDRANT_LOCAL_PATH=/scratch/qdrant
ENV RERANK_PROVIDER=local

RUN pip install -U --no-cache-dir anthropic==... openai==... torch ...
```

Two consequences, both of which cost a failed build if missed:

- **`HF_HUB_OFFLINE=1` applies to the build too**, so a `snapshot_download` in
  postInstall fails with `OfflineModeIsEnabled`. `code/postInstall` clears it per
  command rather than relying on the Dockerfile. It must clear **both**
  variables:

  ```bash
  env -u HF_HUB_OFFLINE -u TRANSFORMERS_OFFLINE python ...
  ```

  huggingface_hub computes offline mode as
  `HF_HUB_OFFLINE or TRANSFORMERS_OFFLINE`, so unsetting only the first leaves
  the build offline and the download still fails.
- **`RUN pip install` resolves torch from PyPI**, and that wheel declares
  `nvidia-*` CUDA dependencies on Linux. `code/postInstall` checks
  `torch.__version__` for a `+cu` suffix and force-reinstalls
  `torch==2.14.0+cpu` from `download.pytorch.org/whl/cpu` when it finds one.

**Do not put `torch==2.14.0+cpu` in the package list.** The `+cpu` suffix is a
local version label that PyTorch publishes only on its own index; PyPI has no
such release, so the package manager rejects it with *Invalid Package Version*.
That is why `capsule-requirements.txt` omits torch — it is the one dependency
installed from a non-PyPI index, and `postInstall` is where that happens.

Do not add packages through the UI without re-checking the generated Dockerfile;
the editor re-emits the whole `RUN` line and will silently drop a manual edit to
it. If you pin versions by hand in the Dockerfile, re-verify that the edit
survived.

### Offline artefacts the build must bake in

A Reproducible Run has no network, so the image has to carry the model weights.
Missing a required artefact fails the run — the preflight in `run.sh` names which:

| Artefact | Why it is needed | Where it lives |
| --- | --- | --- |
| `BAAI/bge-m3` | dense + sparse embeddings (required) | `/opt/models/hub` |
| `BAAI/bge-reranker-v2-m3` | cross-encoder reranking (required) | `/opt/models/hub` |
| `cl100k_base` BPE | `TokenChunker` calls `tiktoken.get_encoding` (required) | `/opt/tiktoken` |
| `bge-large-en-v1.5` + `Qdrant/bm25` | FastEmbed fallback used by two tests (optional) | `/opt/fastembed` |

If only the FastEmbed models are missing, the run continues and skips those two
tests; the retrieval scenarios use BGE-M3 directly and do not need FastEmbed.

The last two are easy to miss because both default to a **temp directory**, which
does not survive an image rebuild. The postInstall script pins them through
`TIKTOKEN_CACHE_DIR` and `FASTEMBED_CACHE_PATH`, and `run.sh` exports the same
values so the runtime looks where the build wrote.

Two layout details cost a full rebuild each when missed, and both produce the
same misleading symptom — the weights are visibly on disk, yet the run reports
they cannot be found. The build-time check in `postInstall` therefore **loads**
each artefact instead of listing it:

- **A pinned `snapshot_download` writes no `refs/main`.** Downloading by commit
  hash creates `snapshots/<sha>` but no ref, because a hash is not a branch.
  Everything at run time asks for the model *by name*
  (`AutoTokenizer.from_pretrained("BAAI/bge-m3")`), and offline name resolution
  goes through `refs/main`. Without it the loader raises “couldn't find them in
  the cached files”. `postInstall` writes the ref after each download.
- **FastEmbed can only load `Qdrant/bm25` offline from a flat directory.** Its
  model description declares `model_file='mock.file'`, a file the repository does
  not contain, so FastEmbed's own offline validation can never pass and it falls
  through to its GCS path — which expects the model unpacked in `<cache>/bm25`,
  not the `models--Qdrant--bm25` snapshot layout. A snapshot alone ingests
  nothing: every file fails with *Could not load model Qdrant/bm25 from any
  source*. `postInstall` materialises the flat copy.

The postInstall step is what makes the capsule work at all. BGE-M3 and
`bge-reranker-v2-m3` are ~4.5 GiB of weights; loading them lazily would download
from Hugging Face on first use, which a Reproducible Run cannot do. Two
constraints shape the script:

- The Post-Install script **cannot read `/code` or `/data`**, so it cannot use
  anything from the repository — it downloads by model name with a **pinned
  revision** and writes to `/opt/models`.
- The environment folder is capped at 100 MB, so the weights must live outside
  it, referenced at run time through `HF_HOME`.

Set these environment variables in the Environment Editor:

```
HF_HOME=/opt/models
HF_HUB_OFFLINE=1
TRANSFORMERS_OFFLINE=1
QDRANT_LOCAL_PATH=/scratch/qdrant
RERANK_PROVIDER=local
```

### If the run reports `weights ... MISSING`

The run refuses to start when `/opt/models/hub` has no weights, because
continuing would mean downloading them mid-run. That means the Post-Install step
did not run or did not finish. Check, in order:

1. **The environment was rebuilt after the script was pasted.** The image is
   cached; adding a Post-Install script does not by itself invalidate it. Touch
   the Dockerfile (or re-save the packages) to force a rebuild.
2. **The build log ends with** `postInstall: BAAI/bge-m3 ok (... GiB)` for both
   models. If the log shows `huggingface-cli: command not found`, the script is
   an old copy — `huggingface-cli` was renamed to `hf` in huggingface_hub 1.0,
   and the current script uses `snapshot_download()` instead, which is stable.
3. **`HF_HOME` is set to `/opt/models`** in the environment variables. If the
   build downloaded to the default `~/.cache/huggingface` while the run looks in
   `/opt/models`, the guard fails even though the weights exist somewhere.

## 3. Qdrant needs no server

The published pipeline talks to a Qdrant server (`localhost:6333`, or a
`kind` cluster). A capsule is a single container, so the capsule uses the
**embedded** Qdrant instead: `QDRANT_LOCAL_PATH` makes `QdrantManager` open a
local on-disk store, and `/scratch` is writable during a run.

This matters because hybrid retrieval is the point of the project. Verified
against qdrant-client 1.19.1: the embedded client supports `prefetch` plus
`Fusion.RRF`, so hybrid RRF results are produced on the database side exactly as
in the server deployment. The only thing lost is the payload-index warning —
indexes are a no-op locally and irrelevant to correctness at 223 points.

## 4. The run script

`code/run.sh` is the driver. It runs from `/code`, headless, and does three things:

1. **Guard the weights.** `src/evaluation/offline.py` inspects the cache and
   aborts if a snapshot exists but the weights are absent — the dangerous case,
   because the loader finds the snapshot and then silently downloads the shard.
   The FastEmbed cache is checked too, but it is optional: when absent, the run
   warns and skips the two FastEmbed-only tests instead of aborting.
2. **Ingest and evaluate.** Rebuild the collection, ingest the corpus, then run
   the selected scenario(s), writing raw JSON to `/results/capsule/`. The default
   is Scenario 4 only (hybrid, no reranker) to fit Code Ocean's compute budget;
   set `CAPSULE_SCENARIOS=1,2,3,4` for the full set.
3. **Run the test suite.**

**Generation is deliberately excluded.** `evaluate_generation.py` calls an
external OpenAI-compatible endpoint. A run that needs an API key cannot be
reproduced by a curator, so the recorded `results/generation-3.json` and
`results/generation-4.json` are the published artefacts for those metrics
instead. This is stated in the README's limitations, so the capsule does not
silently imply more than it measures.

That exclusion is enforced in code, not just by leaving `evaluate_generation.py`
out: `GroundedQAPipeline` builds its generator on first use, so retrieval-only
callers need no `ANTHROPIC_API_KEY`. Constructing it eagerly made every scenario
fail before the first query with *ANTHROPIC_API_KEY is required*, because
`evaluate_scenarios.py` only ever calls `retrieve` and `select_context`.

Expect a slow run if you enable the reranker scenarios: the cross-encoder costs
~40–68 s/query on CPU, so scenarios 1–3 dominate (plus ~4.5 GiB of weights in
RAM alongside BGE-M3). That is why `CAPSULE_SCENARIOS` defaults to `4`. Use
`CAPSULE_SCENARIOS=1,2,3,4` where compute allows; `CAPSULE_SKIP_TESTS=1` skips
the test suite when time is tight.

### Setting it as the run file

Hover `code/run.sh` → **Set as File to Run**. That action generates a wrapper
`run` script at the capsule root whose content is a command invoking the file
you picked — the wrapper is what actually executes, not your script.

The wrapper resolves the command from the file extension. An extension-less
`run` therefore produces this, and the run then does nothing but print it:

```
Sorry, we couldn't automatically determine the right command for this file type.
Please replace this line with a command to run 'run'.
```

That is why the script is named `run.sh` and not `run`. If the placeholder still
appears, replace that whole line in the generated `run` with:

```bash
bash /code/run.sh
```

Keep the wrapper to that one line. The actual orchestration stays in
`code/run.sh`, which `cd`s to its own directory first, so it works whether the
wrapper is invoked from `/code` or elsewhere.

## 5. Metadata, co-author, affiliation

Code Ocean tracks authorship in two distinct places — do both.

**In the capsule** (`/metadata` folder → Metadata Editor, or edit
`metadata/metadata.yml` directly):

- Title, research field, markdown description, tags.
- Authors: add both yourself and **Agus Eko Minarno** with affiliation
  **Universitas Muhammadiyah Malang**.

**On the account** — affiliations and invites live outside the capsule:

- Profile → set your own affiliation to Universitas Muhammadiyah Malang, and
  make sure the name and email match the author entry.
- Capsule → **Share** → invite `aguseko@umm.ac.id` as a collaborator. He needs
  a Code Ocean account for the invitation to resolve; the metadata entry alone
  does not give him access.

## 6. Submit

1. Commit all changes in the capsule.
2. Run **Reproducible Run** once, to completion, after the final change. The
   submission checklist requires a green run on the current state.
3. **Submit for publication**, complete the checklist, choose the license.
4. A curator verifies computational reproducibility — the expected 2–3 working
   days. This is a re-run of your capsule on Code Ocean's infrastructure, not a
   review of your write-up.
5. On acceptance the capsule becomes public on the Explore page and receives a
   DOI, which is the citable identifier to put in the thesis.

## Known limits worth stating honestly

- **Reproducible ≠ identical numbers.** CPU inference is deterministic enough
  here (greedy retrieval, fixed corpus, no sampling in the retrieval path), but
  generation metrics depend on a specific LLM endpoint and are published as
  recorded artefacts, not reproduced.
- **Reranker latency is a finding, not a bug.** ~40 s/query on CPU is why the
  RTFT target is missed; the capsule reproduces that measurement rather than
  hiding it.
- **The FastEmbed fallback changes the model.** If `FlagEmbedding` fails to
  load, `BGEM3EmbeddingExtractor` silently falls back to FastEmbed, and
  FastEmbed has no `bge-m3` — it substitutes `bge-large-en-v1.5` + BM25. That
  would quietly produce different embeddings, so the capsule pins
  `FlagEmbedding` and the offline guard fails loudly instead.
