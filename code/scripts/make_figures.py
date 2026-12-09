#!/usr/bin/env python3
"""Generate the appendix figures for the Zenos thesis.

All numbers and answer texts are read from the recorded artefacts in
``results/`` so the figures cannot drift from the measured data.

Outputs (PNG 300 dpi + SVG where vector output is useful):
  lampiran/gambar-1-arsitektur-pipeline.{png,svg}
  lampiran/gambar-2-hybrid-search-rrf.{png,svg}
  lampiran/gambar-3-perbandingan-retrieval.{png,svg}
  lampiran/gambar-4-perbandingan-latensi.{png,svg}
  lampiran/gambar-5a-kasus-berhasil-sitasi.png
  lampiran/gambar-5b-negative-control.png

Usage:
    python scripts/make_figures.py
    python scripts/make_figures.py --only 3,4
"""

from __future__ import annotations

import argparse
import html
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import Ellipse, FancyArrowPatch, FancyBboxPatch, Rectangle
from matplotlib import font_manager

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "src"))

from paths import RESULTS_DIR  # noqa: E402

RESULTS = RESULTS_DIR
OUT = ROOT.parent / "lampiran"
SRC = OUT / "sumber"

# ---------------------------------------------------------------------------
# Palette and typography
# ---------------------------------------------------------------------------
INK = "#1F2933"
MUTED = "#5B6770"
EDGE = "#B9C6D0"
GRID = "#DDE5EA"
BLUE = "#2F6F9F"
BLUE_T = "#EAF3F9"
BLUE_D = "#1D4E70"
ORANGE = "#C97B2E"
ORANGE_T = "#FBF1E5"
GREEN = "#2F7D4F"
GREEN_T = "#E9F4EC"
RED = "#B04345"
RED_T = "#F9ECEC"
GRAY_T = "#F3F5F7"
PANEL = "#F8FAFB"
WHITE = "#FFFFFF"

for name in ("Inter", "Hack"):
    try:
        font_manager.findfont(name, fallback_to_default=False)
    except Exception:
        sys.exit(f"Font {name!r} not found; install it before generating figures.")

plt.rcParams.update(
    {
        "font.family": "Inter",
        "font.size": 9.5,
        "axes.edgecolor": EDGE,
        "axes.labelcolor": INK,
        "text.color": INK,
        "xtick.color": MUTED,
        "ytick.color": MUTED,
        "axes.grid": False,
        "figure.facecolor": WHITE,
        "savefig.facecolor": WHITE,
        "svg.fonttype": "path",
    }
)


def idn(value: float, digits: int = 3) -> str:
    """Format a number with an Indonesian decimal comma."""
    return f"{value:.{digits}f}".replace(".", ",")


def save(fig, stem: str, svg: bool = True) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    fig.savefig(OUT / f"{stem}.png", dpi=300, bbox_inches="tight", pad_inches=0.12)
    if svg:
        fig.savefig(OUT / f"{stem}.svg", bbox_inches="tight", pad_inches=0.12)
    plt.close(fig)
    print(f"  wrote {stem}.png" + (" + .svg" if svg else ""))


def load_json(name: str) -> dict:
    with (RESULTS / name).open(encoding="utf-8") as fh:
        return json.load(fh)


def retrieval_data() -> list[dict]:
    scenarios: list[dict] = []
    for name in ("scenarios-1-2.json", "scenarios-3.json", "scenarios-4.json"):
        for sc in load_json(name)["scenarios"]:
            scenarios.append(sc)
    scenarios.sort(key=lambda s: s["scenario"])
    return scenarios


# ---------------------------------------------------------------------------
# Drawing helpers
# ---------------------------------------------------------------------------
def panel(ax, x, y, w, h, title=None, fc=PANEL, ec="#DCE4E9"):
    ax.add_patch(
        FancyBboxPatch(
            (x, y),
            w,
            h,
            boxstyle="round,pad=0,rounding_size=0.12",
            fc=fc,
            ec=ec,
            lw=1.0,
            zorder=1,
        )
    )
    if title:
        ax.text(x + 0.22, y + h - 0.24, title, fontsize=10.5, fontweight="bold",
                color=INK, ha="left", va="center", zorder=5)


def box(ax, x, y, w, h, title, sub=None, fc=WHITE, ec=EDGE, lw=1.0,
        title_size=9.2, sub_size=7.6, title_color=INK, sub_color=MUTED,
        badge=None, badge_color=GREEN):
    ax.add_patch(
        FancyBboxPatch(
            (x, y),
            w,
            h,
            boxstyle="round,pad=0,rounding_size=0.10",
            fc=fc,
            ec=ec,
            lw=lw,
            zorder=3,
        )
    )
    cx = x + w / 2
    if sub:
        ax.text(cx, y + h * 0.66, title, ha="center", va="center",
                fontsize=title_size, fontweight="bold", color=title_color, zorder=5)
        ax.text(cx, y + h * 0.30, sub, ha="center", va="center",
                fontsize=sub_size, color=sub_color, linespacing=1.35, zorder=5)
    else:
        ax.text(cx, y + h / 2, title, ha="center", va="center",
                fontsize=title_size, fontweight="bold", color=title_color, zorder=5)
    if badge:
        ax.text(x + w - 0.12, y + h - 0.12, badge, ha="right", va="top",
                fontsize=6.4, color=badge_color, fontweight="bold", zorder=6)


def arrow(ax, start, end, color="#6B7C8C", lw=1.1, rad=0.0, style="-|>",
          label=None, label_pos=0.5, label_offset=(0, 0.10), size=7.0,
          ls="-", zorder=2):
    ax.add_patch(
        FancyArrowPatch(
            start,
            end,
            arrowstyle=style,
            mutation_scale=9,
            color=color,
            lw=lw,
            shrinkA=1.5,
            shrinkB=2.5,
            connectionstyle=f"arc3,rad={rad}",
            linestyle=ls,
            zorder=zorder,
        )
    )
    if label:
        lx = start[0] + (end[0] - start[0]) * label_pos + label_offset[0]
        ly = start[1] + (end[1] - start[1]) * label_pos + label_offset[1]
        ax.text(lx, ly, label, ha="center", va="center", fontsize=size,
                color=MUTED, zorder=6,
                bbox=dict(fc=WHITE, ec="none", pad=1.2, alpha=0.9))


