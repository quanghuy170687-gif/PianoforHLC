// Hiển thị bản nhạc bằng OpenSheetMusicDisplay, tô màu nốt và vệt sáng theo vị trí đang đánh
const TICK = b => Math.round(b * 96);
export class Sheet {
  constructor(el) {
    this.el = el; this.el.classList.add('sheet');
    this.inner = document.createElement('div'); this.inner.className = 'sheet-in';
    this.bar = document.createElement('div'); this.bar.className = 'sheet-bar'; this.bar.hidden = true;
    this.loop = document.createElement('div'); this.loop.className = 'sheet-loops';
    this.box = document.createElement('div');
    this.inner.append(this.loop, this.bar, this.box); el.append(this.inner);
  }
  async load(score, { perLine = 4, zoom = 0.8, names = false } = {}) {
    this.score = score; this.zoom = zoom; this.opts = { perLine, zoom, names };
    if (!this.osmd) {
      this.box.textContent = '';
      const { OpenSheetMusicDisplay: O } = window.opensheetmusicdisplay;
      this.osmd = new O(this.box, { backend: 'svg', autoResize: false, drawTitle: false, drawSubtitle: false, drawComposer: false, drawLyricist: false, drawPartNames: false, drawPartAbbreviations: false, drawCredits: false, drawMetronomeMarks: false, drawFingerings: true, autoBeam: true, pageBackgroundColor: '#ffffff', followCursor: false });
      const R = this.osmd.EngravingRules;
      R.PageTopMargin = 2; R.PageBottomMargin = 1; R.PageLeftMargin = 1.5; R.PageRightMargin = 1.5;
      R.MinimumDistanceBetweenSystems = 5; R.RenderMeasureNumbersOnlyAtSystemStart = true;
    }
    this.osmd.EngravingRules.RenderXMeasuresPerLineAkaSystem = perLine;
    await this.osmd.load(score.xml);
    this.osmd.Zoom = zoom; this.osmd.render(); this.index();
  }
  relayout(perLine, zoom) { if (!this.osmd || !this.score) return; this.osmd.EngravingRules.RenderXMeasuresPerLineAkaSystem = perLine; this.zoom = zoom; this.osmd.Zoom = zoom; this.osmd.render(); this.index(); }
  index() {
    const U = 10 * this.zoom, g = this.osmd.GraphicSheet;
    this.pts = []; this.meas = []; this.notes = new Map();
    g.MeasureList.forEach((staves, mi) => {
      const list = staves.filter(Boolean); if (!list.length) return;
      const sys = list[0].ParentMusicSystem, sb = sys.PositionAndShape;
      const lines = sys.StaffLines, a = lines[0].PositionAndShape.AbsolutePosition, z = lines[lines.length - 1].PositionAndShape.AbsolutePosition;
      const y = a.y * U, h = (z.y - a.y + 4) * U;
      const mb = list[0].PositionAndShape;
      this.meas[mi] = { x: mb.AbsolutePosition.x * U, w: mb.Size.width * U, y, h, top: (sb.AbsolutePosition.y + sb.BorderTop) * U, bottom: (sb.AbsolutePosition.y + sb.BorderBottom) * U };
      const M = this.score.measures[mi]; if (!M) return;
      list.forEach(gm => gm.staffEntries.forEach(se => {
        const t = se.relInMeasureTimestamp.RealValue * 4;
        this.pts.push({ beat: M.start + t, mi, x: se.PositionAndShape.AbsolutePosition.x * U });
        se.graphicalVoiceEntries.forEach(ve => ve.notes.forEach(n => {
          if (!n.sourceNote || n.sourceNote.isRest() || n.sourceNote.IsGraceNote) return;
          const k = `${mi}:${TICK(t)}:${n.sourceNote.halfTone + 12}`;
          if (!this.notes.has(k)) this.notes.set(k, []); this.notes.get(k).push(n);
        }));
      }));
    });
    this.pts.sort((p, q) => p.beat - q.beat || p.x - q.x);
    this.pts = this.pts.filter((p, i, A) => !i || p.beat - A[i - 1].beat > 0.005);
    this.lastTop = -1; this.showLoop(this._loop); if (this._beat !== undefined) this.at(this._beat, true);
  }
  heads(n) {
    const els = [];
    for (const { m, t } of [{ m: n.m, t: n.t }, ...n.tied]) for (const g of this.notes.get(`${m}:${TICK(t)}:${n.midi}`) || []) {
      const root = g.getSVGGElement?.(); if (!root) continue;
      const hs = root.querySelectorAll('.vf-notehead'), i = g.vfnoteIndex ?? 0;
      els.push(hs.length > 1 ? hs[i] || hs[0] : hs[0] || root);
    }
    return els;
  }
  color(n, c) {
    for (const h of this.heads(n)) h.querySelectorAll('path').forEach(p => { p.style.fill = c || ''; p.style.stroke = c || ''; });
  }
  resetColors() { this.box.querySelectorAll('.vf-notehead path').forEach(p => { p.style.fill = ''; p.style.stroke = ''; }); }
  at(beat, force) {
    this._beat = beat; if (!this.pts?.length) return;
    let lo = 0, hi = this.pts.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (this.pts[m].beat <= beat + 0.01) lo = m; else hi = m - 1; }
    const p = this.pts[lo], M = this.meas[p.mi]; if (!M) return;
    if (this._p !== p || force) {
      this._p = p; this.bar.hidden = false;
      const w = 17 * this.zoom + 5;
      this.bar.style.cssText = `transform:translate(${p.x - w / 2}px,${M.y - 22 * this.zoom}px);width:${w}px;height:${M.h + 44 * this.zoom}px`;
    }
    if (M.top !== this.lastTop || force) {
      this.lastTop = M.top;
      const H = this.el.clientHeight, fits = H >= M.bottom - M.top + 8, y = Math.max(0, fits ? M.top - 8 : Math.max(M.top - 8, M.y - 34)); // chừa chỗ cho số ngón tay phía trên khuông
      this.el.scrollTo({ top: y, behavior: force || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    if (this.el.scrollWidth > this.el.clientWidth + 4 && (p.x < this.el.scrollLeft + 20 || p.x > this.el.scrollLeft + this.el.clientWidth - 60)) this.el.scrollLeft = p.x - 60;
  }
  showLoop(r) { // [ô đầu, ô cuối]
    this._loop = r; this.loop.textContent = ''; if (!r || !this.meas) return;
    for (let i = r[0]; i <= r[1]; i++) { const m = this.meas[i]; if (!m) continue; const d = document.createElement('i'); d.style.cssText = `left:${m.x}px;top:${m.y - 12}px;width:${m.w}px;height:${m.h + 24}px`; this.loop.append(d); }
  }
  measureAt(ev) { const r = this.inner.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top; return this.meas.findIndex(m => m && x >= m.x && x <= m.x + m.w && y >= m.y - 30 && y <= m.y + m.h + 30); }
}
