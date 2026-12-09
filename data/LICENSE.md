# Corpus licensing

The code in `code/` is MIT (see the repository `LICENSE`). The documents under
`data/` carry their own terms and are **not** MIT.

| File | Source | Terms |
| --- | --- | --- |
| `sample_docs/legal_uu_pdp_2022.md` | Undang-Undang No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (text converted PDF → Markdown) | Indonesian statutes are not protected by copyright — UU No. 28/2014 Pasal 42 |
| `raw/uu_pdp_2022.pdf` | Same statute, as downloaded | same as above |
| `sample_docs/os_virtual_memory.md` | 17 English Wikipedia articles (virtual memory, paging, TLB, MMU, page fault, …) | **CC BY-SA 4.0** — attribution and the full list of source URLs are embedded in the file header |
| `sample_docs/os_paging_overview.pdf` | Original synthetic 2-page fixture written for this project | MIT, same as the code |
| `eval/` | Evaluation harness and anchor-based ground truth written for this project | MIT, same as the code |

## CC BY-SA 4.0 note

`sample_docs/os_virtual_memory.md` is a derivative of Wikipedia articles, so it
is redistributed under CC BY-SA 4.0. Keep the attribution header intact when
redistributing, and do not relicense this file under MIT.

## Rebuilding

The corpus is derived data. `code/scripts/fetch_corpus.py` rebuilds
`sample_docs/` from the public sources; `raw/` holds the downloaded originals.
