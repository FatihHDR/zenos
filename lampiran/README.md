# Lampiran — Gambar untuk Tugas Akhir

Seluruh gambar di folder ini dihasilkan ulang dari artefak pengukuran di `results/`
oleh [`scripts/make_figures.py`](../scripts/make_figures.py). Tidak ada angka yang
diketik manual: grafik membaca `results/scenarios-*.json` dan
`results/generation-*.json`, sedangkan teks jawaban pada Gambar 5a/5b diambil
verbatim dari artefak yang sama.

## Daftar berkas

| Berkas | Isi | Format |
| --- | --- | --- |
| `gambar-1-arsitektur-pipeline.png` | Diagram arsitektur pipeline Zenos end-to-end: ingestion → Qdrant → retrieval → rerank → generasi → validasi sitasi, plus sakelar ablasi dan harness evaluasi | PNG 300 dpi + SVG |
| `gambar-2-hybrid-search-rrf.png` | Skema hybrid search di Qdrant (prefetch dense + sparse → `Fusion.RRF`, k=60), dilengkapi contoh perhitungan RRF | PNG 300 dpi + SVG |
| `gambar-3-perbandingan-retrieval.png` | Grafik batang Recall@5 dan MRR@5 untuk keempat skenario, dengan garis target PRD 0,90 | PNG 300 dpi + SVG |
| `gambar-4-perbandingan-latensi.png` | Perbandingan TTFT S3 vs S4: dekomposisi retrieval+rerank vs LLM, serta mean vs p95 | PNG 300 dpi + SVG |
| `gambar-5a-kasus-berhasil-sitasi.png` | Tangkapan respons S3 untuk pertanyaan UU PDP: 8 tag `[Source: …, Pg …]`, semuanya tervalidasi | PNG 300 dpi |
| `gambar-5b-negative-control.png` | Negative control: S3 menolak dengan benar vs S4 tetap menjawab dengan dua sitasi valid | PNG 300 dpi |

Berkas `.svg` disediakan untuk Gambar 1–4 agar bisa diperbesar tanpa pecah saat
dicetak. Sumber HTML untuk Gambar 5a/5b ada di [`sumber/`](sumber/).

## Saran caption

* **Gambar L.1** — Arsitektur pipeline Zenos end-to-end. Fase ingestion berjalan
  offline, sedangkan fase retrieval dan generasi berjalan per permintaan. Dua
  komponen yang diuji secara terpisah adalah fusi RRF dan cross-encoder reranker.
* **Gambar L.2** — Skema hybrid search dan Reciprocal Rank Fusion di Qdrant.
  Pencarian dense dan sparse dijalankan sebagai prefetch paralel (top-25),
  lalu digabung dengan `Fusion.RRF` (k = 60) sebelum reranking.
* **Gambar L.3** — Perbandingan Recall@5 dan MRR@5 pada empat skenario retrieval
  (n = 8 pertanyaan relevan). Tidak ada skenario yang mencapai target Recall@5
  PRD sebesar 0,90; ablasi reranker (S3 − S4) menaikkan Recall@5 sebesar 0,124.
* **Gambar L.4** — Perbandingan latensi TTFT Skenario 3 dan Skenario 4. Reranker
  lokal menyumbang sekitar 55 detik dari TTFT S3; bahkan pada S4, LLM saja sudah
  membutuhkan 4,1 detik sampai token pertama.
* **Gambar L.5(a)** — Contoh respons berhasil Skenario 3: pertanyaan UU PDP
  dijawab dengan delapan tag sitasi yang seluruhnya cocok dengan metadata chunk
  konteks (citation precision = 1,000).
* **Gambar L.5(b)** — Negative control: S3 menolak pertanyaan yang tidak ada
  jawabannya di korpus, sedangkan S4 menjawabnya dengan dua tag yang valid.
  Kasus ini memperlihatkan bahwa sitasi valid tidak otomatis berarti jawaban benar.

## Angka yang dipakai

Sumber: `results/scenarios-1-2.json`, `results/scenarios-3.json`,
`results/scenarios-4.json`, `results/generation-3.json`, `results/generation-4.json`.

| Skenario | Mode | Reranker | Recall@5 | MRR@5 | MRR@25 |
| --- | --- | --- | ---: | ---: | ---: |
| S1 | dense | ya | 0,812 | 0,692 | 0,535 |
| S2 | sparse | ya | 0,812 | 0,688 | 0,596 |
| S3 | hybrid | ya | 0,812 | 0,681 | 0,623 |
| S4 | hybrid | tidak | 0,688 | 0,594 | 0,623 |

| Metrik latensi (mean) | S3 | S4 |
| --- | ---: | ---: |
| Retrieval + rerank | 55,3 s | 1,5 s |
| LLM → token pertama | 12,0 s | 4,1 s |
| **TTFT total** | **67,3 s** | **5,7 s** |
| TTFT p95 | 99,5 s | 15,4 s |

## Catatan penyajian

1. **Gambar 5a/5b adalah render dari artefak, bukan tangkapan layar langsung.**
   Keduanya direkonstruksi dari `results/generation-3.json` dan
   `results/generation-4.json` memakai Chromium headless. Seluruh teks jawaban
   diambil apa adanya dari JSON; tidak ada jawaban atau nilai yang difabrikasi
   untuk gambar. Jika pembimbing meminta bukti tangkapan layar Swagger UI secara
   langsung, jalankan API (`python scripts/serve.py --port 8010`) lalu tangkap
   `/docs`; hasilnya akan sama karena endpoint dan artefak berasal dari pipeline
   yang sama.
2. **Gambar 5a menampilkan angka apa adanya.** Citation precision 1,000 (8/8 tag)
   memang berarti tidak ada sitasi yang dikarang, tetapi groundedness hanya
   0,471 (8/17 klaim) karena sejumlah kalimat penjelas tidak diberi tag. Ini
   konsisten dengan temuan di `results/scenarios-3-4.md`.
3. **Gambar 5b menampilkan batas metrik deterministik.** S4 menjawab negative
   control dengan dua tag valid, sehingga `grounded = true` — padahal isinya
   tidak menjawab pertanyaan yang diajukan.
4. **Ukuran cetak.** Gambar 1 dan 2 paling terbaca jika disisipkan selebar
   halaman (lanskap ±24 cm). Gambar 3 dan 4 dirancang untuk lebar kolom teks
   (±16 cm). Gambar 5a/5b juga nyaman pada lebar 16 cm; teks jawabannya
   berukuran sekitar 8 pt pada lebar tersebut.
5. **Jangan mengedit PNG secara manual** jika ingin memperbarui angka atau teks:
   ubah sumbernya, lalu jalankan ulang skrip.

## Reproduksi

```bash
# prasyarat: matplotlib, Chromium, font Inter dan Hack
python scripts/make_figures.py                 # semua gambar
python scripts/make_figures.py --only 3,4      # hanya grafik
python scripts/make_figures.py --only 5a,5b    # hanya tangkapan respons
```

Keluaran ditulis ke `lampiran/`. HTML sumber untuk tangkapan respons ditulis ke
`lampiran/sumber/`.