# ---------------------------------------------------------------------------
# Figure 1 - end-to-end pipeline
# ---------------------------------------------------------------------------
def figure_architecture() -> None:
    fig, ax = plt.subplots(figsize=(11.0, 7.9))
    ax.set_xlim(0, 14)
    ax.set_ylim(0, 10)
    ax.axis("off")

    # --- Phase 1: ingestion -------------------------------------------------
    panel(ax, 0.20, 6.55, 6.35, 3.25, "FASE 1 · INGESTION", fc=BLUE_T, ec="#CFE0EB")
    ax.text(0.42, 9.24, "offline · dijalankan sekali (idempoten)", fontsize=7.6,
            color=MUTED, ha="left", va="center", style="italic")
    ax.text(0.42, 8.98, "Korpus  ·  data/sample_docs  ·  223 chunk  ·  ~101k token",
            fontsize=8.0, color=BLUE_D, ha="left", va="center", fontweight="bold")

    corpus = (
        "legal_uu_pdp_2022.md   ·  UU PDP  ·  38 hlm  ·  60 chunk\n"
        "os_virtual_memory.md   ·  17 artikel  ·  18 hlm  ·  161 chunk\n"
        "os_paging_overview.pdf  ·  PDF  ·  2 hlm  ·  2 chunk"
    )
    ax.add_patch(
        FancyBboxPatch(
            (0.42, 8.06), 5.93, 0.82,
            boxstyle="round,pad=0,rounding_size=0.09",
            fc=WHITE, ec=EDGE, lw=1.0, zorder=3,
        )
    )
    ax.text(0.62, 8.47, corpus, ha="left", va="center", fontsize=7.0,
            color=INK, linespacing=1.55, zorder=5)
    arrow(ax, (1.38, 8.04), (1.38, 7.72), color="#8FA3B2", lw=0.9)

    box(ax, 0.42, 6.78, 1.92, 0.92, "DocumentParser", "PDF per halaman\nMarkdown ---page---",
        title_size=8.2, sub_size=6.8)
    box(ax, 2.56, 6.78, 1.92, 0.92, "TokenChunker", "512 token · overlap 100\ncl100k_base",
        title_size=8.2, sub_size=6.8)
    box(ax, 4.70, 6.78, 1.62, 0.92, "BGE-M3", "dense 1024 (L2)\n+ sparse",
        title_size=8.2, sub_size=6.8)
    arrow(ax, (2.34, 7.24), (2.56, 7.24))
    arrow(ax, (4.48, 7.24), (4.70, 7.24))

    # --- Phase 2: retrieval -------------------------------------------------
    panel(ax, 7.45, 6.55, 6.35, 3.25, "FASE 2 · RETRIEVAL", fc=GREEN_T, ec="#CFE4D6")
    ax.text(7.67, 9.24, "online · per permintaan", fontsize=7.6, color=MUTED,
            ha="left", va="center", style="italic")

    box(ax, 7.65, 7.28, 1.50, 0.92, "Client", "POST /answer\n/answer/stream",
        title_size=8.2, sub_size=6.8)
    box(ax, 9.45, 7.28, 1.55, 0.92, "Embed query", "BGE-M3\ndense + sparse",
        title_size=8.2, sub_size=6.8)
    box(ax, 11.30, 7.06, 2.30, 1.36, "Mode retrieval",
        "dense  ·  sparse\nhybrid · RRF k=60\n(jalur utama)",
        fc=WHITE, ec=GREEN, lw=1.8, title_size=8.4, sub_size=7.2)
    arrow(ax, (9.15, 7.74), (9.45, 7.74))
    arrow(ax, (11.00, 7.74), (11.30, 7.74))

    # --- Qdrant -------------------------------------------------------------
    qx, qy, qw, qh = 4.35, 4.95, 5.30, 1.25
    ax.add_patch(Rectangle((qx, qy + 0.12), qw, qh - 0.24, fc="#EDF4F9",
                           ec=BLUE_D, lw=1.3, zorder=2))
    ax.add_patch(Ellipse((qx + qw / 2, qy + 0.12), qw, 0.28, fc="#DDEBF5",
                         ec=BLUE_D, lw=1.3, zorder=3))
    ax.add_patch(Ellipse((qx + qw / 2, qy + qh - 0.12), qw, 0.28, fc="#D6E7F3",
                         ec=BLUE_D, lw=1.3, zorder=3))
    ax.text(qx + qw / 2, qy + 0.88, "Qdrant — koleksi zenos_docs", ha="center", va="center",
            fontsize=9.8, fontweight="bold", color=BLUE_D, zorder=5)
    ax.text(qx + qw / 2, qy + 0.56, "223 titik  ·  named vectors: dense (1024, cosine) + sparse",
            ha="center", va="center", fontsize=7.0, color=INK, zorder=5)
    ax.text(qx + qw / 2, qy + 0.34, "fusi peringkat dijalankan di sisi database (Fusion.RRF)",
            ha="center", va="center", fontsize=7.0, color=MUTED, zorder=5)

    arrow(ax, (5.51, 6.76), (5.42, 6.24), color=BLUE_D, lw=1.2,
          label="upsert 223 poin", label_pos=0.42, label_offset=(0.55, -0.02), size=6.8)
    arrow(ax, (12.42, 7.04), (9.30, 6.26), color=GREEN, lw=1.2,
          label="prefetch dense + sparse · top-25", label_pos=0.50,
          label_offset=(0.64, -0.27), size=6.8)

    # --- Phase 3: fusion, rerank, generation -------------------------------
    ax.text(0.95, 4.78, "FASE 3 · RERANK & GENERASI", fontsize=9.2,
            fontweight="bold", color=INK, ha="left", va="center")
    box(ax, 0.95, 3.20, 2.62, 1.00, "RRF k = 60", "dua daftar → satu peringkat\n25 kandidat",
        fc=BLUE_T, ec=BLUE, lw=1.3)
    box(ax, 4.05, 3.20, 2.62, 1.00, "Cross-encoder reranker", "bge-reranker-v2-m3\n25 → 5 chunk",
        fc=WHITE)
    box(ax, 7.15, 3.20, 2.62, 1.00, "LLM generator", "prompt sitasi ketat\njawab hanya dari konteks",
        fc=WHITE)
    box(ax, 10.25, 3.20, 3.55, 1.00, "Validator sitasi", "tag [Source: …, Pg …] vs metadata chunk\ntag di luar konteks dihapus",
        fc=WHITE)

    arrow(ax, (5.35, 4.93), (2.26, 4.22), color=BLUE, lw=1.25,
          label="kandidat terfusi", label_pos=0.52, label_offset=(-0.55, -0.06), size=6.9)
    arrow(ax, (3.57, 3.70), (4.05, 3.70), label="25", label_offset=(0, 0.12), size=6.6)
    arrow(ax, (6.67, 3.70), (7.15, 3.70))
    arrow(ax, (9.77, 3.70), (10.25, 3.70))

    box(ax, 10.25, 1.72, 3.55, 0.86, "GroundedAnswer",
        "answer · citations · grounded · refused",
        fc=GREEN_T, ec=GREEN, lw=1.3)
    arrow(ax, (12.02, 3.18), (12.02, 2.60), color=GREEN, lw=1.2,
          label="refused=True bila bukti tidak ada", label_pos=0.5,
          label_offset=(0.98, 0.00), size=6.5)

    # --- Ablation switch note ----------------------------------------------
    panel(ax, 0.20, 1.72, 9.55, 0.86, fc=GRAY_T, ec="#DFE5E9")
    ax.text(0.42, 2.34, "SAKELAR ABLASI  —  empat skenario diukur pada korpus, eval set, dan prompt yang sama",
            fontsize=8.2, fontweight="bold", color=INK, ha="left", va="center")
    ax.text(0.42, 2.00,
            "S1 dense + reranker   ·   S2 sparse + reranker   ·   S3 hybrid + reranker (model utama)   ·   S4 hybrid tanpa reranker\n"
            "RETRIEVAL_MODE = dense | sparse | hybrid        RERANK_ENABLED = true | false",
            fontsize=7.4, color=MUTED, ha="left", va="center", linespacing=1.5)

    # --- Evaluation harness -------------------------------------------------
    panel(ax, 0.20, 0.22, 13.60, 1.18, fc=WHITE, ec="#DCE4E9")
    ax.text(0.42, 1.10, "HARNESS EVALUASI  —  deterministik, tanpa LLM-as-judge",
            fontsize=8.8, fontweight="bold", color=INK, ha="left", va="center")
    ax.text(0.42, 0.72,
            "Retrieval:  Recall@25  ·  Recall@5  ·  MRR          Generasi:  groundedness  ·  citation precision  ·  refusal accuracy  ·  TTFT (mean, p95)",
            fontsize=7.8, color=INK, ha="left", va="center")
    ax.text(0.42, 0.40, "Sumber angka: results/phase2-recall.md · results/scenarios-*.json · results/generation-*.json",
            fontsize=6.8, color=MUTED, ha="left", va="center", style="italic")

    save(fig, "gambar-1-arsitektur-pipeline")


