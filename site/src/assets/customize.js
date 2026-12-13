/* HuMS Corpus: Customize page. Filters the corpus table and zips the chosen files in the browser. */
(function () {
  "use strict";
  var conf = JSON.parse(document.getElementById("custom-conf").textContent);
  var PAGE = 25, cols, rows, idx = {}, nums = {}, state = { cats: {}, ranges: {} };
  var filtered = [], sortCol = null, sortDir = 1, page = 0, audio = new Audio(), playing = null;
  var $ = function (id) { return document.getElementById(id); };
  var el = function (tag, attrs, text) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (k === "class") e.className = attrs[k]; else e.setAttribute(k, attrs[k]); }
    if (text != null) e.textContent = text;
    return e;
  };
  // Display labels for a few raw values (the spreadsheet keeps the originals).
  var LABEL = { "Ukranian": "Ukrainian", "Children": "Child" };
  var label = function (v) { v = String(v).trim(); return LABEL[v] || v; };
  var num = function (v) { var n = parseFloat(v); return isFinite(n) ? n : null; };
  var fmt = function (n, step) { var d = step >= 1 ? 0 : step >= 0.1 ? 1 : 2; return n.toFixed(d); };

  fetch("/data/hums.json").then(function (r) { return r.json(); }).then(function (d) {
    cols = d.cols; rows = d.rows;
    cols.forEach(function (c, i) { idx[c] = i; });
    conf.ranges.forEach(function (r) { nums[r.column] = rows.map(function (row) { return num(row[idx[r.column]]); }); });
    buildFilters(); readHash(); apply();
    $("download").disabled = $("download-csv").disabled = false;
  }).catch(function () { $("filters").textContent = "Sorry, the corpus table could not be loaded."; });

  /* ---------- filters ---------- */
  function buildFilters() {
    var box = $("filters"); box.textContent = "";
    conf.categories.forEach(function (c) {
      var counts = {};
      rows.forEach(function (r) { var v = label(r[idx[c.column]]); counts[v] = (counts[v] || 0) + 1; });
      var vals = Object.keys(counts).sort(function (a, b) {
        var na = /^T\d+$/.test(a) ? +a.slice(1) : null, nb = /^T\d+$/.test(b) ? +b.slice(1) : null;
        return na !== null && nb !== null ? na - nb : a.localeCompare(b);
      });
      state.cats[c.column] = new Set(vals);
      var wrap = el("details", { class: "fgroup" }); if (!c.collapsed) wrap.open = true;
      wrap.appendChild(el("summary", null, c.label));
      var list = el("div", { class: "checks" + (vals.length > 6 ? " cols" : "") });
      vals.forEach(function (v) {
        var lab = el("label"), cb = el("input", { type: "checkbox", value: v });
        cb.checked = true; cb.dataset.col = c.column;
        cb.addEventListener("change", function () {
          cb.checked ? state.cats[c.column].add(v) : state.cats[c.column].delete(v); page = 0; apply();
        });
        lab.appendChild(cb); lab.appendChild(document.createTextNode(" " + v + " ")); lab.appendChild(el("span", { class: "n" }, counts[v].toLocaleString()));
        list.appendChild(lab);
      });
      wrap.appendChild(list); box.appendChild(wrap);
    });
    conf.ranges.forEach(function (r) {
      var vals = nums[r.column].filter(function (v) { return v !== null; });
      var lo = Math.floor(Math.min.apply(null, vals) / r.step) * r.step, hi = Math.ceil(Math.max.apply(null, vals) / r.step) * r.step;
      lo = +lo.toFixed(4); hi = +hi.toFixed(4);
      state.ranges[r.column] = { min: lo, max: hi, lo: lo, hi: hi, step: r.step };
      var g = el("div", { class: "fgroup range" });
      var head = el("div", { class: "range-head" }); head.appendChild(el("span", { class: "rlabel" }, r.label));
      var out = el("output"); head.appendChild(out); g.appendChild(head);
      var dual = el("div", { class: "dual" }), track = el("div", { class: "track" }), fill = el("div", { class: "fill" });
      track.appendChild(fill); dual.appendChild(track);
      var a = el("input", { type: "range", min: lo, max: hi, step: r.step, value: lo, "aria-label": r.label + " minimum" });
      var b = el("input", { type: "range", min: lo, max: hi, step: r.step, value: hi, "aria-label": r.label + " maximum" });
      dual.appendChild(a); dual.appendChild(b); g.appendChild(dual);
      var st = state.ranges[r.column];
      st.sync = function () {
        a.value = st.lo; b.value = st.hi;
        out.textContent = fmt(st.lo, r.step) + " – " + fmt(st.hi, r.step);
        var p = function (v) { return ((v - lo) / (hi - lo)) * 100; };
        fill.style.left = p(st.lo) + "%"; fill.style.right = (100 - p(st.hi)) + "%";
        g.classList.toggle("active", st.lo > lo || st.hi < hi);
      };
      var t; var on = function () {
        var x = +a.value, y = +b.value; if (x > y) { if (this === a) x = y; else y = x; }
        st.lo = x; st.hi = y; st.sync(); clearTimeout(t); t = setTimeout(function () { page = 0; apply(); }, 60);
      };
      a.addEventListener("input", on); b.addEventListener("input", on);
      st.sync(); box.appendChild(g);
    });
  }

  $("reset").addEventListener("click", function () {
    document.querySelectorAll("#filters input[type=checkbox]").forEach(function (cb) { cb.checked = true; state.cats[cb.dataset.col].add(cb.value); });
    for (var k in state.ranges) { var s = state.ranges[k]; s.lo = s.min; s.hi = s.max; s.sync(); }
    page = 0; apply();
  });

  function apply() {
    filtered = [];
    for (var i = 0; i < rows.length; i++) {
      var ok = true, r = rows[i];
      for (var c in state.cats) { if (!state.cats[c].has(label(r[idx[c]]))) { ok = false; break; } }
      if (ok) for (var k in state.ranges) {
        var s = state.ranges[k]; if (s.lo <= s.min && s.hi >= s.max) continue; // untouched: keep blanks too
        var v = nums[k][i]; if (v === null || v < s.lo - 1e-9 || v > s.hi + 1e-9) { ok = false; break; }
      }
      if (ok) filtered.push(i);
    }
    if (sortCol) sortRows();
    writeHash(); render();
  }

  /* ---------- share filters through the URL ---------- */
  function writeHash() {
    var parts = [];
    for (var c in state.cats) {
      var all = document.querySelectorAll('#filters input[data-col="' + c + '"]').length;
      if (state.cats[c].size < all) parts.push(c + "=" + Array.from(state.cats[c]).map(encodeURIComponent).join("|"));
    }
    for (var k in state.ranges) { var s = state.ranges[k]; if (s.lo > s.min || s.hi < s.max) parts.push(k + "=" + s.lo + "~" + s.hi); }
    history.replaceState(null, "", parts.length ? "#" + parts.join("&") : location.pathname);
  }
  function readHash() {
    if (!location.hash) return;
    location.hash.slice(1).split("&").forEach(function (p) {
      var kv = p.split("="), k = decodeURIComponent(kv[0]), v = kv[1] || "";
      if (state.cats[k]) {
        var keep = new Set(v.split("|").map(decodeURIComponent));
        document.querySelectorAll('#filters input[data-col="' + k + '"]').forEach(function (cb) {
          cb.checked = keep.has(cb.value); cb.checked ? state.cats[k].add(cb.value) : state.cats[k].delete(cb.value);
        });
      } else if (state.ranges[k]) {
        var s = state.ranges[k], lh = v.split("~").map(Number);
        if (isFinite(lh[0]) && isFinite(lh[1])) { s.lo = Math.max(s.min, lh[0]); s.hi = Math.min(s.max, lh[1]); s.sync(); }
      }
    });
  }

  /* ---------- table ---------- */
  function sortRows() {
    var j = idx[sortCol], numeric = nums[sortCol] || null;
    filtered.sort(function (x, y) {
      var a = numeric ? numeric[x] : rows[x][j], b = numeric ? numeric[y] : rows[y][j];
      if (numeric) { if (a === null) return 1; if (b === null) return -1; return (a - b) * sortDir; }
      return String(a).localeCompare(String(b), undefined, { numeric: true }) * sortDir;
    });
  }
  function render() {
    var n = filtered.length;
    $("count").innerHTML = "<strong>" + n.toLocaleString() + "</strong> of " + rows.length.toLocaleString() + " recordings match";
    var over = n > conf.max;
    $("download").disabled = n === 0 || over;
    $("download-csv").disabled = n === 0;
    $("dl-note").innerHTML = n === 0 ? "No recordings match these filters." : over
      ? "Zips are limited to " + conf.max.toLocaleString() + " recordings. Narrow the filters, download the spreadsheet only, or get the <a href=\"/download/\">full corpus</a>."
      : "About " + estimate(n) + " to download.";
    var thead = $("table").tHead; thead.textContent = "";
    var hr = el("tr"); hr.appendChild(el("th", { scope: "col", class: "play-col" }, ""));
    conf.table.forEach(function (t) {
      var th = el("th", { scope: "col" }), b = el("button", { type: "button" }, t.label);
      if (sortCol === t.column) th.setAttribute("aria-sort", sortDir > 0 ? "ascending" : "descending");
      b.addEventListener("click", function () { sortDir = sortCol === t.column ? -sortDir : 1; sortCol = t.column; sortRows(); page = 0; render(); });
      th.appendChild(b); hr.appendChild(th);
    });
    thead.appendChild(hr);
    var tb = $("table").tBodies[0]; tb.textContent = "";
    var pages = Math.max(1, Math.ceil(n / PAGE)); if (page >= pages) page = pages - 1;
    filtered.slice(page * PAGE, page * PAGE + PAGE).forEach(function (i) {
      var r = rows[i], tr = el("tr"), name = r[idx.sound];
      var td = el("td", { class: "play-col" }), pb = el("button", { type: "button", class: "play", "aria-label": "Play " + name });
      pb.addEventListener("click", function () { toggle(name, pb); });
      if (playing === name) pb.classList.add("on");
      td.appendChild(pb); tr.appendChild(td);
      conf.table.forEach(function (t) {
        var v = r[idx[t.column]], cell = el("td", t.column === "Text" ? { class: "text" } : t.column === "sound" ? { class: "mono" } : null);
        cell.textContent = t.column === "sound" ? v.replace(/\.wav$/, "") : nums[t.column] ? (v === "" || v === "NA" ? "–" : +(+v).toFixed(2)) : label(v);
        tr.appendChild(cell);
      });
      tb.appendChild(tr);
    });
    var pg = $("pager"); pg.textContent = "";
    if (pages > 1) {
      var mk = function (txt, p, dis) { var b = el("button", { type: "button" }, txt); b.disabled = dis; b.addEventListener("click", function () { page = p; render(); $("table").scrollIntoView({ block: "nearest" }); }); return b; };
      pg.appendChild(mk("← Previous", page - 1, page === 0));
      pg.appendChild(el("span", null, "Page " + (page + 1) + " of " + pages));
      pg.appendChild(mk("Next →", page + 1, page >= pages - 1));
    }
  }
  function toggle(name, btn) {
    document.querySelectorAll(".play.on").forEach(function (b) { b.classList.remove("on"); });
    if (playing === name && !audio.paused) { audio.pause(); playing = null; return; }
    audio.src = conf.raw + "/sounds/" + encodeURIComponent(name); audio.play(); playing = name; btn.classList.add("on");
  }
  audio.addEventListener("ended", function () { playing = null; document.querySelectorAll(".play.on").forEach(function (b) { b.classList.remove("on"); }); });

  /* ---------- download ---------- */
  function estimate(n) {
    var mb = n * (($("inc-sounds").checked ? 0.21 : 0) + ($("inc-specs").checked ? 0.11 : 0)) + n * 0.0006;
    return mb < 1 ? "1 MB" : mb < 1000 ? Math.round(mb) + " MB" : (mb / 1000).toFixed(1) + " GB";
  }
  ["inc-sounds", "inc-specs"].forEach(function (id) { $(id).addEventListener("change", render); });
  function csvField(v) { return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function csvText() {
    var out = [cols.map(csvField).join(",")];
    filtered.forEach(function (i) { out.push(rows[i].map(csvField).join(",")); });
    return out.join("\n") + "\n";
  }
  function describe() {
    var lines = ["HuMS Corpus: custom subset", "Downloaded " + new Date().toISOString().slice(0, 10) + " from https://hums-corpus.org/customize/", "Recordings: " + filtered.length, "", "Filters:"];
    conf.categories.forEach(function (c) {
      var all = document.querySelectorAll('#filters input[data-col="' + c.column + '"]').length, s = state.cats[c.column];
      lines.push("  " + c.label + ": " + (s.size === all ? "all" : Array.from(s).join(", ")));
    });
    conf.ranges.forEach(function (r) {
      var s = state.ranges[r.column];
      lines.push("  " + r.label + ": " + (s.lo <= s.min && s.hi >= s.max ? "any" : fmt(s.lo, r.step) + " to " + fmt(s.hi, r.step)));
    });
    lines.push("", "Filter link: " + location.href, "", "Files: HuMS-custom.csv (all columns of the full corpus spreadsheet), sounds/, spectrograms/.");
    return lines.join("\n") + "\n";
  }
  function save(blob, name) {
    var a = el("a", { href: URL.createObjectURL(blob), download: name }); document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  $("download-csv").addEventListener("click", function () { save(new Blob([csvText()], { type: "text/csv" }), "HuMS-custom.csv"); });

  var cancelled = false;
  $("cancel").addEventListener("click", function () { cancelled = true; });
  $("download").addEventListener("click", function () {
    var list = filtered.map(function (i) { return rows[i][idx.sound]; }), jobs = [];
    list.forEach(function (n) {
      if ($("inc-sounds").checked) jobs.push({ url: conf.raw + "/sounds/" + encodeURIComponent(n), path: "sounds/" + n });
      if ($("inc-specs").checked) jobs.push({ url: conf.raw + "/spectrograms/" + encodeURIComponent(n) + ".png", path: "spectrograms/" + n + ".png" });
    });
    var chunks = [], failed = [], done = 0, bytes = 0, enc = new TextEncoder();
    var zip = new fflate.Zip(function (err, chunk, final) {
      if (err) { finish("Something went wrong while building the zip."); return; }
      chunks.push(chunk);
      if (final) { save(new Blob(chunks, { type: "application/zip" }), "HuMS-custom.zip"); finish(failed.length ? failed.length + " files could not be fetched; they are listed in MISSING.txt." : "Done. Your zip has been saved."); }
    });
    var add = function (path, data) { var f = new fflate.ZipPassThrough("HuMS-custom/" + path); zip.add(f); f.push(data, true); };
    add("HuMS-custom.csv", enc.encode(csvText()));
    add("README.txt", enc.encode(describe()));
    cancelled = false; busy(true); progress(0, jobs.length, 0);
    var next = 0, active = 0;
    (function pump() {
      if (cancelled) { finish("Download cancelled."); return; }
      if (next >= jobs.length && active === 0) {
        if (failed.length) add("MISSING.txt", enc.encode(failed.join("\n") + "\n"));
        zip.end(); return;
      }
      while (active < 6 && next < jobs.length) {
        var j = jobs[next++]; active++;
        fetchRetry(j.url, 2).then(function (j) { return function (buf) {
          if (!cancelled) { add(j.path, new Uint8Array(buf)); bytes += buf.byteLength; }
        }; }(j), function (j) { return function () { failed.push(j.path); }; }(j)).then(function () {
          active--; done++; progress(done, jobs.length, bytes); pump();
        });
      }
    })();
  });
  function fetchRetry(url, n) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .catch(function (e) { if (n > 0) return new Promise(function (ok) { setTimeout(ok, 800); }).then(function () { return fetchRetry(url, n - 1); }); throw e; });
  }
  function busy(on) {
    $("progress").hidden = !on && !$("progress").querySelector("p").textContent;
    $("download").disabled = $("download-csv").disabled = on;
    $("cancel").hidden = !on;
    document.querySelectorAll("#filters input, #reset").forEach(function (i) { i.disabled = on; });
  }
  function progress(d, t, b) {
    $("progress").hidden = false;
    $("progress").querySelector("span").style.width = (t ? (d / t) * 100 : 100) + "%";
    $("progress").querySelector("p").textContent = "Fetching files from GitHub: " + d.toLocaleString() + " of " + t.toLocaleString() + " (" + Math.round(b / 1e6) + " MB)";
  }
  function finish(msg) { $("progress").querySelector("p").textContent = msg; busy(false); render(); }
})();
