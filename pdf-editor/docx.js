// PDF Editor by Paker – zapis dokumentu Worda (.docx) z opisu z layout.js. Własny kod, bez bibliotek.

const enc = new TextEncoder();
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
async function deflate(b) {
  try { return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer()); } catch { return null; } // starszy WebView: bez pakowania
}
/** Pakuje pliki [{name, data}] w archiwum ZIP. */
export async function zip(files) {
  const parts = [], dir = []; let off = 0;
  for (const f of files) {
    const data = typeof f.data === "string" ? enc.encode(f.data) : f.data, name = enc.encode(f.name);
    const small = /\.(png|jpe?g)$/.test(f.name) ? null : await deflate(data), body = small && small.length < data.length ? small : data, method = body === data ? 0 : 8;
    const h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46)), sum = crc32(data);
    h.setUint32(0, 0x04034b50, true); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true);
    for (const [v, o] of [[h, 4], [c, 6]]) { v.setUint16(o, 20, true); v.setUint16(o + 2, 0x800, true); v.setUint16(o + 4, method, true); v.setUint16(o + 6, 0, true); v.setUint16(o + 8, 0x21, true); v.setUint32(o + 10, sum, true); v.setUint32(o + 14, body.length, true); v.setUint32(o + 18, data.length, true); v.setUint16(o + 22, name.length, true); }
    c.setUint32(42, off, true);
    parts.push(new Uint8Array(h.buffer), name, body); dir.push(new Uint8Array(c.buffer), name);
    off += 30 + name.length + body.length;
  }
  const size = dir.reduce((n, d) => n + d.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  const all = [...parts, ...dir, new Uint8Array(e.buffer)], out = new Uint8Array(off + size + 22); let p = 0;
  for (const a of all) { out.set(a, p); p += a.length; }
  return out;
}