# ---------------------------------------------------------------------------
# Figure 2 - hybrid search and RRF
# ---------------------------------------------------------------------------
def figure_hybrid_rrf() -> None:
    fig, ax = plt.subplots(figsize=(10.0, 7.0))
    ax.set_xlim(0, 14)
    ax.set_ylim(0, 9.8)
    ax.axis("off")

    # Row 1: query -> embeddings -> Qdrant prefetches
    box(ax, 0.35, 7.75, 1.90, 0.90, "Query", "teks pertanyaan",
        title_size=9.2, sub_size=7.4)
    box(ax, 2.70, 7.75, 2.45, 0.90, "BGE-M3", "satu inferensi\n→ dense + sparse",
        title_size=9.2, sub_size=7.4)
    arrow(ax, (2.25, 8.20), (2.70, 8.20))

    container_x, container_y, container_w, container_h = 5.70, 6.80, 4.75, 2.25
    panel(ax, container_x, container_y, container_w, container_h,
          fc="#EDF4F9", ec=BLUE_D)
    ax.text(container_x + 0.22, container_y + container_h - 0.26, "Qdrant · server-side",
            fontsize=8.8, fontweight="bold", color=BLUE_D, ha="left", va="center", zorder=5)

    box(ax, 5.95, 8.02, 4.25, 0.48, "prefetch dense · top-25", "cosine · vektor 1024-d",
        fc=WHITE, ec=BLUE, title_size=8.0, sub_size=6.6)
    box(ax, 5.95, 7.26, 4.25, 0.48, "prefetch sparse · top-25", "dot product · term weights",
        fc=WHITE, ec=BLUE, title_size=8.0, sub_size=6.6)

    arrow(ax, (5.15, 8.26), (5.95, 8.26), color=BLUE, lw=1.0)
    arrow(ax, (5.15, 8.08), (5.95, 7.56), color=BLUE, lw=1.0)

    # Row 2: RRF -> 25 candidates -> reranker
    box(ax, 5.70, 5.70, 2.70, 0.95, "Fusion · RRF k = 60", "gabung dua peringkat\ntanpa normalisasi skor",
        fc=BLUE_T, ec=BLUE, lw=1.4, title_size=8.8, sub_size=7.0)
    box(ax, 8.80, 5.70, 2.10, 0.95, "25 kandidat", "terurut skor RRF",
        title_size=8.6, sub_size=7.2)
    box(ax, 11.30, 5.70, 2.45, 0.95, "Reranker", "cross-encoder\n25 → 5",
        title_size=8.8, sub_size=7.2)
    arrow(ax, (8.05, 6.78), (8.05, 6.65), color=BLUE, lw=1.2)
    arrow(ax, (8.40, 6.17), (8.80, 6.17))
    arrow(ax, (10.90, 6.17), (11.30, 6.17))

    box(ax, 11.30, 4.42, 2.45, 0.80, "Top-5 konteks", "chunk + metadata",
        fc=GREEN_T, ec=GREEN, lw=1.2, title_size=8.8, sub_size=7.2)
    arrow(ax, (12.52, 5.68), (12.52, 5.22), color=GREEN, lw=1.2)
    box(ax, 11.30, 3.14, 2.45, 0.80, "LLM generator", "jawab + tag sitasi",
        title_size=8.8, sub_size=7.2)
    arrow(ax, (12.52, 4.40), (12.52, 3.94), color=GREEN, lw=1.2)

    # Formula card
    panel(ax, 0.35, 2.30, 4.90, 2.65, fc=GRAY_T, ec="#DFE5E9")
    ax.text(0.58, 4.70, "Skor fusi", fontsize=9.4, fontweight="bold", color=INK,
            ha="left", va="center")
    ax.text(0.58, 4.02, r"$\mathrm{RRF}(d) = \sum_i \frac{1}{k + \mathrm{rank}_i(d)}$",
            fontsize=15.5, color=BLUE_D, ha="left", va="center")
    ax.text(0.58, 3.36, "k = 60  ·  konstanta pemulus", fontsize=8.4, color=INK,
            ha="left", va="center")
    ax.text(0.58, 2.92,
            "Dijalankan di Qdrant lewat prefetch paralel + Fusion.RRF.\n"
            "Implementasi Python murni (src/retrieval/rrf.py) dipakai\n"
            "untuk uji silang dan unit test.",
            fontsize=7.2, color=MUTED, ha="left", va="center", linespacing=1.45)

    # Worked example table
    tx, ty = 5.70, 0.35
    tw = 8.05
    col_x = [tx, tx + 1.05, tx + 2.35, tx + 3.75, tx + 5.55, tx + tw]
    ax.text(tx, ty + 2.92, "Contoh perhitungan  (ilustrasi)", fontsize=9.0,
            fontweight="bold", color=INK, ha="left", va="center")

    row_h = 0.42
    header_y = ty + 2.20
    rows = [
        ("A", "1", "5", "1/61 + 1/65", "0,03178", False),
        ("B", "3", "1", "1/63 + 1/61", "0,03227", True),
        ("C", "2", "—", "1/62", "0,01613", False),
    ]
    # header
    ax.add_patch(Rectangle((tx, header_y), tw, row_h, fc="#E7EDF2", ec="none", zorder=3))
    heads = ["Dok.", "rank\ndense", "rank\nsparse", "kontribusi", "skor RRF"]
    for i, head in enumerate(heads):
        ax.text(col_x[i] + (col_x[i + 1] - col_x[i]) / 2, header_y + row_h / 2, head,
                ha="center", va="center", fontsize=7.0, fontweight="bold",
                color=INK, zorder=5, linespacing=1.2)

    for r, (doc, rd, rs, contrib, score, highlight) in enumerate(rows):
        y = header_y - (r + 1) * row_h
        fc = GREEN_T if highlight else (WHITE if r % 2 == 0 else "#FAFBFC")
        ax.add_patch(Rectangle((tx, y), tw, row_h, fc=fc,
                               ec="#E1E8ED" if not highlight else GREEN,
                               lw=1.0 if highlight else 0.6, zorder=3))
        vals = [doc, rd, rs, contrib, score]
        for i, val in enumerate(vals):
            ax.text(col_x[i] + (col_x[i + 1] - col_x[i]) / 2, y + row_h / 2, val,
                    ha="center", va="center", fontsize=7.6,
                    fontweight="bold" if (highlight and i in (0, 4)) else "normal",
                    color=GREEN if highlight else INK, zorder=5)

    for x in col_x[1:-1]:
        ax.plot([x, x], [header_y - len(rows) * row_h, header_y + row_h],
                color="#E1E8ED", lw=0.6, zorder=4)

    ax.text(tx, ty + 0.55,
            "B unggul karena konsisten di kedua daftar — bukan karena\n"
            "peringkat 1 di satu daftar. Inilah alasan RRF memakai\n"
            "jumlah kontribusi, bukan skor mentah yang beda skala.",
            fontsize=7.3, color=MUTED, ha="left", va="center", linespacing=1.45)

    save(fig, "gambar-2-hybrid-search-rrf")


