/* Runs in the extension's isolated world. No background messages or storage. */
(() => {
  'use strict';
  const editors = [
    'textarea#prompt-textarea', '#prompt-textarea[contenteditable="true"]',
    '[contenteditable="true"].ProseMirror', 'rich-textarea [contenteditable="true"]',
    'textarea[data-testid="chat-input"]', '[contenteditable="true"][data-testid="chat-input"]'
  ].join(',');
  const sends = [
    'button[data-testid="send-button"]', 'button[data-testid="send-message-button"]',
    'button[aria-label="Send message" i]', 'button[aria-label="Send" i]',
    'button[aria-label="Send prompt" i]', 'button.send-button'
  ].join(',');
  const read = node => node instanceof HTMLTextAreaElement ? node.value : node.innerText;
  let editor, host, status, details, copy, approve, timer, permission, expire, pending;
  function revoke() {
    permission = null;
    clearTimeout(expire);
  }
  function hide() {
    host?.remove();
    host = null;
  }
  function active() {
    return editor?.isConnected && editor.getClientRects().length ? editor : null;
  }
  function create() {
    host = document.createElement('div');
    host.style.cssText = 'all:initial!important;position:fixed!important;top:18px!important;right:18px!important;z-index:2147483647!important;';
    const root = host.attachShadow({mode:'closed'});
    const style = document.createElement('style');
    style.textContent = [
      'section{width:min(314px,calc(100vw - 76px));font:14px/1.5 system-ui;color:#182844;background:white;border:1px solid #cbd5f0;border-radius:16px;padding:17px;box-shadow:0 8px 36px #16244c30}',
      'b{color:#294ac6}strong{display:block;margin:10px 0 4px}p{margin:0 0 12px;font-size:13px;color:#4e5d77}',
      'button{font:600 13px system-ui;color:#304266;background:white;border:1px solid #d5deef;border-radius:8px;padding:8px 10px;cursor:pointer}',
      'button:first-of-type{float:right;padding:0 5px;font-size:17px;border:0}',
      'button:nth-of-type(2){background:#2e52de;color:white;margin-right:8px}button:hover{filter:brightness(.93)}'
    ].join('');
    const box = document.createElement('section');
    box.setAttribute('aria-live','polite');
    function part(tag, label = '') {
      const node = document.createElement(tag);
      node.textContent = label;
      box.append(node);
      return node;
    }
    const close = part('button', '×');
    close.setAttribute('aria-label','Dismiss warning');
    close.onclick = hide;
    part('b','PromptShield');
    status = part('strong');
    details = part('p');
    copy = part('button','Copy redacted');
    approve = part('button','Allow once');
    copy.onclick = async e => {
      if (!e.isTrusted || !active()) return;
      const text = read(editor);
      if (text.length > PromptShield.limit) return inspect(true);
      try {
        await navigator.clipboard.writeText(PromptShield.scan(text).output);
        status.textContent = 'Redacted text copied';
        details.textContent = 'Select the entire original draft and paste to replace it. Check the result before sending.';
      } catch {
        details.textContent = 'Clipboard unavailable. Use the PromptShield workspace to review your draft.';
      }
    };
    approve.onclick = e => {
      if (!e.isTrusted || !active()) return;
      revoke();
      permission = {node:editor, text:read(editor)};
      status.textContent = 'Original draft allowed for 15 seconds';
      details.textContent = 'Your next send can include the original values. Editing cancels this permission.';
      copy.hidden = approve.hidden = true;
      expire = setTimeout(() => {revoke(); inspect(false);}, 15000);
    };
    root.append(style,box);
    document.documentElement.append(host);
  }
  function inspect(blocking) {
    clearTimeout(timer);
    if (!active()) {hide(); return false;}
    const text = read(editor);
    if (permission?.node === editor && permission.text === text) {
      if (blocking && !pending) {
        // A click and its default form submit are one action.
        pending = setTimeout(() => {pending = null; revoke(); hide();}, 0);
      }
      return false;
    }
    revoke();
    const result = text.length <= PromptShield.limit ? PromptShield.scan(text) : null;
    if (result && !result.hits.length) {hide(); return false;}
    if (!host?.isConnected) create();
    copy.hidden = !result;
    approve.hidden = false;
    status.textContent = (blocking ? 'Send paused · ' : '') + (result ? result.severity + ' risk' : 'Draft too long');
    details.textContent = result ? [...new Set(result.hits.map(h => h.label))].join(', ') + '. Review before sending. The site can already read this draft.' :
      'Split the text into sections of up to 50,000 characters for review.';
    return true;
  }
  function check(event, node) {
    if (!node) return;
    editor = node;
    if (!inspect(true)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  }
  window.addEventListener('input', event => {
    const node = event.target.closest?.(editors);
    if (!node) return;
    editor = node;
    revoke();
    clearTimeout(timer);
    timer = setTimeout(() => inspect(false), 160);
  }, true);
  window.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing)
      check(event, event.target.closest?.(editors));
  }, true);
  window.addEventListener('click', event => {
    const button = event.target.closest?.(sends);
    if (button) check(event, button.closest('form')?.querySelector(editors) || active() || document.querySelector(editors));
  }, true);
  window.addEventListener('submit', event => check(event, event.target.querySelector(editors)), true);
})();
