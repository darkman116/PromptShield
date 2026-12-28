const {test} = require('node:test');
const assert = require('node:assert/strict');
const {scan, limit} = require('../extension/engine');

for (const [name, text, expected] of [
  ['email + alias','Contact dev+lab@example.org, please.', 'Contact [EMAIL_1], please.'],
  ['repeated values', 'a@b.co a@b.co z@y.co', '[EMAIL_1] [EMAIL_1] [EMAIL_2]'],
  ['existing placeholder', '[EMAIL_1] a@b.co', '[EMAIL_1] [EMAIL_2]'],
  ['quoted value', 'password = "two words here"', 'password = "[PASSWORD_1]"'],
  ['json assignment','{"api_key":"demo value"}','{"api_key":"[SECRET_1]"}'],
  ['escaped quote', 'pwd="demo\\"value"', 'pwd="[PASSWORD_1]"'],
  ['bearer label','Authorization: Bearer demo_value', 'Authorization: Bearer [SECRET_1]'],
  ['developer key','Example sk-proj-abcdefghijklmnop', 'Example [KEY_1]'],
  ['nested email', 'password=test@example.org', 'password=[PASSWORD_1]'],
  ['multiline private key', '-----BEGIN PRIVATE KEY-----\nDEMO\n-----END PRIVATE KEY-----\nend','[PRIVATE_1]\nend'],
  ['partial key', '-----BEGIN RSA PRIVATE KEY-----\nDEMO','[PRIVATE_1]'],
  ['Aadhaar shape','ID 2345-6789-0123', 'ID [AADHAAR_1]'],
  ['PAN lowercase', 'abcde1234f', '[PAN_1]'],
  ['passport with nonstandard length', 'Passport: aaaaa2223323', 'Passport: [PASSPORT_1]'],
  ['form separator', 'Passport No. :- ab 123456789', 'Passport No. :- [PASSPORT_1]'],
  ['passport number in prose', 'My passport number is p1234567.', 'My passport number is [PASSPORT_1].'],
  ['quoted passport', '{"passport_no":"ab-123456789"}', '{"passport_no":"[PASSPORT_1]"}'],
  ['same document without label', 'BC/2001/004321, Birth certificate no.: BC/2001/004321', '[BIRTH_CERT_1], Birth certificate no.: [BIRTH_CERT_1]'],
  ['common unlabelled documents', 'P1234567, MH1220200123456, abc1234567.', '[PASSPORT_1], [DL_1], [VOTER_ID_1].'],
  ['DL state and groups', 'DL No. DL 04 2011 0149646', 'DL No. [DL_1]'],
  ['DL spelling variants', "Driving License: MH-12-2020-0123456, Driver's licence # AB/99-123", "Driving License: [DL_1], Driver's licence # [DL_2]"],
  ['voter ID and EPIC', 'Voter ID: XYZ1234567, EPIC No: XYZ1234567', 'Voter ID: [VOTER_ID_1], EPIC No: [VOTER_ID_1]'],
  ['voter card with slashes', 'Voter ID card no.: WB/34/146/123456', 'Voter ID card no.: [VOTER_ID_1]'],
  ['existing document tag', '[VOTER_ID_1] ABC1234567', '[VOTER_ID_1] [VOTER_ID_2]'],
  ['birth registration', 'Birth registration no. 1234/AB/2001.', 'Birth registration no. [BIRTH_CERT_1].'],
  ['birth certificate numeric', 'Birth Certificate Number: 9876543210', 'Birth Certificate Number: [BIRTH_CERT_1]'],
  ['date of birth only', 'DOB: 25/12/1999, travel date: 01/02/2025', 'DOB: [DOB_1], travel date: 01/02/2025'],
  ['DOB with month name', 'Date of birth: 15 March 2001', 'Date of birth: [DOB_1]'],
  ['ration card', 'Ration Card No: 1234 5678 9999', 'Ration Card No: [RATION_1]'],
  ['health number', 'ABHA No: 12-1234-1234-1234', 'ABHA No: [ABHA_1]'],
  ['provident fund', 'UAN: 987654321111', 'UAN: [UAN_1]'],
  ['staff ID', 'Employee ID: EMP-0192', 'Employee ID: [EMPLOYEE_1]'],
  ['student ID', 'Roll no. 2023/CSE/012, Student ID: S0091', 'Roll no. [STUDENT_1], Student ID: [STUDENT_2]'],
  ['vehicle registration', 'Vehicle no: KA 01 AB 1234', 'Vehicle no: [VEHICLE_1]'],
  ['insurance policy', 'Insurance policy no.: 001/2020/54', 'Insurance policy no.: [POLICY_1]'],
  ['GST registration', '27ABCDE1234F1Z5', '[GSTIN_1]'],
  ['account and IFSC', 'Bank account: 2345 6789 0123 IFSC: DEMO0001234', 'Bank account: [ACCOUNT_1] IFSC: [IFSC_1]'],
  ['payment address', 'UPI ID: sample.user@demo, VPA: 9000012345@demo.', 'UPI ID: [UPI_1], VPA: [UPI_2].'],
  ['one-time code', 'OTP is 123456.', 'OTP is [OTP_1].'],
  ['document discussion', 'I applied for a passport in 2025. How do I renew a DL or voter ID?', 'I applied for a passport in 2025. How do I renew a DL or voter ID?'],
  ['empty label and unrelated number', 'Birth certificate no.:\nOrder 123456', 'Birth certificate no.:\nOrder 123456'],
  ['no substring hits', 'ref_AB1234567x and SAMPLE1234567', 'ref_AB1234567x and SAMPLE1234567'],
  ['mobile','Call +91 90000 00000 or 8000012345', 'Call [PHONE_1] or [PHONE_2]'],
  ['grouped mobile','+91 900 001 2345', '[PHONE_1]'],
  ['card','4111 1111 1111 1111','[CARD_1]'],
  ['bad checksum, ungrouped', '4111111111111112','4111111111111112'],
  ['normal text','Describe how password managers work.', 'Describe how password managers work.'],
  ['empty','',''],
  ['unicode offsets','🔐 नाम dev@example.org', '🔐 नाम [EMAIL_1]']
]) {
  test(name, () => {
    const result = scan(text);
    assert.equal(result.output,expected);
    assert.equal(scan(result.output).output,expected);
    for (const h of result.hits) assert.equal(result.output.slice(h.outStart,h.outEnd),h.tag);
  });
}
test('custom terms are literal and case insensitive', () => {
  assert.equal(scan('a+b and AAB and A+b',['a+b']).output, '[CUSTOM_1] and AAB and [CUSTOM_2]');
});
test('overlapping custom term and email cover full union', () => {
  assert.equal(scan('Code ann@example.org', ['Code ann']).output, '[CUSTOM_1]');
});
test('strongest match wins', () => assert.equal(scan('abcde1234f a@b.co pwd=demo').severity,'Critical'));
test('document risk and scan-local reference handling', () => {
  const result = scan('Passport: aaaaa2223323, check aaaaa2223323 again.');
  assert.equal(result.output, 'Passport: [PASSPORT_1], check [PASSPORT_1] again.');
  assert.equal(result.hits.length, 2);
  assert.equal(result.unique, 1);
  assert.equal(result.severity, 'High');
  assert.equal(scan('aaaaa2223323').hits.length, 0);
  assert.equal(scan('OTP: 123456').severity, 'Critical');
});
test('metadata does not include matched values', () => assert.ok(!JSON.stringify(scan('pwd=onlydemotext')).includes('onlydemotext')));
test('reject oversize input and short custom terms', () => {
  assert.throws(() => scan('x'.repeat(limit+1)),RangeError);
  assert.throws(() => scan('abc',['ab']),RangeError);
});
test('scan large nonmatches without truncation', () => {
  const text = 'x'.repeat(limit);
  assert.equal(scan(text).output,text);
});