const esc = s => String(s).replace(/[^\t\n\r\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const tw = pt => Math.round(pt * 20) || 0, emu = pt => Math.round(pt * 12700) || 0, hex = c => c.slice(1).toUpperCase();
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/";

/**
 * d – wynik buildDocument(); o = { keepPages, title, lang }. Obrazy: element ma pole data = {bytes, ext}.
 * Zwraca bajty pliku .docx.
 */
export async function writeDocx(d, o = {}) {
  const media = [], links = new Map(), rels = { doc: [], header: [], footer: [] };
  let part = "doc", pid = 0, debt = 0;
  const rel = (type, target, ext) => { const l = rels[part], id = "rId" + (l.length + 20); l.push(`<Relationship Id="${id}" Type="${REL}${type}" Target="${esc(target)}"${ext ? ' TargetMode="External"' : ""}/>`); return id; };

  const rPr = r => {
    let s = "";
    if (r.font && r.font !== d.font) s += `<w:rFonts w:ascii="${esc(r.font)}" w:hAnsi="${esc(r.font)}" w:eastAsia="${esc(r.font)}" w:cs="${esc(r.font)}"/>`;
    s += r.bold ? "<w:b/><w:bCs/>" : r.offBold ? '<w:b w:val="0"/><w:bCs w:val="0"/>' : "";
    if (r.ital) s += "<w:i/><w:iCs/>";
    if (r.strike) s += "<w:strike/>";
    if (r.color && r.color !== "#000000") s += `<w:color w:val="${hex(r.color)}"/>`;
    if (r.scale) s += `<w:w w:val="${r.scale}"/>`;
    if (r.size && r.size !== d.size) s += `<w:sz w:val="${Math.round(r.size * 2)}"/><w:szCs w:val="${Math.round(r.size * 2)}"/>`;
    if (r.under) s += '<w:u w:val="single"/>';
    if (r.vert) s += `<w:vertAlign w:val="${r.vert}"/>`;
    return s ? `<w:rPr>${s}</w:rPr>` : "";
  };
  const run = r => {
    if (r.tab) return "<w:r><w:tab/></w:r>";
    const pr = rPr(r), text = `<w:t xml:space="preserve">${esc(r.text)}</w:t>`;
    if (r.field) return `<w:r>${pr}<w:fldChar w:fldCharType="begin"/></w:r><w:r>${pr}<w:instrText xml:space="preserve"> ${r.field} </w:instrText></w:r><w:r>${pr}<w:fldChar w:fldCharType="separate"/></w:r><w:r>${pr}${text}</w:r><w:r>${pr}<w:fldChar w:fldCharType="end"/></w:r>`;
    const x = `<w:r>${pr}${text}</w:r>`;
    if (!r.link) return x;
    const k = part + r.link; if (!links.has(k)) links.set(k, rel("hyperlink", r.link, true));
    return `<w:hyperlink r:id="${links.get(k)}">${x}</w:hyperlink>`;
  };
  const picture = (q, anchor) => {
    const n = media.length + 1, name = `image${n}.${q.data.ext}`; media.push({ name: "word/media/" + name, data: q.data.bytes });
    const id = rel("image", "media/" + name), cx = Math.max(1, emu(q.b[2] - q.b[0])), cy = Math.max(1, emu(q.b[3] - q.b[1])); pid++;
    const g = `<wp:docPr id="${pid}" name="${name}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${pid}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic>`;
    if (!anchor) return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/>${g}</wp:inline></w:drawing></w:r>`;
    return `<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="${pid}" behindDoc="${anchor === "back" ? 1 : 0}" locked="0" layoutInCell="0" allowOverlap="1"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>${emu(q.b[0])}</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>${emu(q.b[1])}</wp:posOffset></wp:positionV><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/>${g}</wp:anchor></w:drawing></w:r>`;
  };

  /** Akapit; before – odstęp nad nim w punktach, lead – dodatkowa treść na początku (podział, obraz w tle). */
  const para = (p, before, x = {}) => {
    let s = "";
    if (p.heading) s += `<w:pStyle w:val="Heading${p.heading}"/>`;
    if (x.keep) s += "<w:keepNext/>";
    if (x.newPage) s += "<w:pageBreakBefore/>";
    if (p.frame) s += `<w:framePr w:w="${tw(p.frame.w)}" w:wrap="around" w:vAnchor="page" w:hAnchor="page" w:x="${Math.max(1, tw(p.frame.x))}" w:y="${Math.max(1, tw(p.frame.y))}"/>`;
    if (p.list) s += `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${p.list.id}"/></w:numPr>`;
    if (p.shade) s += `<w:shd w:val="clear" w:color="auto" w:fill="${hex(p.shade)}"/>`;
    const stops = [...(p.stops || [])];
    if (p.literal && p.hang > 0) stops.unshift({ x: p.indent });
    if (stops.length) s += `<w:tabs>${stops.filter((t, i) => t.x > 0 && stops.findIndex(u => tw(u.x) === tw(t.x)) === i).sort((a, b) => a.x - b.x).map(t => `<w:tab w:val="${t.right ? "right" : "left"}"${t.dots ? ' w:leader="dot"' : ""} w:pos="${tw(t.x)}"/>`).join("")}</w:tabs>`;
    s += `<w:spacing w:before="${Math.max(0, tw(before))}" w:after="0" w:line="${Math.round(240 * (p.line || 1) * (x.squeeze || 1))}" w:lineRule="auto"/>`;
    const l = tw(Math.max(0, p.indent || 0)), r = tw(p.rightIndent || 0), h = tw(p.hang || 0);
    if (l || r || h) s += `<w:ind w:left="${l}" w:right="${r}"${h > 0 ? ` w:hanging="${h}"` : h < 0 ? ` w:firstLine="${-h}"` : ""}/>`;
    if (p.align && p.align !== "left") s += `<w:jc w:val="${p.align}"/>`;
    const runs = (p.runs || []).map(r => (p.heading && r.text && !r.bold ? { ...r, offBold: true } : r));
    const mark = p.literal ? run({ ...(runs[0] || {}), text: p.literal, link: "" }) + "<w:r><w:tab/></w:r>" : "";
    // wygląd znaku akapitu = wygląd numeru lub punktora
    const m = p.marker?.chars[0], pm = m ? rPr({ size: p.size, bold: m.font.bold || m.dbl, ital: m.font.ital, color: m.color }) : p.size && p.size !== d.size ? `<w:rPr><w:sz w:val="${Math.round(p.size * 2)}"/></w:rPr>` : "";
    return `<w:p><w:pPr>${s}${x.sect || ""}${pm}</w:pPr>${x.lead || ""}${mark}${runs.map(run).join("")}</w:p>`.replace(/(<w:pPr>.*?)(<w:sectPr.*?<\/w:sectPr>)(<w:rPr>.*?<\/w:rPr>)(<\/w:pPr>)/s, "$1$3$2$4");
  };
  const tiny = (x = {}) => `<w:p><w:pPr>${x.newPage ? "<w:pageBreakBefore/>" : ""}<w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/></w:rPr>${x.sect || ""}</w:pPr>${x.lead || ""}</w:p>`;
  const border = (n, r) => (r ? `<w:${n} w:val="single" w:sz="${Math.min(48, Math.max(2, Math.round((r.w || 0.5) * 8)))}" w:space="0" w:color="${r.c ? hex(r.c) : "auto"}"/>` : `<w:${n} w:val="nil"/>`);
  const table = (t, x0) => {
    const nx = t.xs.length - 1, ny = t.ys.length - 1, W = t.xs.map(tw), pad = tw(t.pad);
    let s = `<w:tbl><w:tblPr><w:tblW w:w="${W[nx] - W[0]}" w:type="dxa"/><w:tblInd w:w="${W[0] - tw(x0)}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="${pad}" w:type="dxa"/><w:right w:w="${tw(t.padR || 0)}" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${W.slice(1).map((v, i) => `<w:gridCol w:w="${Math.max(1, v - W[i])}"/>`).join("")}</w:tblGrid>`;
    for (let r = 0; r < ny; r++) {
      s += `<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${Math.max(1, tw(t.ys[r + 1] - t.ys[r] - 0.8))}" w:hRule="atLeast"/></w:trPr>`;
      for (let c = 0; c < nx;) {
        const q = t.cells.find(k => k.c <= c && c < k.c + k.cs && k.r <= r && r < k.r + k.rs);
        if (!q) { s += "<w:tc><w:tcPr/><w:p/></w:tc>"; c++; continue; }
        const top = q.r === r, B = q.borders || {};
        s += `<w:tc><w:tcPr><w:tcW w:w="${W[q.c + q.cs] - W[q.c]}" w:type="dxa"/>${q.cs > 1 ? `<w:gridSpan w:val="${q.cs}"/>` : ""}${q.rs > 1 ? `<w:vMerge${top ? ' w:val="restart"' : ""}/>` : ""}<w:tcBorders>${border("top", top ? B.top : null)}${border("left", B.left)}${border("bottom", r === q.r + q.rs - 1 ? B.bottom : null)}${border("right", B.right)}</w:tcBorders>${q.shade ? `<w:shd w:val="clear" w:color="auto" w:fill="${hex(q.shade)}"/>` : ""}${q.valign && q.valign !== "top" ? `<w:vAlign w:val="${q.valign}"/>` : ""}</w:tcPr>`;
        s += (top && q.blocks?.length ? stack(q.blocks, q.b[0] + t.pad, q.tight || (q.valign && q.valign !== "top") ? null : q.b[1]) : "<w:p><w:pPr><w:spacing w:before=\"0\" w:after=\"0\"/></w:pPr></w:p>") + "</w:tc>";
        c = q.c + q.cs;
      }
      s += "</w:tr>";
    }
    return s + "</w:tbl>";
  };
  /** Kolejne bloki pod sobą. y – miejsce, od którego liczymy odstęp (null: bez odstępu przed pierwszym). x – dodatki do pierwszego akapitu. */
  function stack(blocks, x0, y, x = {}) {
    let s = "", prev = y, isBase = false, afterTable = false; debt = 0;
    const put = html => { s += html; x = { squeeze: x.squeeze }; };
    blocks.forEach((b, i) => {
      if (b.frame) { s += para(b, 0, {}); if (i === blocks.length - 1) s += tiny(); return; }
      if (b.kind === "p") {
        // odległość linii pisma = odstęp + wysokość wiersza
        const natural = (b.line || 1) * (b.lh || 1.15 * b.size);
        let gap = prev === null ? 0 : isBase ? b.first - prev - natural : b.first + 0.21 * b.size - prev - natural;
        gap += debt; debt = Math.min(0, Math.max(gap, -30)); gap = Math.max(0, gap); if (x.loose) gap = Math.min(gap, 14);
        put(para(b, gap, { ...x, keep: !!b.heading })); prev = b.last; isBase = true; afterTable = false;
      } else if (b.kind === "table") {
        const gap = prev === null ? 0 : b.b[1] - prev - (isBase ? 3 : 0);
        if (x.newPage || x.lead || afterTable || gap > 4) { const h = Math.max(1, gap); put(`<w:p><w:pPr>${x.newPage ? "<w:pageBreakBefore/>" : ""}<w:spacing w:before="0" w:after="0" w:line="${Math.max(20, tw(Math.min(h, 700)))}" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/></w:rPr></w:pPr>${x.lead || ""}</w:p>`); }
        put(table(b, x0)); prev = b.b[3]; isBase = false; afterTable = true; debt = 0;
        if (i === blocks.length - 1) s += tiny(); // za tabelą musi stać akapit
      } else if (b.kind === "pic" && b.data) {
        const gap = prev === null ? 0 : Math.max(0, b.b[1] - prev - (isBase ? 3 : 0));
        put(para({ align: b.align, indent: b.align === "center" ? 0 : Math.max(0, b.indent), line: 1 }, x.loose ? Math.min(gap, 14) : gap, { ...x, squeeze: 1, lead: (x.lead || "") + picture(b) })); prev = b.b[3]; isBase = false; afterTable = false; debt = 0;
      }
    });
    return s || para({}, 0, x);
  }

  // ── treść: strony → sekcje ──
  let body = "", cur = null;
  const sect = (s, refs) => `<w:sectPr>${refs}<w:type w:val="${s.type}"/><w:pgSz w:w="${tw(s.w)}" w:h="${tw(s.h)}"${s.w > s.h ? ' w:orient="landscape"' : ""}/><w:pgMar w:top="${tw(s.top)}" w:right="${tw(s.right)}" w:bottom="${tw(s.bottom)}" w:left="${tw(s.left)}" w:header="${tw(s.head)}" w:footer="${tw(s.foot)}" w:gutter="0"/>${d.start !== null && d.start !== undefined && s.first ? `<w:pgNumType w:start="${d.start}"/>` : ""}${s.cols ? `<w:cols w:num="${s.cols.length}" w:equalWidth="0">${s.cols.map((c, i) => `<w:col w:w="${tw(c.x1 + 1.5 - c.x0)}" w:space="${i + 1 < s.cols.length ? tw(s.cols[i + 1].x0 - c.x1 - 1.5) : 0}"/>`).join("")}</w:cols>` : '<w:cols w:space="720"/>'}${d.skipFirst && s.first ? "<w:titlePg/>" : ""}</w:sectPr>`;
  const refs = s => (s.first ? (d.header ? '<w:headerReference w:type="default" r:id="rId10"/>' : "") + (d.footer ? '<w:footerReference w:type="default" r:id="rId11"/>' : "") : "");
  d.pages.forEach((p, n) => {
    const [l, t, r, b] = p.box, head = d.header ? Math.max(12, (d.headY || 36) - 10) : 36, foot = d.footer ? Math.max(12, (d.footY || 36) - 3) : 18;
    const base = { w: p.w, h: p.h, left: l, right: Math.max(0, p.w - r - 1.5), top: t, bottom: Math.min(d.footer ? 70 : 36, Math.max(d.footer ? foot + 12 : 8, p.h - b - 24)), head, foot };
    const lead = [...(p.back || []).filter(q => q.data).map(q => picture(q, "back")), ...(p.float || []).filter(q => q.data).map(q => picture(q, "front"))].join("");
    // odcinki strony: zwykły tekst albo kolumny
    const bands = []; for (const x of p.blocks) { if (x.kind === "columns") bands.push(x); else { const e = bands[bands.length - 1]; if (e?.plain) e.plain.push(x); else bands.push({ plain: [x] }); } }
    if (!bands.length) { if (!o.keepPages && !lead) return; bands.push({ plain: [] }); }
    // strona zapisana prawie do końca: minimalnie ciaśniej, żeby różnica o jeden wiersz nie przepchnęła treści na następną
    let y = t; const squeeze = b - t > 0.7 * (p.h - t) ? 0.985 : 1;
    bands.forEach((g, k) => {
      const cols = g.cols || null, fresh = k === 0 && n > 0, sameSize = cur && Math.abs(cur.w - p.w) < 1 && Math.abs(cur.h - p.h) < 1;
      const pageBreak = fresh && (o.keepPages || !sameSize), same = cur && sameSize && !cols && !cur.cols;
      let x = { lead: k === 0 ? lead : "", loose: fresh && !pageBreak };
      if (!same) { if (cur) body += tiny({ sect: sect(cur, refs(cur)) }); cur = { ...base, cols, type: !cur || pageBreak ? "nextPage" : "continuous", first: !cur }; } else if (pageBreak) x.newPage = true;
      if (cols) cols.forEach((c, i) => { body += stack(c.blocks, c.x0, i || k === 0 ? g.b[1] : Math.min(y, g.b[1]), { ...(i ? { lead: '<w:r><w:br w:type="column"/></w:r>' } : x), squeeze: g.b[3] - g.b[1] > 0.5 * p.h ? 0.95 : 1 }); });
      else body += stack(g.plain, l, y, { ...x, squeeze });
      const e = cols ? null : g.plain.filter(q => !q.frame).pop();
      y = cols ? g.b[3] : e?.kind === "p" ? e.last + 0.22 * e.size : e?.b?.[3] ?? y;
    });
  });
  if (!cur) { cur = { w: 595, h: 842, left: 56, right: 56, top: 56, bottom: 56, head: 36, foot: 36, first: true, type: "nextPage" }; body = "<w:p/>"; }
  body += sect(cur, refs(cur));

  const files = [];
  const stream = (tag, list) => { part = tag; const s = list.map(p => para(p, 0)).join(""); part = "doc"; return `${HEAD}<w:${tag === "header" ? "hdr" : "ftr"} ${NS}>${s}</w:${tag === "header" ? "hdr" : "ftr"}>`; };
  if (d.header) files.push({ name: "word/header1.xml", data: stream("header", d.header) });
  if (d.footer) files.push({ name: "word/footer1.xml", data: stream("footer", d.footer) });

  // ── listy ──
  const nums = new Map();
  const walk = bs => { for (const b of bs) { if (b.kind === "p" && b.list && !nums.has(b.list.id)) nums.set(b.list.id, { ...b.list, indent: b.indent, hang: b.hang }); if (b.cols) b.cols.forEach(c => walk(c.blocks)); if (b.cells) b.cells.forEach(c => walk(c.blocks || [])); } };
  d.pages.forEach(p => walk(p.blocks));
  const numbering = `${HEAD}<w:numbering ${NS}>${[...nums].map(([id, l]) => `<w:abstractNum w:abstractNumId="${id}"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="${l.start || 1}"/><w:numFmt w:val="${l.fmt}"/><w:lvlText w:val="${l.fmt === "bullet" ? esc(l.str) : "%1" + l.suf}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${tw(Math.max(0, l.indent))}" w:hanging="${tw(l.hang)}"/></w:pPr>${l.fmt === "bullet" ? '<w:rPr><w:rFonts w:ascii="Segoe UI Symbol" w:hAnsi="Segoe UI Symbol" w:cs="Segoe UI Symbol" w:hint="default"/></w:rPr>' : ""}</w:lvl></w:abstractNum>`).join("")}${[...nums.keys()].map(id => `<w:num w:numId="${id}"><w:abstractNumId w:val="${id}"/></w:num>`).join("")}</w:numbering>`;
  const f = esc(d.font), sz = Math.round(d.size * 2);
  const styles = `${HEAD}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${f}" w:hAnsi="${f}" w:eastAsia="${f}" w:cs="${f}"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/><w:lang w:val="${esc(o.lang || "en-US")}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>${[1, 2, 3].map(n => `<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:outlineLvl w:val="${n - 1}"/></w:pPr><w:rPr><w:b/><w:bCs/></w:rPr></w:style>`).join("")}</w:styles>`;
  const fonts = `${HEAD}<w:fonts ${NS}>${Object.entries(d.kinds || {}).map(([n, k]) => `<w:font w:name="${esc(n)}"><w:family w:val="${k}"/></w:font>`).join("")}</w:fonts>`;
  const relFile = list => `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list.join("")}</Relationships>`;
  const R = (id, type, target) => `<Relationship Id="${id}" Type="${REL}${type}" Target="${target}"/>`;
  const W = "application/vnd.openxmlformats-officedocument.wordprocessingml.", over = (n, t) => `<Override PartName="/word/${n}.xml" ContentType="${W}${t}+xml"/>`;
  files.unshift(
    { name: "[Content_Types].xml", data: `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/>${over("document", "document.main")}${over("styles", "styles")}${over("numbering", "numbering")}${over("fontTable", "fontTable")}${over("settings", "settings")}${d.header ? over("header1", "header") : ""}${d.footer ? over("footer1", "footer") : ""}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>` },
    { name: "_rels/.rels", data: relFile([R("rId1", "officeDocument", "word/document.xml"), `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>`]) },
    { name: "docProps/core.xml", data: `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${esc(o.title || "")}</dc:title></cp:coreProperties>` },
    { name: "word/document.xml", data: `${HEAD}<w:document ${NS}><w:body>${body}</w:body></w:document>` },
    { name: "word/_rels/document.xml.rels", data: relFile([R("rId1", "styles", "styles.xml"), R("rId2", "numbering", "numbering.xml"), R("rId3", "fontTable", "fontTable.xml"), R("rId4", "settings", "settings.xml"), ...(d.header ? [R("rId10", "header", "header1.xml")] : []), ...(d.footer ? [R("rId11", "footer", "footer1.xml")] : []), ...rels.doc]) },
    { name: "word/styles.xml", data: styles }, { name: "word/numbering.xml", data: numbering }, { name: "word/fontTable.xml", data: fonts },
    { name: "word/settings.xml", data: `${HEAD}<w:settings ${NS}><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>` },
  );
  for (const k of ["header", "footer"]) if (rels[k].length) files.push({ name: `word/_rels/${k}1.xml.rels`, data: relFile(rels[k]) });
  return zip([...files, ...media]);
}
