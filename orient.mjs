// Solving under three axes, for rubiks-cube-solver-01-run-20261206.
//
// The two-phase search orients the cube against one axis (U/D): its phase
// 1 subgroup is <U, D, R2, F2, L2, B2>, so the solutions it finds depend on
// which pair of opposite faces is up. The same search run under each of the
// three opposite-face axes in turn (U/D, R/L, F/B as the up axis) finds
// different solutions, and the shortest of the three wins.
//
// A whole-cube rotation is built from the facelet geometry, not from a
// table: each facelet sits at a 3D position (its face's normal, plus its row
// and column offsets as the face is seen from outside), a rotation moves
// that position, and the facelet lands on whichever face's picture holds
// the moved position. The stickers it carries are renamed by the face they
// now sit on, so the rotated string stays a valid cube.txt. Moves found on
// a rotated cube are mapped back through the inverse face map — a turn of
// the face now sitting where a face was is a turn of that face, same power,
// since a rotation preserves handedness — and every mapped solution is
// checked against the original cube before it is kept.

import { Cube, FACES, moveName } from './cube.mjs';
import { solve } from './twophase.mjs';

// Faces in FACES order, with their outward normal and the 3D directions of
// increasing row and column in the face's picture (the header of cube.mjs):
// rows run B to F on U, F to B on D, U to D elsewhere; columns run L to R
// on U, F and D, F to B on R, B to F on L, R to L on B.
const NORMAL = [
  [0, 1, 0], [1, 0, 0], [0, 0, 1],
  [0, -1, 0], [-1, 0, 0], [0, 0, -1],
];
const ROW_DIR = [
  [0, 0, 1], [0, -1, 0], [0, -1, 0],
  [0, 0, -1], [0, -1, 0], [0, -1, 0],
];
const COL_DIR = [
  [1, 0, 0], [0, 0, -1], [1, 0, 0],
  [1, 0, 0], [0, 0, 1], [-1, 0, 0],
];

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const same = (a, b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
const add = (a, b, s = 1) => [a[0] + s * b[0], a[1] + s * b[1], a[2] + s * b[2]];

// The three rotations, as maps on [x, y, z]: the identity (U/D up), R up
// (+90 degrees about the F axis: R goes to U, U to L, F stays F), and F up
// (-90 degrees about the R axis: F goes to U, U to B, R stays R).
const ROTATIONS = [
  { name: 'U/D', map: ([x, y, z]) => [x, y, z] },
  { name: 'R/L', map: ([x, y, z]) => [-y, x, z] },
  { name: 'F/B', map: ([x, y, z]) => [x, z, -y] },
];

/**
 * For a rotation, the facelet permutation, the move face map, and the colour
 * relabelling. perm[i] is where the facelet at index i moves to; oldFace[nf]
 * is the face that now sits where face nf was, so a move of face nf on the
 * rotated cube is a move of face oldFace[nf] on the original, same power;
 * relabel[of] is the face the old face of now answers to, so the stickers it
 * carries are renamed by it — the centres move with the rotation, and
 * renaming their colours by the face they now sit on keeps the string a
 * valid cube.txt. The rotated string reads
 * newString[perm[i]] = relabel[oldString[i]].
 */
function rotationMaps(rot) {
  const perm = new Array(54);
  const oldFace = new Array(6);
  for (let f = 0; f < 6; f++) {
    const n2 = rot.map(NORMAL[f]);
    const nf = NORMAL.findIndex((n) => same(n, n2));
    oldFace[nf] = f;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const p = add(add(NORMAL[f], ROW_DIR[f], r - 1), COL_DIR[f], c - 1);
        const q = rot.map(p);
        // The facelet's offset inside its new face, read off against that
        // face's own row and column directions.
        const off = [q[0] - NORMAL[nf][0], q[1] - NORMAL[nf][1], q[2] - NORMAL[nf][2]];
        const nr = 1 + dot(off, ROW_DIR[nf]);
        const nc = 1 + dot(off, COL_DIR[nf]);
        if (nr < 0 || nr > 2 || nc < 0 || nc > 2) throw new Error('bad rotation');
        perm[f * 9 + r * 3 + c] = nf * 9 + nr * 3 + nc;
      }
    }
  }
  if (new Set(perm).size !== 54 || oldFace.some((v) => v === undefined)) throw new Error('bad rotation');
  const relabel = new Array(6);
  for (let nf = 0; nf < 6; nf++) relabel[oldFace[nf]] = nf;
  return { perm, oldFace, relabel };
}

const AXES = ROTATIONS.map((rot) => ({ name: rot.name, ...rotationMaps(rot) }));

export { AXES, rotateFacelets, mapMove };

function rotateFacelets(s, perm, relabel) {
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[perm[i]] = FACES[relabel[FACES.indexOf(s[i])]];
  return out.join('');
}

const mapMove = (oldFace, m) => oldFace[(m / 3) | 0] * 3 + (m % 3);

/**
 * The shortest solution of the cube the three axes find, each with a node
 * budget of `nodes` per axis. {moves, nodes, axis}; moves null when no axis
 * found one. Deterministic: node budgets only, never the clock.
 */
export function solveOriented(facelets, nodes) {
  const original = Cube.fromFacelets(facelets);
  if (original === null) return { moves: null, nodes: 0, axis: null };
  let best = null;
  let bestAxis = null;
  let spent = 0;
  for (const axis of AXES) {
    const cube = Cube.fromFacelets(rotateFacelets(facelets, axis.perm, axis.relabel));
    if (cube === null) continue;
    const { moves, nodes: used } = solve(cube, { maxLength: 22, nodes });
    spent += used;
    if (moves === null) continue;
    const mapped = moves.map((m) => mapMove(axis.oldFace, m));
    if (!original.clone().apply(mapped).isSolved()) continue;
    if (best === null || mapped.length < best.length) {
      best = mapped;
      bestAxis = axis.name;
    }
  }
  return { moves: best, nodes: spent, axis: bestAxis };
}

export { moveName };
