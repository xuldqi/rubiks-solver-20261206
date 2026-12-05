// Whole-cube rotations, written for this entry from the facelet geometry the
// competition documents (faces U, R, F, D, L, B; each face's picture seen from
// outside with U up, F at the bottom of U's picture and at the top of D's).
//
// A rotation is a 3x3 signed permutation matrix (determinant +1) applied to
// the 3D position and normal of every facelet. Rotating the cube changes
// which pair of opposite faces plays the role of U/D in the two-phase
// search, so the same cube searched under different rotations explores
// different phase-1 subgroups and finds different (often shorter) solutions.
// A move found on the rotated cube maps back to the original cube by sending
// its face through the inverse face map; the power is unchanged, because a
// rotation preserves clockwise vs counter-clockwise.

import { Cube, FACES } from './cube.mjs';

// 3D position of a facelet: face f (0..5 = U, R, F, D, L, B), row r, col c.
const faceletPos = (f, r, c) => {
  switch (f) {
    case 0: return [c - 1, 1, r - 1]; // U: rows B->F, cols L->R
    case 1: return [1, 1 - r, 1 - c]; // R: rows U->D, cols F->B
    case 2: return [c - 1, 1 - r, 1]; // F: rows U->D, cols L->R
    case 3: return [c - 1, -1, 1 - r]; // D: rows F->B, cols L->R
    case 4: return [-1, 1 - r, c - 1]; // L: rows U->D, cols B->F
    case 5: return [1 - c, 1 - r, -1]; // B: rows U->D, cols R->L
    default: throw new Error('bad face');
  }
};
const FACE_NORMAL = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
const key = (p) => p.join(',');

/** Builds a rotation from a matrix (a function [x, y, z] => [x, y, z]). */
export function makeRotation(mat) {
  const slotOf = new Map();
  for (let f = 0; f < 6; f++) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        slotOf.set(key(faceletPos(f, r, c)) + '|' + key(FACE_NORMAL[f]), f * 9 + r * 3 + c);
      }
    }
  }
  // perm[s] = the slot the facelet at slot s moves to.
  const perm = new Array(54);
  for (let f = 0; f < 6; f++) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const s = f * 9 + r * 3 + c;
        const to = slotOf.get(key(mat(faceletPos(f, r, c))) + '|' + key(mat(FACE_NORMAL[f])));
        if (to === undefined) throw new Error('rotation maps a facelet nowhere');
        perm[s] = to;
      }
    }
  }
  // faceMap[f] = the face the old face f becomes; invFaceMap is its inverse.
  const faceMap = new Array(6);
  for (let f = 0; f < 6; f++) {
    const n = mat(FACE_NORMAL[f]);
    faceMap[f] = FACE_NORMAL.findIndex((m) => m[0] === n[0] && m[1] === n[1] && m[2] === n[2]);
  }
  const invFaceMap = new Array(6);
  for (let f = 0; f < 6; f++) invFaceMap[faceMap[f]] = f;
  return {
    /** The facelet string of the same cube with its faces relabelled by this
     * rotation: the facelet at a slot moves to the slot the rotation sends it
     * to, and its colour letter is relabelled with the face (so the centre
     * slots still name their own faces, as the format requires). */
    rotateFacelets(s) {
      const out = new Array(54);
      for (let i = 0; i < 54; i++) out[perm[i]] = FACES[faceMap[FACES.indexOf(s[i])]];
      return out.join('');
    },
    /** A move number of the rotated cube as a move number of the original. */
    unmapMove(m) {
      return invFaceMap[(m / 3) | 0] * 3 + (m % 3);
    },
  };
}

// The three rotations whose U/D axes are the three opposite-face pairs:
// identity (U/D), a quarter turn about Z (R/L becomes U/D), a quarter turn
// about X (F/B becomes U/D).
export const ORIENTATIONS = [
  makeRotation(([x, y, z]) => [x, y, z]),
  makeRotation(([x, y, z]) => [-y, x, z]),
  makeRotation(([x, y, z]) => [x, -z, y]),
];

/** Solves `cube` under each orientation and returns the shortest solution. */
export function solveMultiOrientation(cube, solveOne, budgetPerOrientation) {
  let best = null;
  for (const rot of ORIENTATIONS) {
    const rotated = Cube.fromFacelets(rot.rotateFacelets(cube.toFacelets()));
    if (rotated === null) throw new Error('rotated cube is not a cube');
    const { moves } = solveOne(rotated, budgetPerOrientation);
    if (moves !== null && (best === null || moves.length < best.length)) {
      best = moves.map((m) => rot.unmapMove(m));
      if (best.length <= 14) break; // already full points on every instance
    }
  }
  return best;
}
export { FACES };
