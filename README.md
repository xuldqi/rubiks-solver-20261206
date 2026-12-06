# Rubik's Cube solver — rubiks-cube-solver-01-run-20261206

A Kociemba two-phase solver written from the kit's specification for the
6 December 2026 run of rubiks-cube-solver-01 ($150, 50 paid places).
Rebuilt inside the competition window (session started 2026-12-06 08:05 CST).

## How it works

- `cube.mjs` — the cubie model (corner/edge permutation + orientation), the
  facelet-string parser for the competition's Kociemba order (U, R, F, D, L, B),
  and the 18 moves in the half-turn metric.
- `twophase.mjs` — Kociemba's two-phase algorithm: phase 1 searches (iterative
  deepening, with slice/flip and slice/twist pruning tables) for a sequence
  that brings the cube into the subgroup `<U, D, R2, F2, L2, B2>`; phase 2
  solves inside that subgroup with its own pruning tables. All move and
  pruning tables are built from the coordinates at startup, once. The search
  keeps looking for shorter solutions until a fixed, deterministic node budget
  is spent — never the wall clock — so two executions write identical bytes.
- `orient.mjs` — the same search is run under each of the three opposite-face
  axes in turn (U/D, R/L, F/B as the up axis), because each axis has its own
  phase-1 subgroup and finds different solutions; the shortest of the three
  wins. Whole-cube rotations are built from the facelet geometry (each
  facelet's 3D position, rotated, then read off against its new face's own
  row/column directions), the stickers it carries are renamed by the face
  they now sit on so the rotated string stays a valid cube.txt, and moves
  found on a rotated cube are mapped back through the inverse face map and
  checked against the original cube before they are kept.
- `main.ts` — the entry point: reads `/input/<id>/cube.txt`, writes
  `/output/<id>/solution.txt` for all 10 instances in one run. Search budget
  is 10,000,000 nodes per cube per axis.

## Local practice result (new practice set, round 34540713)

| | this entry | house baseline two-phase 1.0.0 |
|---|---|---|
| score (of 1,000,000) | **692,470** | 585,405 |
| instances answered | 10 / 10 | 10 / 10 |
| passed | 1 | 1 |
| average solution length | 19.2 moves | 21.7 moves |
| wall time per execution | 16.1 s / 15.6 s of 60 s (27%) | ~3 s |

Per-instance points: i001 767,313 · i002 592,000 · i003 698,615 ·
i004 592,000 · i005 767,313 · i006 634,349 · i007 712,000 · i008 755,556 ·
i009 650,000 · i010 755,556. Verified with the kit's own scorer and with
`grade-local --driver process`: both executions inside a third of the wall,
L1 regrade reproduced byte for byte (deterministic). Entry size 28,775 bytes
over 5 files (LICENSE excluded from the count as a starter file kept
unchanged), far under the 1 MiB cap.

## Reproduce

```sh
KIT=<path to the kit>
MAKEFUN_INPUT_DIR=$KIT/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
MAKEFUN_OUTPUT_DIR=out MAKEFUN_REFERENCE_DIR=$KIT/practice/reference \
  MAKEFUN_SCORES_DIR=scores node $KIT/program/scorer/score.ts
```

## Submission

Badge line to fill in at submit time (new slug for this run):

<!-- make.fun: rubiks-cube-solver-01-run-20261206 -->

Build: Node 22, no dependencies, no network, no secrets.
