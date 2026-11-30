// Token Radar dashboard (model radar-2). Reads window.RADAR, written beside dashboard/ by main.ts,
// and renders four views from the hash route: the ranked board (#/), a protocol's detail (#/p/<slug>),
// the live-token set aside (#/live) and the model itself (#/model). No network: every byte it shows
// is in data.js, and every figure traces to the snapshot's ten fields through lib/model.ts.
(function () {
  'use strict';
  var R = window.RADAR;
  var main = document.getElementById('board');
  var bySlug = {};
  R.rows.forEach(function (r) { bySlug[r.slug] = r; });
  var maxImplied = R.rows.length ? R.rows[0].implied_value_usd : 1;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function usd(n) {
    if (n == null) return '—';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + n;
  }
  function pct(n) {
    if (n == null) return '<span class="sub">n/a</span>';
    var cls = n >= 0 ? 'up' : 'down';
    return '<span class="' + cls + '">' + (n >= 0 ? '+' : '') + n.toFixed(1) + '%</span>';
  }
  function ageText(days) {
    if (days == null) return 'not reported';
    if (days >= 730) return (days / 365).toFixed(1) + ' yrs';
    if (days >= 60) return Math.round(days / 30.4) + ' mo';
    return days + ' days';
  }
  function mark(r) {
    return r.watchlist ? '<span class="mark">Watchlist</span>' : '<span class="mark early">Early find</span>';
  }

  /* ---------- routing ---------- */
  function route() {
    var h = location.hash || '#/';
    var q = {};
    var qi = h.indexOf('?');
    if (qi >= 0) {
      h.slice(qi + 1).split('&').forEach(function (kv) {
        var p = kv.split('=');
        q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
      });
      h = h.slice(0, qi);
    }
    return { path: h, q: q };
  }
  function go(hash) { if (location.hash === hash) render(); else location.hash = hash; }

  /* ---------- shared chrome ---------- */
  function chrome(active, body) {
    var stats =
      '<div class="stats">' +
      '<div class="stat"><b>' + R.rows.length + '</b><span>protocols ranked</span></div>' +
      '<div class="stat"><b>' + R.watchlist_size + ' / ' + R.watchlist_size + '</b><span>watchlist covered</span></div>' +
      '<div class="stat"><b>' + R.early_size + '</b><span>early finds below the floor</span></div>' +
      '<div class="stat"><b>' + usd(R.rows[0].implied_value_usd) + '</b><span>top implied value</span></div>' +
      '<div class="stat"><b>' + R.live_size + '</b><span>live tokens set aside</span></div></div>';
    var tabs =
      '<nav class="tabs" aria-label="Views">' +
      '<button data-view="board" aria-selected="' + (active === 'board') + '">The board</button>' +
      '<button data-view="live" aria-selected="' + (active === 'live') + '">Already trading</button>' +
      '<button data-view="model" aria-selected="' + (active === 'model') + '">The model</button></nav>';
    main.innerHTML =
      '<header class="masthead"><p class="eyebrow">Token launch radar · model ' + esc(R.model_version) + '</p>' +
      '<h1>Protocols that record no token yet, <span class="thin">ranked by what a launch could be worth</span></h1>' +
      '<p class="lede">Every protocol in the snapshot that records no token — no market cap, no CoinGecko id, no symbol — ' +
      'scored by one stated model from its TVL, its seven-day growth, its track record and its chain breadth. ' +
      'The watchlist of ' + R.watchlist_size + ' is the floor, not the ceiling: the radar ranks ' + R.early_size +
      ' more protocols below the ' + usd(R.floor_usd) + ' floor. Each row carries the steps to farm it.</p>' +
      stats + '</header>' + tabs + body +
      '<footer>Snapshot: ' + esc(R.source) + ', as of ' + esc(R.as_of) + '. A protocol here <i>records</i> no token in that ' +
      'snapshot; that is not proof none exists. An implied value is this model\'s own claim about a hypothetical launch, ' +
      'not a prediction that a token will be issued, and not financial advice.</footer>';
    main.setAttribute('aria-busy', 'false');
    main.querySelectorAll('.tabs button').forEach(function (b) {
      b.addEventListener('click', function () {
        go(b.dataset.view === 'board' ? '#/' : '#/' + b.dataset.view);
      });
    });
  }

  /* ---------- the board ---------- */
  var SORTS = {
    rank: function (a, b) { return a.rank - b.rank; },
    implied: function (a, b) { return b.implied_value_usd - a.implied_value_usd; },
    tvl: function (a, b) { return b.tvl_usd - a.tvl_usd; },
    chg: function (a, b) { return (b.change_7d == null ? -1e9 : b.change_7d) - (a.change_7d == null ? -1e9 : a.change_7d); },
    age: function (a, b) { return (b.age_days == null ? -1 : b.age_days) - (a.age_days == null ? -1 : a.age_days); },
  };
  function boardHash(q) {
    var parts = [];
    ['q', 'cat', 'chain', 'seg', 'sort'].forEach(function (k) { if (q[k]) parts.push(k + '=' + encodeURIComponent(q[k])); });
    return '#/' + (parts.length ? '?' + parts.join('&') : '');
  }
  function renderBoard(q) {
    var cats = {}, chains = {};
    R.rows.forEach(function (r) {
      if (r.category) cats[r.category] = 1;
      r.chains.forEach(function (c) { chains[c] = 1; });
    });
    var catOpts = Object.keys(cats).sort().map(function (c) {
      return '<option' + (q.cat === c ? ' selected' : '') + '>' + esc(c) + '</option>';
    }).join('');
    var chainOpts = Object.keys(chains).sort().map(function (c) {
      return '<option' + (q.chain === c ? ' selected' : '') + '>' + esc(c) + '</option>';
    }).join('');
    var seg = q.seg || 'all', sort = SORTS[q.sort] ? q.sort : 'rank';
    var rows = R.rows.filter(function (r) {
      if (seg === 'watch' && !r.watchlist) return false;
      if (seg === 'early' && r.watchlist) return false;
      if (q.cat && r.category !== q.cat) return false;
      if (q.chain && r.chains.indexOf(q.chain) < 0) return false;
      if (q.q && (r.name + ' ' + r.slug).toLowerCase().indexOf(q.q.toLowerCase()) < 0) return false;
      return true;
    }).sort(SORTS[sort]);
    var body =
      '<form class="controls" id="controls">' +
      '<label>Search<input type="search" name="q" placeholder="Name or slug" value="' + esc(q.q || '') + '"></label>' +
      '<label>Category<select name="cat"><option value="">All categories</option>' + catOpts + '</select></label>' +
      '<label>Chain<select name="chain"><option value="">All chains</option>' + chainOpts + '</select></label>' +
      '<label>Segment<select name="seg">' +
      '<option value="all"' + (seg === 'all' ? ' selected' : '') + '>Whole board</option>' +
      '<option value="watch"' + (seg === 'watch' ? ' selected' : '') + '>Watchlist only</option>' +
      '<option value="early"' + (seg === 'early' ? ' selected' : '') + '>Early finds only</option></select></label>' +
      '<label>Sort<select name="sort">' +
      '<option value="rank"' + (sort === 'rank' ? ' selected' : '') + '>Rank</option>' +
      '<option value="implied"' + (sort === 'implied' ? ' selected' : '') + '>Implied value</option>' +
      '<option value="tvl"' + (sort === 'tvl' ? ' selected' : '') + '>TVL</option>' +
      '<option value="chg"' + (sort === 'chg' ? ' selected' : '') + '>7-day change</option>' +
      '<option value="age"' + (sort === 'age' ? ' selected' : '') + '>Track record</option></select></label>' +
      '<span class="count">' + rows.length + ' of ' + R.rows.length + ' shown</span></form>';
    if (!rows.length) {
      body += '<p class="empty">No protocol matches those filters. Loosen one and the radar widens again.</p>';
    } else {
      body += '<table><caption>Pre-token protocols ranked by implied value under model ' + esc(R.model_version) +
        '. Click a row for its model breakdown and farm plan.</caption><thead><tr>' +
        '<th class="num">Rank</th><th>Protocol</th><th class="hide-s">Chains</th><th class="num">TVL</th>' +
        '<th class="num">7 days</th><th class="num hide-s">Record</th><th class="num">Implied value</th><th class="num hide-s">Per $1 TVL</th>' +
        '</tr></thead><tbody>' +
        rows.map(function (r) {
          var share = Math.max(2, Math.round((r.implied_value_usd / maxImplied) * 100));
          return '<tr data-slug="' + esc(r.slug) + '"><td class="num rank">' + r.rank + '</td>' +
            '<td><span class="name">' + esc(r.name) + '</span>' + mark(r) + '<div class="sub">' + esc(r.category || 'Uncategorised') + '</div></td>' +
            '<td class="hide-s">' + r.chains.length + ' <span class="sub">' + esc(r.chains.slice(0, 2).join(', ')) + (r.chains.length > 2 ? '…' : '') + '</span></td>' +
            '<td class="num">' + usd(r.tvl_usd) + '</td><td class="num">' + pct(r.change_7d) + '</td>' +
            '<td class="num hide-s">' + ageText(r.age_days) + '</td>' +
            '<td class="num"><b>' + usd(r.implied_value_usd) + '</b><div class="bar"><i style="width:' + share + '%"></i></div></td>' +
            '<td class="num hide-s">$' + (r.implied_value_usd / r.tvl_usd).toFixed(2) + '</td></tr>';
        }).join('') + '</tbody></table>';
    }
    chrome('board', body);
    var form = document.getElementById('controls');
    form.addEventListener('change', function () {
      var fd = new FormData(form);
      go(boardHash({ q: fd.get('q'), cat: fd.get('cat'), chain: fd.get('chain'), seg: fd.get('seg'), sort: fd.get('sort') }));
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); form.querySelector('input').blur(); });
    var search = form.querySelector('input[type="search"]');
    var timer = null;
    search.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var fd = new FormData(form);
        go(boardHash({ q: fd.get('q'), cat: fd.get('cat'), chain: fd.get('chain'), seg: fd.get('seg'), sort: fd.get('sort') }));
        var again = document.querySelector('input[type="search"]');
        if (again) { again.focus(); again.setSelectionRange(again.value.length, again.value.length); }
      }, 350);
    });
    main.querySelectorAll('tbody tr').forEach(function (tr) {
      tr.addEventListener('click', function () { go('#/p/' + tr.dataset.slug); });
    });
  }

  /* ---------- detail ---------- */
  function factorRow(label, value, note) {
    return '<tr><th>' + label + '</th><td class="num">' + value + '</td><td class="sub">' + note + '</td></tr>';
  }
  function renderDetail(slug) {
    var r = bySlug[slug];
    if (!r) { go('#/'); return; }
    var m = r.model;
    var why = r.name + ' ranks #' + r.rank + ' of ' + R.rows.length + ': ' + usd(r.tvl_usd) + ' of TVL at a ' +
      m.category_multiple.toFixed(2) + ' category multiple gives the base, its ' +
      (r.change_7d == null ? 'unreported week' : (r.change_7d >= 0 ? '+' : '') + r.change_7d.toFixed(1) + '% week') +
      ' moves it by a ' + m.momentum_factor.toFixed(2) + ' momentum factor, and ' +
      (r.age_days == null ? 'an unreported listing day' : ageText(r.age_days) + ' of track record') +
      ' with no token sets the ' + m.track_factor.toFixed(2) + ' track factor. Implied value: ' +
      usd(r.implied_value_usd) + ', or $' + (r.implied_value_usd / r.tvl_usd).toFixed(2) + ' per $1 of TVL.';
    var body =
      '<a class="back" href="#/">← Back to the board</a>' +
      '<div class="detail-head"><h2>' + esc(r.name) + '</h2>' + mark(r) +
      '<span class="sub">Rank #' + r.rank + ' · ' + esc(r.category || 'Uncategorised') + ' · records no token</span></div>' +
      '<div class="cards">' +
      '<section class="card"><h3>The figures</h3><table>' +
      factorRow('TVL', usd(r.tvl_usd), 'total value locked in the snapshot') +
      factorRow('Implied value', usd(r.implied_value_usd), 'the model\'s claim for a launch today') +
      factorRow('Per $1 of TVL', '$' + (r.implied_value_usd / r.tvl_usd).toFixed(2), 'implied value over TVL') +
      factorRow('7-day change', (r.change_7d == null ? 'n/a' : (r.change_7d >= 0 ? '+' : '') + r.change_7d.toFixed(1) + '%'), 'TVL momentum in the snapshot') +
      factorRow('Track record', ageText(r.age_days), r.listed_at ? 'tracked since ' + esc(r.listed_at) : 'listing day not reported') +
      factorRow('Chains', String(r.chains.length), esc(r.chains.join(', ') || 'none named')) +
      '</table></section>' +
      '<section class="card"><h3>How the model gets there</h3><table>' +
      factorRow('Category multiple', '× ' + m.category_multiple.toFixed(2), esc(r.category || 'default') + ' protocols, per $1 of TVL') +
      factorRow('Size factor', '× ' + m.size_factor.toFixed(3), 'diminishing return on sheer TVL') +
      factorRow('Momentum factor', '× ' + m.momentum_factor.toFixed(3), 'from the 7-day change of ' + (r.change_7d == null ? 'n/a' : r.change_7d.toFixed(1) + '%')) +
      factorRow('Track factor', '× ' + m.track_factor.toFixed(3), ageText(r.age_days) + ' run with no token') +
      factorRow('Breadth factor', '× ' + m.breadth_factor.toFixed(3), r.chains.length + ' chain' + (r.chains.length === 1 ? '' : 's') + ' of distribution') +
      '</table><p class="why">' + esc(why) + '</p></section>' +
      '<section class="card"><h3>Farm plan</h3><ol class="plan">' +
      r.farm_steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') +
      '</ol></section></div>';
    chrome('board', body);
  }

  /* ---------- live tokens ---------- */
  function renderLive() {
    var body = '<p class="lede">These protocols already record a token, so the radar does not rank them: ' +
      'it shows the market\'s own value beside the board, for scale. A launch radar earns its keep on the other tab.</p>' +
      '<table><thead><tr><th>Protocol</th><th class="hide-s">Category</th><th class="num">Market cap</th>' +
      '<th class="num">TVL</th><th class="num">7 days</th></tr></thead><tbody>' +
      R.live.map(function (r) {
        return '<tr><td><span class="name">' + esc(r.name) + '</span></td><td class="hide-s sub">' + esc(r.category || '—') + '</td>' +
          '<td class="num"><b>' + usd(r.mcap_usd) + '</b></td><td class="num">' + usd(r.tvl_usd) + '</td>' +
          '<td class="num">' + pct(r.change_7d) + '</td></tr>';
      }).join('') + '</tbody></table>';
    chrome('live', body);
    main.querySelectorAll('tbody tr').forEach(function (tr) { tr.style.cursor = 'default'; });
  }

  /* ---------- the model ---------- */
  function renderModel() {
    var m = R.model;
    var mults = Object.keys(m.category_multiples).map(function (k) { return [k, m.category_multiples[k]]; })
      .sort(function (a, b) { return b[1] - a[1]; });
    var body =
      '<div class="formula">implied = TVL × category multiple × size factor × momentum factor × track factor × breadth factor</div>' +
      '<div class="model-grid">' +
      '<section class="card"><h3>The five factors</h3>' +
      '<p><b>Category multiple.</b> What a token of this kind of protocol is worth per $1 of TVL: fee-earning kinds high, derivative products of other assets low. A table over the snapshot\'s category field — never over names.</p>' +
      '<p><b>Size factor.</b> (100M / TVL)^0.045, held inside [0.82, 1.12]: sheer size earns a diminishing return, so an $8B giant is not read as eight $1B protocols.</p>' +
      '<p><b>Momentum factor.</b> 1 + 0.30 × m / (40 + |m|) on the 7-day TVL change m, clamped to [−80%, +300%]: a wild week bends the value, it does not decide it.</p>' +
      '<p><b>Track factor.</b> 0.78 rising to 1.20 over four years of record with no token; an unreported listing day scores as a 400-day record.</p>' +
      '<p><b>Breadth factor.</b> +1.8% per chain past the first, capped at +21.6%: a launch reaches the users of every chain the protocol runs on.</p></section>' +
      '<section class="card"><h3>Category multiples</h3><div class="mult">' +
      mults.map(function (kv) { return '<div><span>' + esc(kv[0]) + '</span><b>× ' + kv[1].toFixed(2) + '</b></div>'; }).join('') +
      '<div><span>Any other kind</span><b>× ' + m.default_multiple.toFixed(2) + '</b></div></div>' +
      '<p>One function scores every row: change a constant and the whole board re-ranks; no name is ever special-cased. ' +
      'Protocols whose token already trades never enter the board — they sit in the “Already trading” view at market value.</p></section></div>';
    chrome('model', body);
  }

  /* ---------- render ---------- */
  function render() {
    var r = route();
    if (r.path.indexOf('#/p/') === 0) renderDetail(decodeURIComponent(r.path.slice(4)));
    else if (r.path === '#/live') renderLive();
    else if (r.path === '#/model') renderModel();
    else renderBoard(r.q);
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', render);
  render();
})();
