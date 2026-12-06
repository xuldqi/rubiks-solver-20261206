// Entry point for rubiks-cube-solver-01-run-20261206: reads every instance
// of a set in one run and writes its answer.
//
//   node main.ts            (reads /input, writes /output, as the grader runs it)
//   MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Each cube is solved under all three axes (orient.mjs) with the same node
// budget per axis, and the shortest solution wins. The budget is counted in
// search nodes, never in wall-clock time, so two executions write identical
// bytes. Local run on the practice set:
//   MAKEFUN_INPUT_DIR=$KIT/practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { solveOriented } from './orient.mjs';

// Search nodes spent per cube per axis. Ten cubes, three axes, one 60 s
// wall for the whole set: this keeps the set well inside the budget on a
// 1-CPU sandbox while leaving room for a harder final set.
const NODES_PER_AXIS = 10000000;

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
initTables();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const cube = Cube.fromFacelets(facelets);
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  let { moves } = solveOriented(facelets, NODES_PER_AXIS);
  if (moves === null) {
    // Safety net: a plain first-solution search on the one axis, still
    // deterministic (node-counted), so no cube is ever left unanswered.
    ({ moves } = solve(cube, { maxLength: 22, first: true, nodes: 20000000 }));
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
