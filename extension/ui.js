(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const draft = $('draft');
  const icons = {
    panels:'M3 4h18v16H3zM12 4v16',
    chart:'M4 19v-7m7 7V4m7 15V9',
    info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v5m0-9v.3',
    sliders:'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zm6 10h4v4h-4z',
    file:'M5 2h10l4 4v16H5zM14 2v6h5M9 12h6m-6 4h5',
    down:'m6 9 6 6 6-6',
    edit:'M12 4H4v16h16v-8M10 14l1-4 8-8 3 3-8 8z',
    trash:'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7',
    arrow:'M4 12h16m-6-6 6 6-6 6',
    shield:'M12 2 3 5v6q0 7 9 11 9-4 9-11V5zM8 12l3 3 5-6',
    copy:'M9 9h12v12H9zM15 6V3H3v12h3',
    scan:'M3 8V3h5m8 0h5v5m0 8v5h-5M8 21H3v-5M3 12h18',
    lock:'M5 10h14v11H5zM8 10V7a4 4 0 018 0v3m-4 5v2',
    mail:'M2 5h20v14H2zM2 6l10 7 10-7',
    card:'M2 5h20v14H2zM2 10h20M6 15h3',
    phone:'M6 2h12v20H6zM11 18h2',
    id:'M2 5h20v14H2zM6 14q2-3 4 0m-2-4v.3M14 10h4m-4 4h3',
    locate:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM12 1v5m0 12v5M1 12h5m12 0h5M12 12h.1'
  };
  function el(name, cls, text) {
    const node = document.createElement(name);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function draw(node, name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', icons[name]);
    for (const [attr, value] of Object.entries({viewBox:'0 0 24 24', fill:'none', stroke:'currentColor',
      'stroke-linecap':'round','stroke-linejoin':'round','stroke-width':'1.8','aria-hidden':'true'})) svg.setAttribute(attr,value);
    svg.append(path);
    node.append(svg);
    return node;
  }
  document.querySelectorAll('[data-icon]').forEach(n => draw(n, n.dataset.icon));
  const examples = {
    support:'Draft a reply to this support ticket.\n\nEmail: priya@example.com\nPAN: ABCDE1234F\nPassword: Demo_Only!42\n\nSend the update to priya@example.com.',
    debug:'Explain the error in this mock server log:\n\nPOST /v1/tasks 403 Forbidden\nAuthorization: Bearer demo_only_access_value\nowner=dev@example.org\n\nSuggest a fix without repeating credentials.',
    identity:'Summarize this synthetic KYC request.\n\nPAN: ABCDE1234F\nAadhaar: 2345 6789 0123\nMobile: +91 90000 00000\nCard: 4111 1111 1111 1111',
    documents:'Check this sample application for missing fields.\n\nPassport: P1234567\nDriving licence: MH-12-2020-0123456\nVoter ID: XYZ1234567\nBirth certificate no.: BC/2001/004321\nDate of birth: 15 March 2001',
    banking:'Summarize this sample payment request.\n\nBank account: 1234 5678 9012\nIFSC: DEMO0001234\nUPI ID: sample.user@demo\nGSTIN: 27ABCDE1234F1Z5',
    clean:'Explain how browser extensions work in three short paragraphs for a beginner.'
  };
  let terms = [], result, sample = '', pending, hideTimer, visible = 8;
  const counters = {copies:0, values:0, critical:0, categories:new Map()};
  function toast(message) {
    clearTimeout(hideTimer);
    $('toast').textContent = message;
    $('toast').hidden = false;
    hideTimer = setTimeout(() => $('toast').hidden = true, 3000);
  }
  function renderText(node, text, preview) {
    const frag = document.createDocumentFragment();
    let pos = 0;
    for (const hit of result.hits) {
      const start = preview ? hit.outStart : hit.start;
      const end = preview ? hit.outEnd : hit.end;
      const mark = el('mark', '', text.slice(start,end));
      if (!preview) mark.dataset.rank = hit.rank;
      frag.append(text.slice(pos,start), mark);
      pos = end;
    }
    frag.append(text.slice(pos) + (!preview && text.endsWith('\n') ? '\n' : ''));
    node.replaceChildren(frag);
  }
  function sync() {
    $('underlay').scrollTop = draft.scrollTop;
    $('underlay').scrollLeft = draft.scrollLeft;
  }
  function findings() {
    const rows = $('findings');
    rows.replaceChildren();
    const hits = result.hits;
    const iconByType = {EMAIL:'mail', PHONE:'phone', CARD:'card', ACCOUNT:'card', IFSC:'card',
      UPI:'card', BIRTH_CERT:'file', POLICY:'file', CUSTOM:'sliders'};
    for (const [index, hit] of hits.slice(0, visible).entries()) {
      const row = el('div','row');
      const cat = el('div','category');
      cat.append(draw(el('i'),iconByType[hit.type] || (hit.rank === 3 ? 'lock' : 'id')), hit.label);
      const badge = el('span','badge',hit.severity);
      badge.dataset.rank = hit.rank;
      const jump = draw(el('button','jump'),'locate');
      jump.title = 'Locate ' + hit.tag + ' in the draft';
      jump.setAttribute('aria-label', jump.title);
      jump.onclick = () => {
        draft.focus();
        draft.setSelectionRange(hit.start, hit.end);
        draft.scrollTop = $('underlay').querySelectorAll('mark')[index].offsetTop - draft.clientHeight/2;
        sync();
      };
      row.append(cat, el('div','reason',hit.reason), el('span','tag',hit.tag), badge, jump);
      rows.append(row);
    }
    $('more').hidden = visible >= hits.length;
    if (!hits.length) rows.append(el('div','empty',!result.output ? 'Type a prompt or try an example to see matches here.' :
      'No patterns matched. Check for names, addresses and other details the rules may miss.'));
  }
  function update() {
    const text = draft.value;
    visible = 8;
    $('sampleFlag').hidden = !sample;
    $('length').textContent = text.length.toLocaleString('en-US') + ' characters';
    $('clear').disabled = !text;
    $('preview').replaceChildren();
    $('underlay').replaceChildren();
    $('risk').textContent = '';
    $('copy').disabled = true;
    $('masked').textContent = '';
    $('count').textContent = '0';
    if (text.length > PromptShield.limit) {
      result = null;
      $('more').hidden = true;
      $('findings').replaceChildren(el('div','empty','Draft too long. Split it into sections under 50,000 characters to scan.'));
      $('masked').textContent = 'Limit exceeded';
      return;
    }
    result = PromptShield.scan(text, terms);
    renderText($('underlay'),text,false);
    renderText($('preview'),result.output,true);
    sync();
    const count = result.hits.length;
    $('copy').disabled = !text.trim();
    $('copy').querySelector('span').textContent = count ? 'Copy redacted' : 'Copy text';
    $('masked').textContent = count + (count === 1 ? ' match masked' : ' matches masked');
    $('count').textContent = count;
    $('risk').textContent = !text.trim() ? '' : count ? result.severity + ' risk' : 'No matches';
    $('risk').dataset.rank = result.rank;
    findings();
  }
  function load(key) {
    sample = key;
    draft.value = examples[key] || '';
    draft.scrollTop = $('preview').scrollTop = 0;
    update();
  }
  function requestChange(key) {
    if (!draft.value || sample) return load(key);
    pending = key;
    $('confirm').textContent = key ? 'Replace' : 'Clear';
    $('replace').showModal();
  }
  $('confirm').onclick = () => { $('replace').close(); load(pending); };
  $('samples').onchange = e => { requestChange(e.target.value); e.target.value = ''; };
  $('clear').onclick = () => {requestChange(''); if (!draft.value) draft.focus();};
  $('more').onclick = () => {visible += 20; findings();};
  draft.oninput = () => {sample = ''; update();};
  draft.onscroll = sync;
  $('terms').onclick = () => {
    $('phrases').value = terms.join('\n');
    $('error').textContent = '';
    $('settings').showModal();
  };
  $('save').onclick = () => {
    const list = $('phrases').value.split('\n').map(t => t.trim()).filter(Boolean);
    if (list.length > 20 || list.some(t => t.length < 3 || t.length > 80)) {
      $('error').textContent = 'Enter up to 20 terms with 3–80 characters each.';
      return;
    }
    terms = list;
    $('terms').querySelector('span').textContent = 'Private terms' + (terms.length ? ' (' + terms.length + ')' : '');
    $('settings').close();
    update();
  };
  $('settings').onclose = () => { $('phrases').value = ''; };
  $('privacy').onclick = () => $('about').showModal();
  document.querySelectorAll('.cancel').forEach(b => b.onclick = () => b.closest('dialog').close());
  $('copy').onclick = async () => {
    const current = result;
    if (!current?.output.trim()) return;
    try {
      await navigator.clipboard.writeText(current.output);
    } catch {
      const range = document.createRange();
      range.selectNodeContents($('preview'));
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      toast('Clipboard unavailable. Copy the selected preview manually.');
      return;
    }
    counters.copies++;
    counters.values += current.hits.length;
    for (const hit of current.hits) {
      if (hit.rank === 3) counters.critical++;
      counters.categories.set(hit.label, (counters.categories.get(hit.label) || 0) + 1);
    }
    report();
    toast('Preview copied to clipboard');
  };
  function report() {
    for (const id of ['copies','values','critical']) $(id).textContent = counters[id];
    $('bars').replaceChildren();
    const entries = [...counters.categories].sort((a,b) => b[1]-a[1]);
    for (const [key, value] of entries) {
      const row = el('div','row'), bar = el('progress');
      bar.max = entries[0][1];
      bar.value = value;
      bar.setAttribute('aria-label', key);
      row.append(el('div','category',key),bar,String(value));
      $('bars').append(row);
    }
    if (!entries.length) $('bars').append(el('div','empty','Copy a preview with matches to see the breakdown.'));
  }
  $('reset').onclick = () => {
    counters.copies = counters.values = counters.critical = 0;
    counters.categories.clear();
    report();
  };
  function showStats(show) {
    $('workspace').hidden = show;
    $('session').hidden = !show;
    $('review').setAttribute('aria-pressed', String(!show));
    $('stats').setAttribute('aria-pressed', String(show));
    if (show) report();
    else sync();
  }
  $('review').onclick = () => showStats(false);
  $('stats').onclick = () => showStats(true);
  load('support');
})();