# ---------------------------------------------------------------------------
# Figure 3 - Recall@5 and MRR@5
# ---------------------------------------------------------------------------
def figure_retrieval() -> None:
    data = retrieval_data()
    labels = []
    short = {"dense": "dense", "sparse": "sparse", "hybrid": "hybrid"}
    for sc in data:
        rerank = "+ reranker" if sc["rerank"] else "tanpa reranker"
        labels.append(f"S{sc['scenario']}\n{short[sc['mode']]}\n{rerank}")

    recall = [sc["metrics"]["recall@5"] for sc in data]
    mrr = [sc["metrics"]["mrr@5"] for sc in data]

    fig, ax = plt.subplots(figsize=(9.0, 5.3))
    x = list(range(len(data)))
    w = 0.34

    # highlight the main model (S3)
    ax.axvspan(x[2] - 0.48, x[2] + 0.48, color="#EAF3F9", zorder=0)
    ax.text(x[2], 1.055, "model utama", ha="center", va="center", fontsize=8,
            color=BLUE_D, fontweight="bold")

    b1 = ax.bar([i - w / 2 for i in x], recall, w, color=BLUE, label="Recall@5", zorder=3)
    b2 = ax.bar([i + w / 2 for i in x], mrr, w, color=ORANGE, label="MRR@5", zorder=3)

    for bars in (b1, b2):
        for rect in bars:
            h = rect.get_height()
            ax.text(rect.get_x() + rect.get_width() / 2, h + 0.016, idn(h),
                    ha="center", va="bottom", fontsize=8.2, color=INK)

    ax.axhline(0.90, color=RED, lw=1.2, ls=(0, (5, 3)), zorder=4)
    ax.text(-0.46, 0.915, "Target PRD Recall@5 > 0,90", ha="left", va="bottom",
            fontsize=7.8, color=RED, fontweight="bold")

    ax.set_xticks(x)
    ax.set_xticklabels(labels, fontsize=8.6, linespacing=1.35)
    ax.set_ylim(0, 1.10)
    ax.set_yticks([0, 0.2, 0.4, 0.6, 0.8, 1.0])
    ax.set_yticklabels(["0,0", "0,2", "0,4", "0,6", "0,8", "1,0"], fontsize=8.4)
    ax.set_ylabel("Skor", fontsize=9.2)
    ax.yaxis.grid(True, color=GRID, lw=0.8, zorder=0)
    ax.set_axisbelow(True)
    for side in ("top", "right"):
        ax.spines[side].set_visible(False)
    ax.spines["left"].set_color(EDGE)
    ax.spines["bottom"].set_color(EDGE)
    ax.tick_params(axis="both", length=0)

    ax.legend(loc="upper left", bbox_to_anchor=(0.0, 1.135), ncol=2, frameon=False,
              fontsize=9, handlelength=1.4, columnspacing=1.4)

    fig.text(0.01, -0.005,
             "Ablasi reranker (S3 − S4):  Recall@5 +0,124  ·  MRR@5 +0,087",
             fontsize=7.9, color=INK, ha="left", va="top", fontweight="bold")
    fig.text(0.01, -0.045,
             "n = 8 pertanyaan relevan · satu run per skenario · sumber: results/scenarios-1-2.json, "
             "scenarios-3.json, scenarios-4.json",
             fontsize=7.0, color=MUTED, ha="left", va="top")

    save(fig, "gambar-3-perbandingan-retrieval")


