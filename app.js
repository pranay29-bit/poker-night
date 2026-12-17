(() => {
  const KEY = 'pokerNight.v1';
  const $ = s => document.querySelector(s);
  const store = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || { sessions: {} }; } catch { return { sessions: {} }; } })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} };
  const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const hour = new Date().getHours();
  let slot = hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : hour < 21 ? 'Evening' : 'Night';
  let cur = null; // session key
  // Winner stickers: players whose name matches get this image if they win
  const STICKERS = [
    { re: /\b(golu|pranay)\b/i, img: 'assets/golu.webp' },
    { re: /\b(anuj|bhua)\b/i, img: 'assets/anuj.webp' },
    { re: /\b(bhaisahab|parakh)\b/i, img: 'assets/parakh.webp', cutout: true },
    { re: /\b(kavish|krc)\b/i, img: 'assets/kavish.webp', cutout: true },
    { re: /\b(tushar|bantu)\b/i, img: 'assets/tushar.webp', cutout: true },
    { re: /\b(aditya|raju)\b/i, img: 'assets/raju.webp', cutout: true }
  ];
  const ICON = { Morning: '🌅', Afternoon: '☀️', Evening: '🌆', Night: '🌙' };
  const fmtDate = d => new Date(d + 'T00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const fmt = n => (n > 0 ? '+' : '') + (Math.round(n * 100) / 100);
  const cls = n => n > 0 ? 'pos' : n < 0 ? 'neg' : '';
  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sess = () => store.sessions[cur];
  const total = p => p.scores.reduce((a, b) => a + (+b || 0), 0);
  const gameSum = (s, i) => s.players.reduce((a, p) => a + (+p.scores[i] || 0), 0);
  const isZero = n => Math.abs(n) < 0.005;
  const badGame = s => { for (let i = 0; i < s.games; i++) if (!isZero(gameSum(s, i))) return i; return -1; };
  const sumLabel = n => isZero(n) ? '✓ 0' : '⚠ ' + fmt(n);
  function warn(msg) { $('#warnMsg').textContent = msg; $('#warnDlg').showModal(); }
  function paintSums() {
    const s = sess();
    for (let i = 0; i < s.games; i++) {
      const el = $('#s' + i); if (!el) continue;
      const v = gameSum(s, i); el.textContent = sumLabel(v); el.className = isZero(v) ? 'ok' : 'bad';
    }
  }

  // HOME
  $('#date').value = today();
  function paintSlots() { document.querySelectorAll('#slots button').forEach(b => b.classList.toggle('on', b.dataset.slot === slot)); }
  $('#slots').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { slot = b.dataset.slot; paintSlots(); } });
  paintSlots();

  function paintHistory() {
    const keys = Object.keys(store.sessions).sort().reverse();
    $('#historyPanel').hidden = !keys.length;
    $('#history').innerHTML = keys.map(k => {
      const [d, s] = k.split('|'); const n = store.sessions[k].players.length;
      return `<li><button data-k="${k}"><span>${ICON[s]} ${fmtDate(d)} · ${s}</span><small>${n} player${n === 1 ? '' : 's'}</small></button></li>`;
    }).join('');
  }
  $('#history').addEventListener('click', e => { const b = e.target.closest('button'); if (b) openTable(b.dataset.k); });
  $('#open').onclick = () => { const d = $('#date').value; if (!d) return $('#date').focus(); openTable(d + '|' + slot); };

  function openTable(k) {
    cur = k;
    if (!store.sessions[k]) { store.sessions[k] = { players: [], games: 1 }; save(); }
    const [d, s] = k.split('|');
    $('#tableTitle').textContent = `${ICON[s]} ${fmtDate(d)} · ${s}`;
    $('#home').hidden = true; $('#table').hidden = false;
    render(); window.scrollTo(0, 0);
  }
  $('#back').onclick = () => { cur = null; $('#table').hidden = true; $('#home').hidden = false; paintHistory(); };

  // TABLE
  function render() {
    const s = sess(); const g = s.games;
    $('#empty').hidden = s.players.length > 0;
    $('#settle').disabled = !s.players.length;
    if (!s.players.length) { $('#grid').innerHTML = ''; return; }
    let h = '<thead><tr><th style="text-align:left">Player</th>';
    for (let i = 0; i < g; i++) h += `<th>Game ${i + 1}</th>`;
    h += '</tr></thead><tbody>';
    s.players.forEach((p, pi) => {
      h += `<tr><td class="name"><button data-del="${pi}" title="Remove ${esc(p.name)}" aria-label="Remove ${esc(p.name)}">✕</button>${esc(p.name)}</td>`;
      for (let i = 0; i < g; i++) {
        const v = p.scores[i] ?? 0;
        h += `<td><div class="cell"><input type="number" step="any" inputmode="decimal" value="${v === 0 ? '' : v}" placeholder="0" class="${cls(v)}" data-p="${pi}" data-g="${i}" aria-label="${esc(p.name)} game ${i + 1}"><button data-flip="${pi}:${i}" title="Flip sign" aria-label="Flip sign">±</button></div></td>`;
      }
      h += '</tr>';
    });
    h += '</tbody><tfoot><tr><td class="name">Game check</td>';
    for (let i = 0; i < g; i++) h += `<td id="s${i}"></td>`;
    $('#grid').innerHTML = h + '</tr></tfoot>';
    paintSums();
  }
  $('#addForm').onsubmit = e => {
    e.preventDefault();
    const name = $('#pname').value.trim(); if (!name) return;
    const s = sess();
    if (s.players.some(p => p.name.toLowerCase() === name.toLowerCase())) { $('#pname').setCustomValidity('Already seated'); $('#pname').reportValidity(); return; }
    s.players.push({ name, scores: Array(s.games).fill(0) });
    save(); $('#pname').value = ''; render(); $('#pname').focus();
  };
  $('#pname').oninput = e => e.target.setCustomValidity('');
  $('#grid').addEventListener('input', e => {
    const i = e.target; if (!i.dataset.p) return;
    const p = sess().players[i.dataset.p]; p.scores[i.dataset.g] = parseFloat(i.value) || 0;
    i.className = cls(p.scores[i.dataset.g]);
    paintSums(); save();
  });
  $('#grid').addEventListener('click', e => {
    const s = sess(); const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.del !== undefined) {
      const p = s.players[b.dataset.del];
      if (confirm(`Remove ${p.name} and all their entries?`)) { s.players.splice(b.dataset.del, 1); save(); render(); }
    } else if (b.dataset.flip) {
      const [pi, gi] = b.dataset.flip.split(':'); s.players[pi].scores[gi] = -(s.players[pi].scores[gi] || 0); save(); render();
    }
  });
  $('#addGame').onclick = () => {
    const s = sess(); const b = badGame(s);
    if (b >= 0) return warn(`Game ${b + 1} doesn't add up to 0 (off by ${fmt(gameSum(s, b))}). Fix the entries before starting the next game.`);
    s.games++; s.players.forEach(p => p.scores.push(0)); save(); render(); };

  // SETTLE
  function settlements(players) {
    const pos = players.filter(p => total(p) > 0).map(p => ({ n: p.name, a: total(p) })).sort((a, b) => b.a - a.a);
    const neg = players.filter(p => total(p) < 0).map(p => ({ n: p.name, a: -total(p) })).sort((a, b) => b.a - a.a);
    const out = []; let i = 0, j = 0;
    while (i < neg.length && j < pos.length) {
      const x = Math.min(neg[i].a, pos[j].a);
      if (x > 0.005) out.push(`<b>${esc(neg[i].n)}</b> pays <b>${esc(pos[j].n)}</b> ${Math.round(x * 100) / 100}`);
      neg[i].a -= x; pos[j].a -= x;
      if (neg[i].a < 0.005) i++; if (pos[j].a < 0.005) j++;
    }
    return out;
  }
  let summary = '';
  $('#settle').onclick = () => {
    const s = sess(); const [d, sl] = cur.split('|');
    const b = badGame(s);
    if (b >= 0) return warn(`Game ${b + 1} doesn't add up to 0 (off by ${fmt(gameSum(s, b))}). Every game must balance before you settle up.`);
    const ranked = [...s.players].sort((a, b) => total(b) - total(a));
    const medals = ['🥇', '🥈', '🥉'];
    $('#settleSub').textContent = `${fmtDate(d)} · ${sl} · ${s.games} game${s.games === 1 ? '' : 's'}`;
    const top = total(ranked[0]);
    const stickerFor = n => STICKERS.find(s => s.re.test(n));
    const stars = top > 0 ? ranked.filter(p => isZero(total(p) - top) && stickerFor(p.name)) : [];
    $('#winner').hidden = !stars.length;
    $('#winnerText').textContent = stars.map(p => p.name).join(' & ') + ' takes the pot!';
    $('#winnerImgs').innerHTML = [...new Map(stars.map(p => [stickerFor(p.name).img, stickerFor(p.name)])).values()].map(s => `<img class="${s.cutout ? 'cut' : ''}" src="${s.img}" alt="Winner celebration sticker">`).join('');
    $('#board').innerHTML = ranked.map((p, i) => `<li><span class="rank">${medals[i] || i + 1}</span><span class="n">${esc(p.name)}</span><span class="${cls(total(p))}">${fmt(total(p))}</span></li>`).join('');
    $('#check').textContent = 'Every game balanced to 0.';
    const pays = settlements(s.players);
    $('#pays').innerHTML = pays.length ? pays.map(x => `<li>${x}</li>`).join('') : '<li>Nobody owes anything.</li>';
    summary = `Poker Night · ${fmtDate(d)} · ${sl}\n` + ranked.map(p => `${p.name}: ${fmt(total(p))}`).join('\n') + '\n\n' + (pays.length ? pays.map(x => x.replace(/<\/?b>/g, '')).join('\n') : 'All square.');
    $('#settleDlg').showModal();
  };
  $('#okWarn').onclick = () => $('#warnDlg').close();
  $('#closeDlg').onclick = () => $('#settleDlg').close();
  $('#copy').onclick = async e => { try { await navigator.clipboard.writeText(summary); e.target.textContent = 'Copied!'; } catch { e.target.textContent = 'Copy failed'; } setTimeout(() => e.target.textContent = 'Copy summary', 1500); };

  // SOUND BUTTONS
  // To add a sound: put the MP3 in assets/ and add a line here
  const SOUNDS = [
    { name: 'Jeethalal', src: 'assets/Jeethalal_Final.mp3' },
    { name: 'Ab Tu Gaya Beta', src: 'assets/ab-tu-gaya-beta-ab-dekh-tu-puneet.mp3' },
    { name: 'Abhi Maza Aayega', src: 'assets/abhi-maza-ayagga.mp3' },
    { name: 'CID Pakad Le', src: 'assets/chodu-cid-pakad-le.mp3' },
    { name: 'CID Gaali', src: 'assets/cid-teri-ma-ki-chut.mp3' },
    { name: 'Repta', src: 'assets/ek-gand-pe-repta-mara-n-sarak-pe-hagta-firega.mp3' },
    { name: 'Jhaat Bhar Ka', src: 'assets/ek-jhaat-bhar-ka-aadmi.mp3' },
    { name: 'Kya Takleef Hai', src: 'assets/is-sajjan-ko-kya-takleef-hai-bhai.mp3' },
    { name: 'Jo Gareeb Hove', src: 'assets/jo-gareeb-hove-naa.mp3' },
    { name: 'Sad Violin', src: 'assets/meme-violin-sad-violin.mp3' },
    { name: 'Fah', src: 'assets/original-fah.mp3' },
    { name: 'Teri G**d Mari', src: 'assets/teri-gand-mari.mp3' },
    { name: 'Mystery', src: 'assets/tmpuz63ecih.mp3' }
  ];
  let playing = null;
  let box = $('#sounds');
  if (!box) { // older index.html: create the container and drop the old button
    box = document.createElement('div'); box.className = 'sounds';
    $('#sfxBtn')?.remove();
    $('.toprow').append(box);
  }
  function stopSound() {
    if (!playing) return;
    const { audio, btn, name } = playing;
    playing = null;
    audio.pause(); audio.currentTime = 0;
    btn.textContent = '🔊 ' + name; btn.setAttribute('aria-pressed', 'false');
  }
  SOUNDS.forEach(({ name, src }) => {
    const audio = new Audio();
    const btn = document.createElement('button');
    btn.className = 'ghost';
    btn.textContent = '🔊 ' + name;
    btn.setAttribute('aria-pressed', 'false');
    audio.onended = stopSound;
    audio.preload = 'metadata';
    audio.src = src;
    btn.onclick = () => {
      const same = playing?.audio === audio;
      stopSound(); // only one sound at a time
      if (same) return;
      playing = { audio, btn, name };
      btn.textContent = '⏹ Stop'; btn.setAttribute('aria-pressed', 'true');
      audio.play().catch(e => {
        if (e.name === 'AbortError') return; // stopped before it started
        stopSound(); alert('Could not play ' + src + '. Check that the file is there.');
      });
    };
    box.append(btn);
  });
  $('#back').addEventListener('click', stopSound);

  // BACKUP
  $('#export').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' }));
    a.download = `poker-night-backup-${today()}.json`; a.click();
  };
  $('#import').onchange = async e => {
    try {
      const data = JSON.parse(await e.target.files[0].text());
      if (!data.sessions) throw 0;
      Object.assign(store.sessions, data.sessions); save(); paintHistory(); alert('Backup imported.');
    } catch { alert('That file is not a valid Poker Night backup.'); }
    e.target.value = '';
  };
  $('#wipe').onclick = () => {
    if (!cur) return alert('Open a table first, then clear it.');
    if (confirm('Delete this whole table and its entries?')) { delete store.sessions[cur]; save(); $('#back').click(); }
  };
  paintHistory();
})();
