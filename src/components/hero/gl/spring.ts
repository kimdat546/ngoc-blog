/**
 * Small CPU spring–damper grid that the grass reads as a displacement texture.
 * Each cell: lateral offset x (pushed apart / swept along), a "flat" amount
 * (pressed down) and velocities. A brush pushes cells away from its centre and
 * drags them along the stroke; a hold value softens the spring for a moment so
 * the grass stays down a little before springing back. Neighbours diffuse so
 * the disturbance spreads softly.
 */
export class SpringGrid {
  readonly nx: number;
  readonly ny: number;
  private x: Float32Array;
  private vx: Float32Array;
  private f: Float32Array;
  private vf: Float32Array;
  private hold: Float32Array;
  private glow: Float32Array;
  private tmp: Float32Array;
  /** RGBA float texels: x (−1..1), flat (0..1), press (0..1), glow trail (0..1, slow decay) */
  readonly out: Float32Array;
  settled = true;
  private acc = 0;
  private brushQ: { x: number; y: number; vx: number; vy: number; r: number; trail: boolean }[] = [];

  constructor(nx = 64, ny = 24) {
    this.nx = nx;
    this.ny = ny;
    const n = nx * ny;
    this.x = new Float32Array(n);
    this.vx = new Float32Array(n);
    this.f = new Float32Array(n);
    this.vf = new Float32Array(n);
    this.hold = new Float32Array(n);
    this.glow = new Float32Array(n);
    this.tmp = new Float32Array(n);
    this.out = new Float32Array(n * 4);
  }

  /**
   * Queue a brush stamp in grid units (cells). sweep = −1..1 drag along the
   * stroke, press = 0..0.45 extra flattening for fast strokes, r = radius in cells.
   */
  brush(cx: number, cy: number, sweep: number, press: number, r: number, trail = true) {
    this.brushQ.push({ x: cx, y: cy, vx: sweep, vy: press, r, trail });
    this.settled = false;
  }

  /** aspect = cell height / cell width in screen px (to make the brush round). */
  step(dt: number, aspect: number) {
    if (this.settled && !this.brushQ.length) return false;
    dt = Math.min(dt, 1 / 15);
    const { nx, ny, x, vx, f, vf, hold, glow } = this;

    // apply brush stamps (target-seeking force + velocity drag)
    for (const b of this.brushQ) {
      const r = b.r;
      const ry = r / aspect;
      const x0 = Math.max(0, Math.floor(b.x - r)), x1 = Math.min(nx - 1, Math.ceil(b.x + r));
      const y0 = Math.max(0, Math.floor(b.y - ry)), y1 = Math.min(ny - 1, Math.ceil(b.y + ry));
      for (let j = y0; j <= y1; j++) {
        for (let i = x0; i <= x1; i++) {
          const dx = i + 0.5 - b.x, dy = (j + 0.5 - b.y) * aspect;
          const d = Math.hypot(dx, dy) / r;
          if (d >= 1) continue;
          const w = 1 - d * d * (3 - 2 * d); // smoothstep falloff
          const k = j * nx + i;
          // part outward from the centre (mostly sideways) …
          const side = dx / (Math.abs(dx) + 0.35 * r);
          const tx = side * w + b.vx * w;
          x[k] += (tx - x[k]) * Math.min(1, w * 0.55);
          // … and press down, more when sweeping fast
          const tf = w * Math.min(1, 0.55 + b.vy);
          if (tf > f[k]) f[k] += (tf - f[k]) * 0.5;
          hold[k] = Math.max(hold[k], w);
          if (b.trail) glow[k] = Math.max(glow[k], w);
        }
      }
    }
    this.brushQ.length = 0;

    this.acc += dt;
    const h = 1 / 60;
    let energy = -1;
    while (this.acc >= h) {
      this.acc -= h;
      energy = 0;
      for (let k = 0; k < x.length; k++) {
        const soft = 1 - 0.85 * hold[k];
        const kx = 70 * soft + 6;
        const kf = 40 * soft + 3;
        const cx = 2 * Math.sqrt(kx) * 0.82;
        const cf = 2 * Math.sqrt(kf) * 0.95;
        vx[k] += (-kx * x[k] - cx * vx[k]) * h;
        vf[k] += (-kf * f[k] - cf * vf[k]) * h;
        x[k] += vx[k] * h;
        f[k] = Math.max(0, f[k] + vf[k] * h);
        hold[k] = Math.max(0, hold[k] - h / 0.55);
        glow[k] *= 1 - h / 1.8;
        energy += Math.abs(x[k]) + Math.abs(vx[k]) + f[k] + hold[k] + glow[k] * 0.2;
      }
      // diffuse to neighbours (soft spreading wave)
      this.diffuse(x, 0.12);
      this.diffuse(f, 0.08);
    }
    for (let k = 0, o = 0; k < x.length; k++, o += 4) {
      this.out[o] = x[k];
      this.out[o + 1] = f[k];
      this.out[o + 2] = Math.min(1, Math.abs(x[k]) * 0.6 + f[k] * 0.7);
      this.out[o + 3] = glow[k];
    }
    if (energy >= 0 && energy < 2e-4 * x.length) {
      this.settled = true;
      this.out.fill(0);
      x.fill(0); vx.fill(0); f.fill(0); vf.fill(0); hold.fill(0); glow.fill(0);
    }
    return true;
  }

  private diffuse(a: Float32Array, rate: number) {
    const { nx, ny, tmp } = this;
    tmp.set(a);
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        const l = i > 0 ? tmp[k - 1] : tmp[k];
        const r = i < nx - 1 ? tmp[k + 1] : tmp[k];
        const u = j > 0 ? tmp[k - nx] : tmp[k];
        const d = j < ny - 1 ? tmp[k + nx] : tmp[k];
        a[k] = tmp[k] + rate * ((l + r + u + d) * 0.25 - tmp[k]);
      }
    }
  }
}
