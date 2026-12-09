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
- [x] `code/run` and `code/postInstall` committed and executable.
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

1. Install `code/requirements.txt`. Keep the CPU-only torch install first —
   the default wheels pull ~9 GB of CUDA libraries that are useless on a CPU
   node.
2. Paste `code/postInstall` into **Environment Editor → Post-Install Script**.

The postInstall step is the one that makes the capsule work at all. BGE-M3 and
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

`code/run` is the driver. It runs from `/code`, headless, and does three things:

1. **Guard the weights.** `src/evaluation/offline.py` inspects the cache and
   aborts if a snapshot exists but the weights are absent — the dangerous case,
   because the loader finds the snapshot and then silently downloads the shard.
2. **Ingest and evaluate.** Rebuild the collection, ingest the corpus, then run
   scenarios 1–4, writing raw JSON to `/results/capsule/`.
3. **Run the test suite.**

**Generation is deliberately excluded.** `evaluate_generation.py` calls an
external OpenAI-compatible endpoint. A run that needs an API key cannot be
reproduced by a curator, so the recorded `results/generation-3.json` and
`results/generation-4.json` are the published artefacts for those metrics
instead. This is stated in the README's limitations, so the capsule does not
silently imply more than it measures.

Expect a slow run: the cross-encoder reranker costs ~40 s/query on CPU, so
scenarios 1–3 dominate. `CAPSULE_SCENARIOS` and `CAPSULE_SKIP_TESTS` exist for
triage; leave them at their defaults for the submitted run.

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