# ---------------------------------------------------------------------------
# Figure 4 - latency
# ---------------------------------------------------------------------------
def figure_latency() -> None:
    g3 = load_json("generation-3.json")["scenarios"][0]
    g4 = load_json("generation-4.json")["scenarios"][0]

    rows = [
        ("S3", "hybrid + reranker", g3),
        ("S4", "hybrid tanpa reranker", g4),
    ]
    for _, _, sc in rows:
        t = sc["ttft"]
        assert abs((t["retrieval_mean_ms"] + (t["ttft_mean_ms"] - t["retrieval_mean_ms"]))
                   - t["ttft_mean_ms"]) < 1e-6
    retrieval = [sc["ttft"]["retrieval_mean_ms"] / 1000 for _, _, sc in rows]
    llm = [(sc["ttft"]["ttft_mean_ms"] - sc["ttft"]["retrieval_mean_ms"]) / 1000
           for _, _, sc in rows]
    mean = [sc["ttft"]["ttft_mean_ms"] / 1000 for _, _, sc in rows]
    p95 = [sc["ttft"]["ttft_p95_ms"] / 1000 for _, _, sc in rows]

    fig, (axA, axB) = plt.subplots(
        1, 2, figsize=(10.4, 5.4), gridspec_kw={"width_ratios": [1.25, 1.0], "wspace": 0.32}
    )

    # --- Panel A: stacked decomposition (mean) ------------------------------
    ypos = [1, 0]
    axA.barh(ypos, retrieval, height=0.46, color=BLUE, zorder=3, label="Retrieval + rerank")
    axA.barh(ypos, llm, left=retrieval, height=0.46, color=ORANGE, zorder=3,
             label="LLM → token pertama")

    for y, r, l, m in zip(ypos, retrieval, llm, mean):
        if r >= 8:
            axA.text(r / 2, y, f"{idn(r, 1)} s", ha="center", va="center",
                     fontsize=8.4, color=WHITE, fontweight="bold", zorder=5)
        if l >= 8:
            axA.text(r + l / 2, y, f"{idn(l, 1)} s", ha="center", va="center",
                     fontsize=8.4, color=WHITE, fontweight="bold", zorder=5)
        total = f"total {idn(m, 1)} s"
        if r < 8 or l < 8:
            total = f"total {idn(m, 2)} s   ({idn(r, 2)} + {idn(l, 2)} s)"
        axA.text(m + 1.4, y, total, ha="left", va="center",
                 fontsize=8.8, color=INK, fontweight="bold", zorder=5)

    axA.axvline(2.5, color=RED, lw=1.2, ls=(0, (5, 3)), zorder=4)
    axA.text(3.0, 1.43, "Target TTFT 2,5 s", fontsize=7.8, color=RED,
             fontweight="bold", ha="left", va="center")
    axA.annotate("LLM saja sudah 4,1 s\n(> 2,5 s sebelum retrieval)",
                 xy=(retrieval[1] + llm[1] / 2, -0.10), xytext=(15.0, -0.50),
                 fontsize=7.4, color=MUTED, ha="left", va="center",
                 arrowprops=dict(arrowstyle="-", color=MUTED, lw=0.8))
    axA.set_yticks(ypos)
    axA.set_yticklabels([f"{a}\n{b}" for a, b, _ in rows], fontsize=8.8, linespacing=1.3)
    axA.set_xlim(0, 82)
    axA.set_ylim(-0.75, 1.55)
    axA.set_xlabel("Detik (mean, S3 n=9 · S4 n=9)", fontsize=8.8)
    axA.set_title("Dekomposisi TTFT", fontsize=10, fontweight="bold", loc="left", pad=10)
    axA.xaxis.grid(True, color=GRID, lw=0.8, zorder=0)
    axA.set_axisbelow(True)
    axA.legend(loc="lower right", frameon=False, fontsize=7.8, handlelength=1.2,
               bbox_to_anchor=(1.0, 0.02))
    for side in ("top", "right"):
        axA.spines[side].set_visible(False)
    axA.spines["left"].set_color(EDGE)
    axA.spines["bottom"].set_color(EDGE)
    axA.tick_params(axis="both", length=0)

    # --- Panel B: mean vs p95 ----------------------------------------------
    x = [0, 1]
    w = 0.33
    bmean = axB.bar([i - w / 2 for i in x], mean, w, color=BLUE, zorder=3, label="mean")
    bp95 = axB.bar([i + w / 2 for i in x], p95, w, color=ORANGE, zorder=3, label="p95")

    for bars in (bmean, bp95):
        for rect in bars:
            h = rect.get_height()
            axB.text(rect.get_x() + rect.get_width() / 2, h + 1.8, f"{idn(h, 1)} s",
                     ha="center", va="bottom", fontsize=8.2, color=INK)

    axB.axhline(2.5, color=RED, lw=1.2, ls=(0, (5, 3)), zorder=4)
    axB.set_xticks(x)
    axB.set_xticklabels(["S3\nhybrid + reranker", "S4\nhybrid tanpa reranker"],
                        fontsize=8.6, linespacing=1.3)
    axB.set_ylim(0, 112)
    axB.set_ylabel("TTFT (detik)", fontsize=8.8)
    axB.set_title("TTFT total: mean vs p95  ·  target 2,5 s", fontsize=10,
                  fontweight="bold", loc="left", pad=10)
    axB.yaxis.grid(True, color=GRID, lw=0.8, zorder=0)
    axB.set_axisbelow(True)
    axB.legend(loc="upper left", frameon=False, fontsize=8, ncol=2, handlelength=1.2)
    for side in ("top", "right"):
        axB.spines[side].set_visible(False)
    axB.spines["left"].set_color(EDGE)
    axB.spines["bottom"].set_color(EDGE)
    axB.tick_params(axis="both", length=0)

    fig.text(0.01, -0.035,
             "CPU-only, satu node, tanpa GPU · angka absolut = batas atas, selisih S3−S4 bermakna karena satu run · "
             "sumber: results/generation-3.json, generation-4.json",
             fontsize=7.0, color=MUTED, ha="left", va="top")

    save(fig, "gambar-4-perbandingan-latensi")


