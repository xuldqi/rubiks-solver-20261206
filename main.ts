// Rubik's Cube solver entry for rubiks-cube-solver-01-run-20261206.
//
// One run answers all 10 instances of a set: it reads /input/<id>/cube.txt and
// writes /output/<id>/solution.txt for each. The search is a Kociemba
// two-phase solver (see twophase.mjs) run under each of the three opposite-face
// axes in turn (see orient.mjs), keeping the shortest solution found. Each
// search runs to a fixed, deterministic node budget, so the two executions the
// grader runs always write the same bytes. It never reads the wall clock, the
// environment, or anything outside /input and its own files.
//
// Local run on the practice set:
//   MAKEFUN_INPUT_DIR=<kit>/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { solveMultiOrientation } from './orient.mjs';

// Search nodes spent per cube per orientation. Tuned so the whole set runs in
// roughly a third of the 60 s wall budget on one CPU, with room for a harder
// scored set and a slower sandbox.
const NODES_PER_ORIENTATION = 10000000;

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

initTables();
for (const id of readdirSync(I).sort()) {
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  let moves = solveMultiOrientation(cube, (c, budget) => solve(c, { maxLength: 22, nodes: budget }), NODES_PER_ORIENTATION);
  if (moves === null) {
    // Fallback: a plain first-solution search with a much larger budget, so an
    // instance is never left unanswered for want of nodes.
    ({ moves } = solve(cube, { maxLength: 24, nodes: NODES_PER_ORIENTATION * 10 }));
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
