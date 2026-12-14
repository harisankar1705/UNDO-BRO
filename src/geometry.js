/**
 * 2D convex polygon geometry utilities for slicing and hit-testing puzzle pieces.
 */

const EPS = 1e-6;

export function polygonArea(pts) {
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) * 0.5;
}

export function polygonCentroid(pts) {
  let signedArea = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    const cross = a.x * b.y - b.x * a.y;
    signedArea += cross;
    cx += (a.x + b.x) * cross;
    cy += (a.y + b.y) * cross;
  }
  signedArea *= 0.5;
  if (Math.abs(signedArea) < EPS) {
    let sx = 0;
    let sy = 0;
    for (const p of pts) {
      sx += p.x;
      sy += p.y;
    }
    return { x: sx / pts.length, y: sy / pts.length };
  }
  return {
    x: cx / (6 * signedArea),
    y: cy / (6 * signedArea),
  };
}

export function pointInPolygon(pt, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x;
    const yi = pts[i].y;
    const xj = pts[j].x;
    const yj = pts[j].y;
    const intersect =
      yi > pt.y !== yj > pt.y &&
      pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function worldToImage(wx, wy, piece) {
  const dx = wx - piece.x;
  const dy = wy - piece.y;
  const cos = Math.cos(-piece.rotation);
  const sin = Math.sin(-piece.rotation);
  return {
    x: dx * cos - dy * sin + piece.centroid.x,
    y: dx * sin + dy * cos + piece.centroid.y,
  };
}

export function imageToWorld(ix, iy, piece) {
  const dx = ix - piece.centroid.x;
  const dy = iy - piece.centroid.y;
  const cos = Math.cos(piece.rotation);
  const sin = Math.sin(piece.rotation);
  return {
    x: dx * cos - dy * sin + piece.x,
    y: dx * sin + dy * cos + piece.y,
  };
}

function segmentIntersect(p1, p2, p3, p4) {
  const denom = (p1.x - p2.x) * (p3.y - p4.y) - (p1.y - p2.y) * (p3.x - p4.x);
  if (Math.abs(denom) < EPS) return null;

  const t = ((p1.x - p3.x) * (p3.y - p4.y) - (p1.y - p3.y) * (p3.x - p4.x)) / denom;
  const u = -((p1.x - p2.x) * (p1.y - p3.y) - (p1.y - p2.y) * (p1.x - p3.x)) / denom;

  if (t >= -EPS && t <= 1 + EPS && u >= -EPS && u <= 1 + EPS) {
    return {
      x: p1.x + t * (p2.x - p1.x),
      y: p1.y + t * (p2.y - p1.y),
      t: Math.max(0, Math.min(1, t)),
    };
  }
  return null;
}

/**
 * Finds intersection points between segment (a -> b) and a convex polygon's boundary.
 * Returns null if the segment does not cleanly cross through the polygon.
 */
export function findCutIntersections(pts, a, b) {
  const hits = [];
  for (let i = 0; i < pts.length; i++) {
    const p3 = pts[i];
    const p4 = pts[(i + 1) % pts.length];
    const hit = segmentIntersect(a, b, p3, p4);
    if (hit) {
      // Deduplicate near-vertex hits
      const dup = hits.some((h) => Math.hypot(h.x - hit.x, h.y - hit.y) < 1.5);
      if (!dup) hits.push(hit);
    }
  }
  if (hits.length < 2) return null;
  hits.sort((h1, h2) => h1.t - h2.t);
  return [hits[0], hits[hits.length - 1]];
}

/**
 * Splits a convex polygon by the infinite line passing through a -> b,
 * only if the segment a -> b actually crosses through the polygon.
 * Returns [polyLeft, polyRight] or null if no valid split.
 */
export function splitPolygonBySegment(pts, a, b, minArea = 900) {
  const hits = findCutIntersections(pts, a, b);
  if (!hits) return null;

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (Math.hypot(dx, dy) < 8) return null;

  const side = (p) => dx * (p.y - a.y) - dy * (p.x - a.x);

  const left = [];
  const right = [];

  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    const sCurr = side(curr);
    const sNext = side(next);

    if (sCurr >= -EPS) left.push(curr);
    if (sCurr <= EPS) right.push(curr);

    // Edge crosses the line
    if ((sCurr > EPS && sNext < -EPS) || (sCurr < -EPS && sNext > EPS)) {
      const t = sCurr / (sCurr - sNext);
      const inter = {
        x: curr.x + t * (next.x - curr.x),
        y: curr.y + t * (next.y - curr.y),
      };
      left.push(inter);
      right.push(inter);
    }
  }

  const cleanLeft = dedupePolygon(left);
  const cleanRight = dedupePolygon(right);

  if (cleanLeft.length < 3 || cleanRight.length < 3) return null;
  if (polygonArea(cleanLeft) < minArea || polygonArea(cleanRight) < minArea) return null;

  return [cleanLeft, cleanRight];
}

function dedupePolygon(pts) {
  const out = [];
  for (const p of pts) {
    if (out.length === 0 || Math.hypot(out[out.length - 1].x - p.x, out[out.length - 1].y - p.y) > 0.5) {
      out.push({ x: p.x, y: p.y });
    }
  }
  if (out.length > 1 && Math.hypot(out[0].x - out[out.length - 1].x, out[0].y - out[out.length - 1].y) <= 0.5) {
    out.pop();
  }
  return out;
}