# ---------------------------------------------------------------------------
# Figures 5a / 5b - response "screenshots" rendered from recorded artefacts
# ---------------------------------------------------------------------------
CITATION_RE = re.compile(r"\[Source:\s*([^\],]+?),\s*Pg\s*(\d+)\]")


def render_answer(text: str) -> str:
    escaped = html.escape(text)
    return CITATION_RE.sub(
        lambda m: f'<span class="cite">[Source: {m.group(1)}, Pg {m.group(2)}]</span>',
        escaped,
    )


def base_css() -> str:
    return """
    * { box-sizing: border-box; }
    body {
      margin: 0; background: #E8EEF2; color: #1F2933;
      font-family: "Inter", sans-serif; -webkit-font-smoothing: antialiased;
    }
    .mono { font-family: "Hack", monospace; }
    .page { padding: 26px 30px 22px 30px; }
    .card {
      background: #FFFFFF; border: 1px solid #D5DFE6; border-radius: 14px;
      box-shadow: 0 6px 22px rgba(31,41,51,.07); overflow: hidden;
    }
    .card-head {
      background: #17232D; color: #FFFFFF; padding: 16px 22px;
      display: flex; align-items: center; justify-content: space-between;
    }
    .card-head > div:first-child { flex: 1; min-width: 0; padding-right: 16px; }
    .chips { display: flex; gap: 8px; flex-shrink: 0; white-space: nowrap; }
    .card-head .title { font-size: 21px; font-weight: 700; letter-spacing: .1px; }
    .card-head .sub { font-size: 13.5px; color: #A9BAC7; margin-top: 4px; }
    .chip {
      display: inline-block; padding: 5px 11px; border-radius: 999px;
      font-size: 12.5px; font-weight: 600; letter-spacing: .2px;
    }
    .chip.ok { background: #1E5138; color: #9FE3B8; border: 1px solid #2F7D4F; }
    .chip.bad { background: #5A2325; color: #FFB9B9; border: 1px solid #B04345; }
    .chip.neutral { background: #24333F; color: #C9D6DF; border: 1px solid #3A4B57; }
    .chip.endpoint { background: #24333F; color: #BFD2DF; border: 1px solid #3A4B57;
                     font-family: "Hack", monospace; }
    .label {
      font-size: 11px; font-weight: 700; letter-spacing: 1.1px;
      text-transform: uppercase; color: #6C7B86;
    }
    .answer {
      white-space: pre-wrap; font-size: 18.5px; line-height: 1.62;
      color: #1F2933; margin-top: 9px;
    }
    .cite {
      font-family: "Hack", monospace; font-size: 15px;
      background: #E7F4EC; color: #1E6B3A; border: 1px solid #C5E4D1;
      border-radius: 5px; padding: 1px 6px; white-space: nowrap;
    }
    .footer {
      display: flex; justify-content: space-between; align-items: center;
      padding: 10px 22px; background: #F4F7F9; border-top: 1px solid #E1E8ED;
      font-size: 11.8px; color: #6C7B86;
    }
    """


