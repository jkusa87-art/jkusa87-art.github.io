var __async = (__this, __arguments, generator) => {
  return new Promise((resolve, reject) => {
    var fulfilled = (value) => {
      try {
        step(generator.next(value));
      } catch (e) {
        reject(e);
      }
    };
    var rejected = (value) => {
      try {
        step(generator.throw(value));
      } catch (e) {
        reject(e);
      }
    };
    var step = (x) => x.done ? resolve(x.value) : Promise.resolve(x.value).then(fulfilled, rejected);
    step((generator = generator.apply(__this, __arguments)).next());
  });
};
(function(root) {
  "use strict";
  const C = root.PakerIPTV;
  const DB = /* @__PURE__ */ (function() {
    let dbp = null;
    function open() {
      if (dbp) return dbp;
      dbp = new Promise((res, rej) => {
        const r = indexedDB.open("paker-iptv", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("kv");
        r.onsuccess = () => res(r.result);
        r.onerror = () => {
          dbp = null;
          rej(r.error);
        };
      });
      return dbp;
    }
    const tx = (mode, fn) => open().then((db) => new Promise((res, rej) => {
      const t = db.transaction("kv", mode);
      const st = t.objectStore("kv");
      const q = fn(st);
      t.oncomplete = () => res(q && q.result);
      t.onabort = t.onerror = () => rej(t.error);
    }));
    const range = (p) => IDBKeyRange.bound(p, p + "￿");
    return {
      get: (k) => tx("readonly", (s) => s.get(k)),
      put: (k, v) => tx("readwrite", (s) => s.put(v, k)),
      del: (k) => tx("readwrite", (s) => s.delete(k)),
      delAll: (p) => tx("readwrite", (s) => s.delete(range(p))),
      keys: (p) => tx("readonly", (s) => s.getAllKeys(range(p)))
    };
  })();
  function sweep(prefix, keep) {
    return __async(this, null, function* () {
      for (const k of yield DB.keys(prefix)) if (!keep || !k.startsWith(prefix + keep + ":")) yield DB.del(k);
    });
  }
  const fail = (code) => {
    const e = new Error(code);
    e.code = code;
    return e;
  };
  function unwrap(r) {
    return __async(this, null, function* () {
      const rd = r.body.getReader();
      let head = new Uint8Array(0), end = false;
      while (head.length < 3 && !end) {
        const x = yield rd.read();
        end = x.done;
        if (!end) {
          const b = new Uint8Array(head.length + x.value.length);
          b.set(head);
          b.set(x.value, head.length);
          head = b;
        }
      }
      const code = +new TextDecoder().decode(head.subarray(0, 3)) || 502;
      const body = new ReadableStream({ start(c) {
        if (head.length > 3) c.enqueue(head.subarray(3));
        if (end) c.close();
      }, pull(c) {
        return __async(this, null, function* () {
          const x = yield rd.read();
          if (x.done) c.close();
          else c.enqueue(x.value);
        });
      }, cancel() {
        return rd.cancel();
      } });
      return { ok: code >= 200 && code < 300, status: code, body };
    });
  }
  function net(url, o, ms) {
    return __async(this, null, function* () {
      if (!C.httpUrl(url)) throw fail("URL");
      const signal = typeof AbortSignal.timeout === "function" ? AbortSignal.timeout(ms || 12e4) : void 0;
      const h = o.head ? { headers: { "X-Paker-Portal": btoa(JSON.stringify(o.head)) } } : {};
      const r = o.android ? yield unwrap(yield fetch("/proxy?s=1&u=" + encodeURIComponent(url) + "&ua=" + encodeURIComponent(o.ua || "") + (o.head ? "&h=" + encodeURIComponent(JSON.stringify(o.head)) : ""), { cache: "no-store", signal })) : yield fetch(url, Object.assign({ cache: "no-store", credentials: "omit", signal }, h));
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r;
    });
  }
  function patient(fn) {
    return __async(this, null, function* () {
      for (let k = 0; ; k++) {
        try {
          return yield fn();
        } catch (e) {
          if (k > 1 || !/^HTTP (429|502|503|504)$/.test(String(e && e.message))) throw e;
          yield new Promise((ok) => setTimeout(ok, k ? 6e3 : 2500));
        }
      }
    });
  }
  function getText(url, o, ms) {
    return __async(this, null, function* () {
      const a = [];
      yield C.textStream((yield net(url, o, ms)).body, (t) => {
        a.push(t);
      });
      return a.join("");
    });
  }
  function getJson(url, o, ms) {
    return __async(this, null, function* () {
      const t = yield getText(url, o, ms);
      try {
        return JSON.parse(t);
      } catch (e) {
        throw fail("BAD");
      }
    });
  }
  const stSes = /* @__PURE__ */ new Map();
  function stAsk(l, o, api, token, q, ms) {
    return __async(this, null, function* () {
      const t = yield getText(api + "?" + q + "&JsHttpRequest=1-xml", Object.assign({}, o, { head: C.stHeaders(l, token) }), ms || 3e4);
      let d;
      try {
        d = JSON.parse(t.replace(/^[^{[]*/, ""));
      } catch (e) {
        throw fail(/authoriz/i.test(t) ? "MAC" : "BAD");
      }
      return d && d.js;
    });
  }
  function stLogin(l, o) {
    return __async(this, null, function* () {
      if (!o.android && !o.desktop) throw fail("WEB");
      let err = null;
      for (const api of [...new Set([l.api, ...C.stApis(l.server)].filter(Boolean))]) {
        try {
          const h = yield patient(() => stAsk(l, o, api, "", "type=stb&action=handshake&prehash=0&token="));
          if (!h || !h.token) {
            err = fail("MAC");
            continue;
          }
          const e = encodeURIComponent, info = yield stAsk(l, o, api, h.token, "type=stb&action=get_profile&hd=1&num_banks=2&stb_type=MAG250&image_version=218&video_out=hdmi&auth_second_step=1&hw_version=1.7-BD-00&not_valid_token=0&sn=" + e(l.sn || "") + "&device_id=" + e(l.dev || "") + "&device_id2=" + e(l.dev || "") + "&signature=").catch(() => null);
          if (!info || info.id == null && !info.login && !info.name && (info.msg || info.block_msg || info.error)) {
            err = fail("MAC");
            continue;
          }
          const s = { api, token: h.token, at: Date.now(), info };
          stSes.set(l.id, s);
          return s;
        } catch (e) {
          if (!err || err.code !== "MAC") err = e;
        }
      }
      throw err || fail("URL");
    });
  }
  function stGet(l, o, q, ms) {
    return __async(this, null, function* () {
      let s = stSes.get(l.id), fresh = false;
      if (!s || s.mac !== l.mac + l.server || Date.now() - s.at > 18e5) {
        s = yield stLogin(l, o);
        s.mac = l.mac + l.server;
        fresh = true;
      }
      try {
        const r = yield stAsk(l, o, s.api, s.token, q, ms);
        if (r != null && r !== false || fresh) return r;
      } catch (e) {
        if (fresh || !["MAC", "BAD"].includes(e.code) && !/^HTTP (401|403)$/.test(e.message)) throw e;
      }
      s = yield stLogin(l, o);
      s.mac = l.mac + l.server;
      return stAsk(l, o, s.api, s.token, q, ms);
    });
  }
  function stChannels(l, o, out) {
    return __async(this, null, function* () {
      const genres = yield stGet(l, o, "type=itv&action=get_genres"), s = stSes.get(l.id);
      let all = yield stGet(l, o, "type=itv&action=get_all_channels", 6e5).catch(() => null);
      all = all && all.data || [];
      if (!Array.isArray(all) || !all.length) {
        all = [];
        for (let p = 1, n = 1; p <= n && p <= 800; p++) {
          const r = yield stGet(l, o, "type=itv&action=get_ordered_list&genre=*&force_ch_link_check=&fav=0&sortby=number&hd=0&p=" + p, 6e4);
          const d = r && r.data || [];
          if (!d.length) break;
          all.push(...d);
          n = Math.ceil((+r.total_items || 0) / (+r.max_page_items || d.length));
        }
      }
      const main = yield stGet(l, o, "type=account_info&action=get_main_info").catch(() => null);
      out.exp = C.stExp(main, s.info);
      out.api = s.api;
      return C.stBuild(l, Array.isArray(genres) ? genres : [], all, s.api);
    });
  }
  function stPlay(l, o, cmd) {
    return __async(this, null, function* () {
      let r = null, err = null;
      try {
        r = yield stGet(l, o, "type=itv&action=create_link&cmd=" + encodeURIComponent(cmd) + "&series=&forced_storage=undefined&disable_ad=0&download=0");
      } catch (e) {
        err = e;
      }
      const u = C.stLink(r && r.cmd, cmd) || (/^https?:\/\/(localhost|127\.0\.0\.1)[:/]/i.test(cmd.replace(/^\S+\s+/, "")) ? "" : C.stLink(cmd, ""));
      if (!u) throw err || fail("MAC");
      return u;
    });
  }
  const stShort = (l, o, id) => __async(null, null, function* () {
    return C.stProgs(yield stGet(l, o, "type=itv&action=get_short_epg&ch_id=" + encodeURIComponent(id) + "&size=12"));
  });
  const PART = 2e3;
  function vodWriter(id, gen, ch) {
    let buf = [], n = 0, parts = 0;
    const groups = /* @__PURE__ */ new Map();
    const flush = () => __async(null, null, function* () {
      if (!buf.length) return;
      const b = buf;
      buf = [];
      yield DB.put("vod:" + id + ":" + gen + ":" + ch + parts++, b);
    });
    return { add(x) {
      n++;
      const g = x.group || "";
      groups.set(g, (groups.get(g) || 0) + 1);
      delete x.id;
      delete x.list;
      if (x.plot && x.plot.length > 200) x.plot = x.plot.slice(0, 200);
      buf.push(x);
    }, full: () => buf.length >= PART, flush, get n() {
      return n;
    }, get parts() {
      return parts;
    }, groups };
  }
  function copyOld(id, old, ch, w) {
    return __async(this, null, function* () {
      if (!old || old.v !== 2) return;
      const k = ch === "m" ? old.mp : old.sp;
      for (let i = 0; i < k; i++) {
        for (const x of (yield DB.get("vod:" + id + ":" + old.gen + ":" + ch + i)) || []) w.add(x);
        yield w.flush();
      }
    });
  }
  function saveMeta(id, gen, m, s) {
    return __async(this, null, function* () {
      yield m.flush();
      yield s.flush();
      const meta = { v: 2, gen, mp: m.parts, sp: s.parts, groups: { movies: [...m.groups], series: [...s.groups] } };
      yield DB.put("vod:" + id, meta);
      yield sweep("vod:" + id + ":", gen);
      return meta;
    });
  }
  const newGen = () => Date.now().toString(36);
  function fetchVod(l, o, catAct, act, map, w) {
    return __async(this, null, function* () {
      const cats = yield getJson(C.xtApi(l, catAct), o).catch(() => []), cm = C.catMap(cats), seen = /* @__PURE__ */ new Set();
      const read = (extra) => __async(null, null, function* () {
        const r = yield net(C.xtApi(l, act, extra), o, 9e5);
        let wait = null;
        const q = yield C.jsonItems(r.body, (j) => {
          const x = map(l, cats, [j], cm)[0];
          if (x && !seen.has(x.id)) {
            seen.add(x.id);
            w.add(x);
            if (w.full() && !wait) wait = w.flush().finally(() => {
              wait = null;
            });
          }
        });
        if (wait) yield wait;
        yield w.flush();
        return q;
      });
      let err = "";
      try {
        if ((yield read("")).ok) return "";
      } catch (e) {
        err = C.networkError(e);
      }
      let bad = 0;
      for (const id of Object.keys(cm)) {
        let done = false;
        for (let k = 0; k < 2 && !done; k++) {
          try {
            const q = yield read("&category_id=" + encodeURIComponent(id));
            done = true;
            if (!q.ok && !q.n && err) bad++;
          } catch (e) {
            err = C.networkError(e);
            if (k) bad++;
            else yield new Promise((ok) => setTimeout(ok, 700));
          }
        }
        if (bad >= 5 && !seen.size) break;
      }
      return !seen.size ? err : bad ? err : "";
    });
  }
  function list(_0) {
    return __async(this, arguments, function* ({ l, o }) {
      try {
        return yield listOne(l, o);
      } catch (e) {
        const x = l.type === "m3u" && !l.at && /^(LIMIT|NETWORK|HTTP \d+)$/.test(C.networkError(e)) && !["EMPTY", "URL"].includes(e && e.code) ? C.xtFromUrl(l.url) : null;
        if (!x) throw e;
        try {
          const r = yield listOne(Object.assign({}, l, x), o);
          r.xt = x;
          return r;
        } catch (y) {
          throw e;
        }
      }
    });
  }
  function listOne(l, o) {
    return __async(this, null, function* () {
      const gen = newGen(), out = { exp: l.exp || 0, conns: l.conns || "", vodErr: "", serErr: "" };
      let old = null, d;
      try {
        old = yield DB.get("vod:" + l.id);
      } catch (e) {
      }
      const m = vodWriter(l.id, gen, "m"), s = vodWriter(l.id, gen, "s");
      try {
        if (l.type === "xt") {
          const info = yield patient(() => getJson(C.xtApi(l), o));
          if (!info || !info.user_info || String(info.user_info.auth) === "0") throw fail("AUTH");
          out.exp = info.user_info.exp_date ? +info.user_info.exp_date * 1e3 : 0;
          out.conns = info.user_info.max_connections || "";
          const cats = yield getJson(C.xtApi(l, "get_live_categories"), o);
          d = C.xtBuild(l, info, cats, yield getJson(C.xtApi(l, "get_live_streams"), o, 6e5));
          out.vodErr = yield fetchVod(l, o, "get_vod_categories", "get_vod_streams", C.xtMovies, m);
          if (!m.n && out.vodErr) yield copyOld(l.id, old, "m", m);
          out.serErr = yield fetchVod(l, o, "get_series_categories", "get_series", C.xtSeriesList, s);
          if (!s.n && out.serErr) yield copyOld(l.id, old, "s", s);
        } else if (l.type === "st") {
          d = yield stChannels(l, o, out);
        } else {
          let wait = null;
          const px = C.M3uParser(l.id, (x) => {
            m.add(x);
            if (m.full() && !wait) {
              wait = m.flush().catch((e) => {
                bad = e;
              }).finally(() => {
                wait = null;
              });
            }
          });
          let bad = null;
          if (l.type === "file") {
            const t = yield DB.get("file:" + l.id);
            if (t == null) throw fail("NOFILE");
            for (let i = 0; i < t.length; i += 1048576) {
              px.push(t.slice(i, i + 1048576));
              if (wait) yield wait;
            }
          } else {
            const r = yield patient(() => net(l.url, o, 12e5));
            yield C.textStream(r.body, (t) => px.push(t), C.MAX_M3U);
          }
          if (wait) yield wait;
          if (bad) throw bad;
          d = px.end();
          if (wait) yield wait;
          if (bad) throw bad;
          for (const x of d.series) {
            s.add(x);
            if (s.full()) yield s.flush();
          }
        }
        if (!d.channels.length && !m.n && !s.n) throw fail("EMPTY");
        yield DB.put("ch:" + l.id, { channels: d.channels, groups: d.groups });
        out.meta = yield saveMeta(l.id, gen, m, s);
        out.count = d.channels.length;
        out.movies = m.n;
        out.series = s.n;
        out.epg = d.epg;
        return out;
      } catch (e) {
        yield DB.delAll("vod:" + l.id + ":" + gen + ":").catch(() => {
        });
        throw e;
      }
    });
  }
  function migrate(_0) {
    return __async(this, arguments, function* ({ id }) {
      const old = yield DB.get("vod:" + id);
      if (!old) return null;
      if (old.v === 2) return old;
      const gen = newGen(), m = vodWriter(id, gen, "m"), s = vodWriter(id, gen, "s");
      for (const x of old.movies || []) {
        m.add(x);
        if (m.full()) yield m.flush();
      }
      for (const x of old.series || []) {
        s.add(x);
        if (s.full()) yield s.flush();
      }
      return saveMeta(id, gen, m, s);
    });
  }
  function epg(_0) {
    return __async(this, arguments, function* ({ src, portals, free, chans, o, from, to, desc, home, max }) {
      const p = /* @__PURE__ */ Object.create(null), n = /* @__PURE__ */ Object.create(null), icons = /* @__PURE__ */ Object.create(null), errs = [];
      let got = 0;
      const now = Date.now(), best = (ids, get) => {
        let k = "", top = 0;
        for (const x of ids) {
          const v = C.epgScore(get(x), now) || (C.freshIn(get(x), now) ? 0.01 : 0);
          if (v > top) {
            top = v;
            k = x;
          }
        }
        return k;
      };
      const list2 = chans.map((x) => ({ name: x[0], tvgName: x[1], tvg: x[2], group: x[3] })), want0 = /* @__PURE__ */ new Set(), names = /* @__PURE__ */ new Set(), by = /* @__PURE__ */ new Map();
      for (const c2 of list2) {
        if (c2.tvg) want0.add(c2.tvg);
        names.add(C.normName(c2.tvgName || c2.name));
        names.add(C.normName(c2.name));
        const cc = C.epgCc(c2, home), k = C.epgName(c2.name);
        if (!k) continue;
        if (!by.has(cc)) by.set(cc, /* @__PURE__ */ new Map());
        if (!by.get(cc).has(k)) by.get(cc).set(k, c2.name);
      }
      names.delete("");
      const reader = (u, want, onChannel, room) => __async(null, null, function* () {
        const sp = /* @__PURE__ */ Object.create(null);
        let hold = [], count = 0, err = "";
        const flat = () => {
          for (const [id, pr] of JSON.parse(JSON.stringify(hold))) (sp[id] || (sp[id] = [])).push(pr);
          hold = [];
        };
        const px = C.XmlTv(onChannel, (id, pr) => {
          if (count >= room || C.epgDummy(pr[2]) || pr[1] - pr[0] > 576e5) return;
          count++;
          hold.push([id, pr]);
          if (hold.length >= 1e3) flat();
        }, { from, to, want, desc: !!desc });
        try {
          const r = yield net(u, o, 12e5);
          yield C.textStream(r.body, (t) => px.push(t), C.MAX_EPG);
          px.end();
        } catch (e) {
          err = C.safeSource(u) + ": " + C.networkError(e);
        }
        flat();
        if (desc && desc < 600) {
          for (const k in sp) for (const x of sp[k]) if (x[3].length > desc) x[3] = x[3].slice(0, desc) + "…";
        }
        return { sp, count, err };
      });
      for (const l of portals || []) {
        try {
          const r = yield stGet(l, o, "type=itv&action=get_epg_info&period=" + Math.max(6, Math.min(120, Math.ceil((to - now) / 36e5))), 3e5), d = r && r.data || {};
          for (const id in d) {
            const k = "st:" + l.id + ":" + id;
            if (!want0.has(k) || got >= max) continue;
            const a = C.stProgs(d[id]).filter((x) => x[1] > from && x[0] < to && !C.epgDummy(x[2]));
            if (!a.length) continue;
            for (const x of a) x[3] = desc ? x[3].slice(0, desc) : "";
            p[k] = a;
            got += a.length;
          }
        } catch (e) {
          errs.push(C.safeSource(l.server) + ": " + (e && e.code && !["LIMIT"].includes(e.code) ? e.code : C.networkError(e)));
        }
      }
      for (const u of src) {
        const want = new Set(want0), sn = /* @__PURE__ */ Object.create(null), ms = [...by].map(([cc, left]) => [cc, C.epgMatcher(left, cc || "-")]);
        const q = yield reader(u, want, (ch) => {
          let hit = want.has(ch.id);
          for (const nm of ch.names) {
            const k = C.normName(nm);
            if (names.has(k)) {
              if (!n[k] && !sn[k]) sn[k] = ch.id;
              hit = true;
            }
          }
          for (const m of ms) if (m[1].add(ch)) hit = true;
          if (hit) {
            want.add(ch.id);
            if (ch.icon && !icons[ch.id]) icons[ch.id] = ch.icon;
          }
        }, max - got);
        if (q.err) errs.push(q.err);
        got += q.count;
        for (const id in q.sp) p[id] = C.mergeProgs(p[id], q.sp[id]);
        Object.assign(n, sn);
        for (const [cc, m] of ms) for (const [k, ids] of m.pairs()) {
          const key = "~" + cc + "|" + k;
          if (n[key]) continue;
          const id = best(ids, (x) => p[x]);
          if (id) n[key] = id;
        }
      }
      const missing = (fr) => {
        const m = /* @__PURE__ */ new Map();
        for (const c2 of list2) {
          const k = C.epgFind(c2, (x) => p[x], (x) => n[x], fr, home, now);
          const cc = C.epgCc(c2, home);
          if (k && C.epgGood(p[k], now) && !C.epgFar(k, p[k], cc)) continue;
          const nm = C.epgName(c2.name);
          if (!nm || !C.freeEpg(cc).length) continue;
          if (!m.has(cc)) m.set(cc, /* @__PURE__ */ new Map());
          if (!m.get(cc).has(nm)) m.get(cc).set(nm, c2.name);
        }
        return new Map([...m].sort((a, b) => b[1].size - a[1].size));
      };
      if (free) for (const [cc, left] of [...missing(false)].slice(0, 6)) {
        let err = "", any = false, i = 0;
        for (const u of C.freeEpg(cc)) {
          if (!left.size) break;
          const tag = "F:" + cc + ":" + i++ + ":", want = /* @__PURE__ */ new Set(), m = C.epgMatcher(left), ic = /* @__PURE__ */ Object.create(null), q = yield reader(u, want, (ch) => {
            if (m.add(ch)) {
              want.add(ch.id);
              if (ch.icon) ic[ch.id] = ch.icon;
            }
          }, 12e4);
          if (q.err) err = q.err;
          else any = true;
          for (const [k, ids] of m.pairs()) {
            const id = best(ids, (x) => q.sp[x]), nk = cc + "|" + k;
            if (!id) {
              const w = ids.find((x) => ic[x]);
              if (w && !icons["@" + nk]) icons["@" + nk] = ic[w];
              continue;
            }
            if (n[nk] && C.epgScore(p[n[nk]], now) >= C.epgScore(q.sp[id], now)) continue;
            const key = tag + id;
            if (!p[key]) {
              p[key] = C.mergeProgs(null, q.sp[id]);
              got += p[key].length;
            }
            n[nk] = key;
            if (ic[id]) icons[key] = icons["@" + nk] = ic[id];
            if (C.epgGood(p[key], now)) left.delete(k);
          }
        }
        if (!any && err) errs.push(err);
      }
      let old = null;
      try {
        old = yield DB.get("epg");
      } catch (e) {
      }
      if (errs.length && old && old.v === 2) {
        const op = /* @__PURE__ */ new Map();
        for (let i = 0; i < old.parts; i++) for (const [k, a] of (yield DB.get("epg:" + old.gen + ":" + i)) || []) if (C.freshIn(a, now)) op.set(k, a);
        for (const c2 of list2) {
          if (C.freshIn(p[C.epgFind(c2, (x) => p[x], (x) => n[x], true, home, now)], now)) continue;
          const k = C.epgFind(c2, (x) => op.get(x), (x) => old.n[x], true, home, now);
          if (!k) continue;
          if (!C.freshIn(p[k], now)) p[k] = op.get(k);
          for (const x of [C.normName(c2.tvgName || c2.name), "~" + C.epgCc(c2, home) + "|" + C.epgName(c2.name), C.epgCc(c2, home) + "|" + C.epgName(c2.name)]) if (old.n[x] === k) n[x] = k;
        }
      }
      const out = { got, errs, chans: Object.keys(p).length, saved: false };
      if (!out.chans && errs.length) return out;
      const gen = newGen();
      let part = [], c = 0, parts = 0, all = null;
      try {
        for (const k in p) {
          part.push([k, p[k]]);
          c += p[k].length;
          if (c >= 2500) {
            yield DB.put("epg:" + gen + ":" + parts++, part);
            part = [];
            c = 0;
          }
        }
        if (part.length) yield DB.put("epg:" + gen + ":" + parts++, part);
        yield DB.put("epg", { v: 2, gen, parts, n, ic: icons });
        yield sweep("epg:", gen);
        out.saved = true;
      } catch (e) {
        all = { p: Object.entries(p), n, ic: icons };
        try {
          yield sweep("epg:", old && old.v === 2 ? old.gen : "");
        } catch (x) {
        }
      }
      out.all = all;
      return out;
    });
  }
  root.PakerJobs = { DB, net, getJson, stPlay, stShort, run: (op, arg) => ({ list, migrate, epg })[op](arg) };
})(typeof self !== "undefined" ? self : this);
