// Hình minh hoạ vẽ bằng SVG
const FING = [[-58, 66, -92, 22], [-34, 20, -44, -62], [-8, 12, -9, -84], [18, 16, 26, -66], [42, 32, 58, -30]];
function hand(cx, mirror, color, label) {
  const s = mirror ? -1 : 1;
  const fs = FING.map(([x1, y1, x2, y2]) => `<line x1="${cx + s * x1}" y1="${130 + y1}" x2="${cx + s * x2}" y2="${130 + y2}"/>`).join('');
  const ns = FING.map(([, , x2, y2], i) => `<circle cx="${cx + s * x2}" cy="${130 + y2}" r="12.5" fill="${color}"/><text x="${cx + s * x2}" y="${130 + y2 + 5.5}" text-anchor="middle" fill="#fff" font-size="16" font-weight="700">${i + 1}</text>`).join('');
  return `<g stroke="#e9b896" stroke-width="29" stroke-linecap="round">${fs}</g><path d="M${cx - 48} ${150} Q${cx} ${128} ${cx + 56} ${152} L${cx + 44} ${238} Q${cx} ${252} ${cx - 40} ${238} Z" fill="#e9b896" stroke="#e9b896" stroke-width="14" stroke-linejoin="round"/>${ns}<text x="${cx}" y="284" text-anchor="middle" font-size="17" font-weight="600" fill="currentColor">${label}</text>`;
}
export const hands = () => `<svg viewBox="0 0 480 296" role="img" aria-label="Hai bàn tay, ngón cái là số 1, ngón út là số 5">${hand(125, true, '#2673c9', 'Tay trái')}${hand(355, false, '#3d8f0b', 'Tay phải')}</svg>`;

export const posture = () => `<svg viewBox="0 0 520 320" role="img" aria-label="Tư thế ngồi đàn nhìn từ bên cạnh">
<rect x="330" y="150" width="170" height="22" rx="3" fill="#17110f"/><rect x="330" y="140" width="74" height="11" fill="#fff" stroke="#17110f" stroke-width="2"/><rect x="404" y="70" width="96" height="82" rx="4" fill="#2a1b17"/><rect x="416" y="58" width="60" height="58" rx="2" fill="#fff" stroke="#17110f" stroke-width="2" transform="rotate(8 446 87)"/><rect x="470" y="172" width="18" height="122" fill="#17110f"/>
<rect x="118" y="208" width="100" height="16" rx="6" fill="#7a1022"/><path d="M130 224v70M206 224v70" stroke="#17110f" stroke-width="9"/>
<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M184 192L280 204L276 284" stroke="#34495e" stroke-width="27"/><path d="M270 291h34" stroke="#17110f" stroke-width="14"/><path d="M184 190L190 100" stroke="#2673c9" stroke-width="40"/><path d="M192 98L226 142L318 138" stroke="#e9b896" stroke-width="17"/><path d="M316 138q14 -9 22 1" stroke="#e9b896" stroke-width="11"/></g>
<circle cx="198" cy="50" r="25" fill="#e9b896"/><path d="M173 54a26 27 0 0 1 48 -18q-18 0 -26 10q-4 12 -12 20z" fill="#17110f"/>
<path d="M20 294h490" stroke="#8b817d" stroke-width="2"/>
<g font-size="15" font-weight="600" fill="currentColor"><text x="20" y="112">Lưng thẳng,</text><text x="20" y="132">vai thả lỏng</text><text x="232" y="98">Cẳng tay ngang</text><text x="232" y="117">mặt phím</text><text x="318" y="256">Bàn chân đặt</text><text x="318" y="275">trọn trên sàn</text><text x="20" y="250">Ngồi nửa</text><text x="20" y="270">trước ghế</text></g></svg>`;

export const values = () => `<div class="vals">${[['Nốt tròn', 4, 'w'], ['Nốt trắng', 2, 'h'], ['Nốt đen', 1, 'q'], ['Nốt móc đơn', 0.5, 'e']].map(([n, b, k]) => `<div><span class="vn">${glyph(k)}</span><b>${n}</b><span class="vb"><i style="width:${b * 25}%">${b === 0.5 ? '½' : b + ' phách'}</i></span></div>`).join('')}</div>`;
function glyph(k) {
  const open = k === 'w' || k === 'h';
  return `<svg viewBox="0 0 34 52" width="34" height="52" aria-hidden="true"><ellipse cx="13" cy="42" rx="8.5" ry="6" transform="rotate(-18 13 42)" fill="${open ? 'none' : 'currentColor'}" stroke="currentColor" stroke-width="2.6"/>${k === 'w' ? '' : '<path d="M21 40V6" stroke="currentColor" stroke-width="2.6"/>'}${k === 'e' ? '<path d="M21 7q2 9 9 13q2 6 -1 11" fill="none" stroke="currentColor" stroke-width="3"/>' : ''}</svg>`;
}