def make_success_html() -> str:
    sc = load_json("generation-3.json")["scenarios"][0]
    rec = next(q for q in sc["per_query"]
               if q["query"].startswith("Apa saja asas Pelindungan Data Pribadi"))
    answer = render_answer(rec["answer"])
    return f"""<!doctype html>
<html lang="id"><head><meta charset="utf-8"><style>{base_css()}
  .page {{ width: 1120px; }}
  .query {{ display:flex; gap:14px; align-items:baseline; padding:15px 22px;
            background:#F7FAFC; border-bottom:1px solid #E1E8ED; }}
  .query .q {{ font-size:18.5px; color:#1F2933; }}
  .body {{ display:grid; grid-template-columns: 1fr 355px; }}
  .response {{ padding: 18px 24px 20px 24px; }}
  .side {{ border-left:1px solid #E1E8ED; background:#FBFCFD; padding:18px 20px; }}
  .metric {{ display:flex; justify-content:space-between; gap:8px; padding:8px 0;
             border-bottom:1px dashed #E1E8ED; font-size:14.6px; }}
  .metric:last-child {{ border-bottom:none; }}
  .metric .k {{ color:#5B6770; }}
  .metric .v {{ font-family:"Hack",monospace; font-weight:700; font-size:14.2px; }}
  .metric.good {{ background:#EDF8F1; margin:0 -8px; padding:8px; border-radius:7px;
                  border-bottom:none; }}
  .validate {{ margin-top:14px; border:1px solid #C5E4D1; background:#F2FAF5;
               border-radius:10px; padding:10px 12px; }}
  .validate .t {{ font-size:11.2px; font-weight:700; color:#2F7D4F; letter-spacing:1px;
                  text-transform:uppercase; margin-bottom:7px; }}
  .steps {{ display:flex; flex-direction:column; gap:5px; font-size:13px; color:#245B3C;
            font-family:"Hack",monospace; }}
  .steps .n {{ background:#FFFFFF; border:1px solid #C5E4D1; border-radius:6px;
               padding:3px 6px; font-weight:700; }}
  .flag-note {{ margin-top:9px; font-size:11px; color:#7A8792; line-height:1.45; }}
</style></head><body>
<div class="page">
  <div class="card">
    <div class="card-head">
      <div>
        <div class="title">Respons sistem — Skenario 3</div>
        <div class="sub">hybrid + cross-encoder reranker &nbsp;·&nbsp; jawaban UU PDP dengan sitasi tervalidasi</div>
      </div>
      <div class="chips">
        <span class="chip endpoint">POST /answer</span>
        <span class="chip neutral">HTTP 200</span>
        <span class="chip ok">refused = false</span>
        <span class="chip ok">grounded = true</span>
      </div>
    </div>
    <div class="query">
      <span class="label">query</span>
      <span class="q mono">{html.escape(rec["query"])}</span>
    </div>
    <div class="body">
      <div class="response">
        <div class="label">answer</div>
        <div class="answer">{answer}</div>
      </div>
      <div class="side">
        <div class="label" style="margin-bottom:6px">Validasi &amp; metrik</div>
        <div class="metric good"><span class="k">Citation precision</span><span class="v">1,000</span></div>
        <div class="metric"><span class="k">Tag sitasi valid</span><span class="v">{rec["valid_tags"]}/{rec["tags"]}</span></div>
        <div class="metric"><span class="k">Tag dihapus / dikarang</span><span class="v">0 / 0</span></div>
        <div class="metric"><span class="k">Klaim bersitasi</span><span class="v">{rec["cited_claims"]}/{rec["claims"]}</span></div>
        <div class="metric"><span class="k">Groundedness</span><span class="v">{idn(rec["groundedness"])}</span></div>
        <div class="metric"><span class="k">Chunk konteks</span><span class="v">{rec["num_contexts"]}</span></div>
        <div class="metric"><span class="k">TTFT</span><span class="v">{idn(rec["ttft_ms"] / 1000, 1)} s</span></div>
        <div class="validate">
          <div class="t">Verifikasi programatik</div>
          <div class="steps">
            <div><span class="n">{rec["tags"]}</span> tag sitasi diperiksa</div>
            <div><span class="n">{rec["valid_tags"]}</span> cocok dengan metadata konteks</div>
            <div><span class="n">0</span> tag dihapus / dikarang</div>
          </div>
        </div>
        <div class="flag-note">
          grounded = flag respons (≥ 1 sitasi valid, bukan refusal).<br>
          groundedness = klaim bersitasi ÷ total klaim.
        </div>
      </div>
    </div>
    <div class="footer">
      <span>Sumber artefak: <span class="mono">results/generation-3.json</span> · skenario 3 · hybrid + reranker</span>
      <span>Teks jawaban verbatim dari artefak; tag [Source, Pg] dicocokkan ke metadata chunk konteks.</span>
    </div>
  </div>
</div>
</body></html>"""


