/* Local text classifier shared by the workspace, browser guard and tests. */
(() => {
  'use strict';
  const limit = 50000;
  const levels = ['None', 'Moderate', 'High', 'Critical'];
  const rules = {
    PASSWORD: ['Password', 3, 'A value follows a password or passphrase label.'],
    SECRET: ['Access secret', 3, 'A key, token or authorization label precedes this value.'],
    KEY: ['API key', 3, 'A long value has a recognized developer key prefix.'],
    PRIVATE: ['Private key block', 3, 'A private key header starts a block of sensitive text.'],
    PAN: ['PAN', 2, 'Five letters, four digits and a final letter match the Indian PAN format.'],
    AADHAAR: ['Possible Aadhaar', 2, 'A 12-digit sequence resembles an Aadhaar number. Identity is unverified.'],
    PASSPORT: ['Passport number', 2, 'A passport label or number pattern suggests a travel document.'],
    DL: ['Driving licence', 2, 'A licence label or number pattern suggests a driving licence.'],
    VOTER_ID: ['Voter ID', 2, 'A voter ID label or EPIC number pattern suggests a voter record.'],
    BIRTH_CERT: ['Birth certificate', 2, 'This value follows a birth certificate or birth registration label.'],
    DOB: ['Date of birth', 2, 'This date follows a date of birth label.'],
    RATION: ['Ration card', 2, 'A ration card number can identify a household.'],
    ABHA: ['ABHA number', 2, 'This identifier is labelled as a health account number.'],
    UAN: ['UAN', 2, 'This identifier is labelled as a provident fund account number.'],
    EMPLOYEE: ['Employee ID', 2, 'This value follows an employee ID label.'],
    STUDENT: ['Student ID', 2, 'This value follows a student ID or roll number label.'],
    VEHICLE: ['Vehicle number', 2, 'This registration number can identify a vehicle.'],
    POLICY: ['Insurance policy', 2, 'This value follows an insurance policy number label.'],
    GSTIN: ['GSTIN', 2, 'A GST label or number pattern suggests a tax registration.'],
    ACCOUNT: ['Bank account', 2, 'This value follows a bank account label.'],
    IFSC: ['IFSC', 1, 'An IFSC can identify a bank branch.'],
    UPI: ['UPI ID', 2, 'A payment address follows a UPI or VPA label.'],
    OTP: ['One-time code', 3, 'A one-time password can grant access to an account.'],
    CARD: ['Payment card', 2, 'A 13–19 digit sequence passes the Luhn checksum.'],
    PHONE: ['Indian mobile', 1, 'Ten digits match an Indian mobile number pattern.'],
    EMAIL: ['Email address', 1, 'An address can identify a person or account.'],
    CUSTOM: ['Private term', 2, 'This matches a phrase on your local list.']
  };
  // Match just the value, keeping field names and punctuation in the preview.
  // Never cross lines or consume a following word as part of a numeric group.
  const documentCode = /(?:[a-z]{1,5}[ \t]+(?=\d))?[a-z0-9]+(?:[./_-][a-z0-9]+|[ \t]+\d[a-z0-9]*)*/;
  const fields = [
    ['PASSPORT', /passport/],
    ['DL', /(?:d\.?l\.?|driv(?:ing|er(?:'s|s)?)[ \t_-]*licen[cs]e)/],
    ['VOTER_ID', /(?:voter(?:'s)?(?:[ \t_-]*id)?(?:[ \t_-]*card)?|epic)/],
    ['BIRTH_CERT', /birth[ \t_-]*(?:cert(?:ificate)?\.?(?:[ \t_-]*reg(?:istration)?\.?)?|reg(?:istration)?\.?)/],
    ['RATION', /ration[ \t_-]*card/],
    ['ABHA', /(?:abha|ayushman[ \t_-]*bharat[ \t_-]*health[ \t_-]*account)/],
    ['UAN', /(?:uan|universal[ \t_-]*account[ \t_-]*number)/],
    ['EMPLOYEE', /emp(?:loyee)?[ \t_-]*(?:id|code|no\.?|number)/],
    ['STUDENT', /(?:student[ \t_-]*id|roll[ \t_-]*(?:no\.?|number))/],
    ['POLICY', /(?:insurance[ \t_-]*policy|policy[ \t_-]*(?:number|no\.?))/],
    ['GSTIN', /gst(?:in|[ \t_-]*id)?/],
    ['ACCOUNT', /(?:bank[ \t_-]*(?:account|a\/c|acct)|(?:account|a\/c|acct)[ \t_-]*(?:number|no\.?|#))/],
    ['IFSC', /ifsc(?:[ \t_-]*code)?/, /[a-z]{4}0[a-z0-9]{6}\b/],
    ['VEHICLE', /(?:vehicle(?:[ \t_-]*(?:registration|reg\.?))?|registration[ \t_-]*plate|rc)/,
      /[a-z]{2}[ -]?\d{1,2}[ -]?[a-z]{0,3}[ -]?\d{1,4}\b/],
    ['DOB', /(?:dob|date[ \t_-]*of[ \t_-]*birth|birth[ \t_-]*date)/,
      /(?:\d{1,4}[-./ ](?:\d{1,2}|[a-z]{3,9})[-./ ]\d{2,4}|[a-z]{3,9} \d{1,2},? \d{4})\b/],
    ['UPI', /(?:upi|vpa|virtual[ \t_-]*payment[ \t_-]*address)/, /[a-z0-9._+-]+@[a-z0-9][a-z0-9.-]*\b/],
    ['OTP', /(?:otp|one[ \t_-]*time[ \t_-]*(?:password|code))/, /\d{4,8}\b/]
  ].map(([type, name, value = documentCode]) => {
    // Accept plain text, key=value and quoted JSON fields, including "No." and "#".
    const suffix = /(?:[ \t_-]*(?:number|num|no\.?|id))?(?!\w)["']?[ \t]*(?:is\b[ \t]*)?(?:(?::-?|[=#-])[ \t]*)?["']?/;
    const pattern = new RegExp('\\b' + name.source + suffix.source + '(' + value.source + ')', 'gi');
    return {type, pattern, needsDigit: value === documentCode};
  });
  function luhn(digits) {
    let sum = 0;
    for (let i = digits.length - 1; i >= 0; --i) {
      let n = Number(digits[i]);
      if ((digits.length - i) % 2 === 0) n *= 2;
      sum += n > 9 ? n - 9 : n;
    }
    return sum % 10 === 0;
  }
  function scan(text, terms = []) {
    if (typeof text !== 'string' || text.length > limit) throw new RangeError('Review up to 50,000 characters at once.');
    const candidates = [];
    function add(type, start, end) {
      const [label, rank, reason] = rules[type];
      candidates.push({ type, start, end, label, rank, reason, severity: levels[rank] });
    }
    function find(type, pattern) {
      for (const m of text.matchAll(pattern)) add(type, m.index, m.index + m[0].length);
    }
    find('PRIVATE', /-----BEGIN (?:[A-Z0-9]+ ){0,3}PRIVATE KEY-----[\s\S]*?(?:-----END (?:[A-Z0-9]+ ){0,3}PRIVATE KEY-----|$)/g);
    // Quoted assignments can contain spaces and escaped quotes.
    const assigned = /\b(password|passwd|pwd|passphrase|api[_ -]?key|access[_ -]?token|client[_ -]?secret|secret|token|authorization|auth[_ -]?token)["']?[ \t]*(?:[:=]|\bis\b)[ \t]*(?:bearer[ \t]+|basic[ \t]+)?("(?:\\.|[^"\\\r\n])*(?:"|$)|'(?:\\.|[^'\\\r\n])*(?:'|$)|[^\s,;"']+)/gim;
    for (const m of text.matchAll(assigned)) {
      const raw = m[2], quoted = /^["']/.test(raw);
      const value = quoted ? raw.slice(1, raw.length > 1 && raw.at(-1) === raw[0] ? -1 : undefined) : raw;
      if (!value || /^\[(?:PASSWORD|SECRET|KEY|PRIVATE)_\d+\]$/.test(value)) continue;
      const start = m.index + m[0].length - raw.length + Number(quoted);
      add(/^p/i.test(m[1]) ? 'PASSWORD' : 'SECRET', start, start + value.length);
    }
    find('KEY', /\b(?:sk-(?:proj-)?|gh[pousr]_|github_pat_|AIza|AKIA)[a-zA-Z0-9_-]{16,}/g);
    // Prefer an explicit field over an equally severe shape match, e.g. a
    // 12-digit bank account that also resembles an Aadhaar number.
    const references = new Map();
    for (const {type, pattern, needsDigit} of fields) {
      for (const match of text.matchAll(pattern)) {
        const value = match[1];
        if (needsDigit) {
          if (!/\d/.test(value)) continue;
          // Allow "MH 12 ..." and "Passport: ab 123456", but leave
          // prose such as "I applied for a passport in 2025" alone.
          const prefix = match[0].slice(0, -value.length);
          if (/^[a-z]+[ \t]/i.test(value) && !/^[A-Z]+[ \t]/.test(value)
            && !/(?:[:#=-]|\b(?:number|no\.?|is|id))[ \t]*["']?$/i.test(prefix)) continue;
          if (value.length >= 6 && !/\s/.test(value)) references.set(value, type);
        }
        const end = match.index + match[0].length;
        add(type, end - value.length, end);
      }
    }
    // A later mention may omit the field name. Match exact, whole codes in
    // a single pass rather than rescanning the draft once per identifier.
    if (references.size) {
      for (const m of text.matchAll(/\b[a-z0-9]+(?:[./_-][a-z0-9]+)*\b/gi)) {
        const type = references.get(m[0]);
        if (type) add(type, m.index, m.index + m[0].length);
      }
    }
    find('PASSPORT', /\b[a-z]\d{7}\b/gi);
    find('DL', /\b[a-z]{2}[ -]?\d{2}[ -]?(?:19|20)\d{2}[ -]?\d{7}\b/gi);
    find('VOTER_ID', /\b[a-z]{3}\d{7}\b/gi);
    find('GSTIN', /\b\d{2}[a-z]{5}\d{4}[a-z][a-z0-9]z[a-z0-9]\b/gi);
    find('IFSC', /\b[a-z]{4}0[a-z0-9]{6}\b/gi);
    find('EMAIL', /(?<![\w.+%-])[\w.+%-]{1,64}@(?:[a-z0-9-]{1,63}\.){1,12}[a-z]{2,63}\b/gi);
    find('PAN', /\b[A-Z]{5}\d{4}[A-Z]\b/gi);
    find('AADHAAR', /(?<!\d)[2-9]\d{3}[ -]?\d{4}[ -]?\d{4}(?!\d)/g);
    find('PHONE', /(?<![\d+])(?:(?:\+?91|0)[ -]?)?[6-9](?:\d{4}[ -]?\d{5}|\d{2}[ -]\d{3}[ -]\d{4})(?!\d)/g);
    for (const m of text.matchAll(/(?<!\d)\d(?:[ -]?\d){12,18}(?!\d)/g)) {
      const digits = m[0].replace(/\D/g, '');
      if (!/^(\d)\1+$/.test(digits) && luhn(digits)) add('CARD', m.index, m.index + m[0].length);
    }
    for (const term of new Set(terms.map(t => t.trim()).filter(Boolean))) {
      if (term.length < 3 || term.length > 80) throw new RangeError('Use 3–80 characters per private term.');
      const escaped = term.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');
      find('CUSTOM', new RegExp(escaped, 'giu'));
    }
    // Mask the entire union of overlaps, retaining the strongest explanation.
    candidates.sort((a,b) => a.start - b.start || b.rank - a.rank || b.end - a.end);
    const hits = [];
    for (const item of candidates) {
      const prev = hits.at(-1);
      if (!prev || item.start >= prev.end) hits.push(item);
      else {
        const start = prev.start, end = Math.max(prev.end, item.end);
        if (item.rank > prev.rank) Object.assign(prev, item);
        Object.assign(prev, {start, end});
      }
    }
    const ids = new Map(), counters = {}, used = new Set(text.match(/\[[A-Z_]+_\d+\]/g) || []);
    let cursor = 0, delta = 0, rank = 0;
    const chunks = [];
    for (const hit of hits) {
      const {type, start, end} = hit;
      const key = type + ':' + text.slice(start, end);
      if (!ids.has(key)) {
        let tag;
        do {
          counters[type] = (counters[type] || 0) + 1;
          tag = '[' + type + '_' + counters[type] + ']';
        } while (used.has(tag));
        ids.set(key, tag);
      }
      hit.tag = ids.get(key);
      hit.outStart = start + delta;
      hit.outEnd = hit.outStart + hit.tag.length;
      delta = hit.outEnd - end;
      chunks.push(text.slice(cursor, start), hit.tag);
      cursor = end;
      rank = Math.max(rank, hit.rank);
    }
    chunks.push(text.slice(cursor));
    return {hits, output: chunks.join(''), rank, severity: levels[rank], unique: ids.size};
  }
  const engine = Object.freeze({scan, limit});
  if (typeof module !== 'undefined' && module.exports) module.exports = engine;
  else globalThis.PromptShield = engine;
})();