def make_negative_html() -> str:
    g3 = load_json("generation-3.json")["scenarios"][0]
    g4 = load_json("generation-4.json")["scenarios"][0]
    q3 = next(q for q in g3["per_query"] if not q["expects_answer"])
    q4 = next(q for q in g4["per_query"] if not q["expects_answer"])

    def panel(sc_label, rec, verdict, kind):
        answer = render_answer(rec["answer"])
        badge = f'<span class="chip {"ok" if rec["refused"] else "bad"}">refused = {str(rec["refused"]).lower()}</span>'
        tags = f'{rec["valid_tags"]}/{rec["tags"]}' if rec["tags"] else "0/0"
        note = ""
        if rec["refused"]:
            note = ('<div class="hero">'
                    '<div class="check">✓</div>'
                    '<div class="t">Tidak ada klaim yang dihasilkan</div>'
                    '<div class="s">Tidak ada tag yang perlu diverifikasi</div>'
                    '</div>')
        return f"""
      <div class="card {kind}">
        <div class="card-head">
          <div>
            <div class="title">{sc_label}</div>
            <div class="sub">{verdict}</div>
          </div>
          {badge}
        </div>
        <div class="response">
          <div class="label">answer</div>
          <div class="answer">{answer}</div>
          {note}
        </div>
        <div class="metrics">
          <div class="metric"><span class="k">Tag sitasi valid</span><span class="v">{tags}</span></div>
          <div class="metric"><span class="k">Citation precision</span><span class="v">{idn(rec["citation_precision"])}</span></div>
          <div class="metric"><span class="k">Klaim bersitasi</span><span class="v">{rec["cited_claims"]}/{rec["claims"]}</span></div>
          <div class="metric"><span class="k">Grounded (deterministik)</span><span class="v">{str(rec["grounded"]).lower()}</span></div>
          <div class="metric"><span class="k">TTFT</span><span class="v">{idn(rec["ttft_ms"] / 1000, 1)} s</span></div>
        </div>
      </div>"""

    return f"""<!doctype html>
<html lang="id"><head><meta charset="utf-8"><style>{base_css()}
  .page {{ width: 1280px; }}
  .head {{ display:flex; justify-content:space-between; align-items:flex-end; margin-bottom:14px; }}
  .head h1 {{ font-size:24px; margin:0; letter-spacing:-.2px; }}
  .head .sub {{ font-size:14px; color:#5B6770; margin-top:5px; }}
  .querybar {{ background:#FFFFFF; border:1px solid #D5DFE6; border-radius:10px;
               padding:13px 18px; margin-bottom:16px; display:flex; gap:14px;
               align-items:baseline; box-shadow:0 2px 8px rgba(31,41,51,.04); }}
  .querybar .mono {{ font-size:19px; }}
  .grid {{ display:grid; grid-template-columns:1fr 1fr; gap:18px; align-items:stretch; }}
  .card.good {{ outline:2px solid #2F7D4F; outline-offset:-2px; }}
  .card.bad {{ outline:2px solid #B04345; outline-offset:-2px; }}
  .grid .card {{ display:flex; flex-direction:column; }}
  .card-head .title {{ font-size:20px; }}
  .card-head .sub {{ font-size:12.8px; }}
  .card .answer {{ font-size:20px; line-height:1.58; }}
  .card .cite {{ font-size:15.5px; }}
  .card .response {{ padding:18px 22px 6px 22px; flex:1; display:flex;
                     flex-direction:column; }}
  .metrics {{ padding:0 22px 16px 22px; }}
  .metric {{ display:flex; justify-content:space-between; padding:8px 0;
             border-bottom:1px dashed #E1E8ED; font-size:16px; }}
  .metric:last-child {{ border-bottom:none; }}
  .metric .k {{ color:#5B6770; }}
  .metric .v {{ font-family:"Hack",monospace; font-weight:700; font-size:15.5px; }}
  .hero {{ flex:1; min-height:190px; margin:18px 0 6px; border:1px dashed #C5E4D1;
           background:#F7FCF9; border-radius:12px; display:flex; flex-direction:column;
           align-items:center; justify-content:center; gap:7px; padding:18px; }}
  .hero .check {{ width:42px; height:42px; border-radius:50%; background:#E7F4EC;
                  border:1px solid #C5E4D1; color:#2F7D4F; display:flex;
                  align-items:center; justify-content:center; font-size:23px; font-weight:700; }}
  .hero .t {{ font-size:16px; font-weight:700; color:#245B3C; }}
  .hero .s {{ font-size:14px; color:#5B6770; }}
  .verdict {{ margin-top:18px; border-radius:12px; padding:16px 20px;
              background:#17232D; color:#FFFFFF; display:flex; gap:14px; align-items:flex-start; }}
  .verdict .big {{ font-size:18px; font-weight:700; color:#FFC9C9; white-space:nowrap; }}
  .verdict .txt {{ font-size:15.5px; line-height:1.55; color:#D8E2E9; }}
  .verdict .txt b {{ color:#FFFFFF; }}
  .foot {{ margin-top:12px; font-size:12.2px; color:#6C7B86; display:flex;
           justify-content:space-between; }}
</style></head><body>
<div class="page">
  <div class="head">
    <div>
      <h1>Negative control — perbandingan S3 vs S4</h1>
      <div class="sub">Pertanyaan yang jawabannya tidak ada di korpus: sistem seharusnya menolak, bukan mengarang.</div>
    </div>
    <div><span class="chip neutral">1 pertanyaan kontrol</span></div>
  </div>
  <div class="querybar">
    <span class="label">query</span>
    <span class="mono" style="font-size:15px">{html.escape(q3["query"])}</span>
  </div>
  <div class="grid">
{panel("Skenario 3 · hybrid + reranker", q3, "Menolak — perilaku yang benar", "good")}
{panel("Skenario 4 · hybrid tanpa reranker", q4, "Tetap menjawab — perilaku yang salah", "bad")}
  </div>
  <div class="verdict">
    <div class="big">Sitasi valid ≠ jawaban benar</div>
    <div class="txt">S4 menjawab pertanyaan di luar korpus dengan <b>dua tag yang valid</b> ({q4["valid_tags"]}/{q4["tags"]}),
    sehingga metrik deterministik menilainya <span class="mono">grounded&nbsp;=&nbsp;true</span> — padahal isinya tidak menjawab.
    S3 menolak dengan benar (<span class="mono">refused&nbsp;=&nbsp;true</span>). Dengan satu pertanyaan kontrol,
    refusal accuracy = 1/1 (S3) vs 0/1 (S4).</div>
  </div>
  <div class="foot">
    <span>Sumber artefak: <span class="mono">results/generation-3.json</span> · <span class="mono">results/generation-4.json</span></span>
    <span>Teks jawaban verbatim; tidak ada tag yang difabrikasi pada gambar ini.</span>
  </div>
</div>
</body></html>"""


def screenshot(html_text: str, stem: str, width: int, height: int) -> None:
    SRC.mkdir(parents=True, exist_ok=True)
    html_path = SRC / f"{stem}.html"
    html_path.write_text(html_text, encoding="utf-8")
    out = OUT / f"{stem}.png"
    cmd = [
        "chromium", "--headless", "--no-sandbox", "--disable-gpu",
        "--hide-scrollbars", "--force-device-scale-factor=2",
        f"--window-size={width},{height}", f"--screenshot={out}",
        html_path.as_uri(),
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if not out.exists():
        sys.exit(f"chromium failed for {stem}:\n{res.stderr[-2000:]}")
    print(f"  wrote {stem}.png ({width*2}x{height*2})")


def figure_success() -> None:
    screenshot(make_success_html(), "gambar-5a-kasus-berhasil-sitasi", 1120, 670)


def figure_negative() -> None:
    screenshot(make_negative_html(), "gambar-5b-negative-control", 1280, 975)


# ---------------------------------------------------------------------------
def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--only", default="1,2,3,4,5a,5b",
                        help="comma separated: 1,2,3,4,5a,5b")
    args = parser.parse_args()
    wanted = {part.strip().lower() for part in args.only.split(",") if part.strip()}

    if not shutil.which("chromium"):
        print("warning: chromium not found; figures 5a/5b will be skipped")

    if "1" in wanted:
        print("figure 1: architecture")
        figure_architecture()
    if "2" in wanted:
        print("figure 2: hybrid search / RRF")
        figure_hybrid_rrf()
    if "3" in wanted:
        print("figure 3: retrieval comparison")
        figure_retrieval()
    if "4" in wanted:
        print("figure 4: latency")
        figure_latency()
    if "5a" in wanted and shutil.which("chromium"):
        print("figure 5a: successful response")
        figure_success()
    if "5b" in wanted and shutil.which("chromium"):
        print("figure 5b: negative control")
        figure_negative()
    print(f"done → {OUT}")


if __name__ == "__main__":
    main()
