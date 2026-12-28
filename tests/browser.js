// Optional integration suite. Temporary test profile, synthetic HTML and no live chat requests.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const folder = path.resolve(__dirname, '../extension');
const executablePath = process.env.CHROME_PATH || (process.platform === 'win32'
  ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
const mock = (editor) => '<!doctype html><html><body><form>' + editor +
  '<button data-testid="send-button">Send</button></form>' +
  '<script>window.sends=0;window.enters=0;document.querySelector("form").onsubmit=e=>{e.preventDefault();window.sends++};' +
  'window.addEventListener("keydown",e=>{if(e.key==="Enter")window.enters++})</script></body></html>';

async function main() {
  const context = await chromium.launchPersistentContext('', {
    headless:true, executablePath, ignoreDefaultArgs:['--disable-extensions'],
    args:['--enable-unsafe-extension-debugging','--disable-background-networking']
  });
  try {
    const requested = [];
    const cdp = await context.browser().newBrowserCDPSession();
    const {id} = await cdp.send('Extensions.loadUnpacked',{path:folder});
    const fixtures = new Map([
      ['chatgpt.com','<textarea id="prompt-textarea"></textarea>'],
      ['claude.ai','<div contenteditable="true" class="ProseMirror"></div>'],
      ['gemini.google.com','<rich-textarea><div contenteditable="true"></div></rich-textarea>'],
      ['example.org','<textarea id="prompt-textarea"></textarea>']
    ]);
    await context.route(/^https?:/, route => {
      const host = new URL(route.request().url()).hostname;
      requested.push(host);
      if (fixtures.has(host)) return route.fulfill({contentType:'text/html',body:mock(fixtures.get(host))});
      return route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.setDefaultNavigationTimeout(60000);
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    // Don't replace the user's real clipboard during a test.
    await page.addInitScript(() => Object.defineProperty(navigator,'clipboard',{value:{
      writeText: async value => {window.testCopy = value;}
    }}));
    for (const url of ['chrome-extension://' + id + '/index.html',pathToFileURL(path.resolve(__dirname,'../PromptShield.html')).href]) {
      await page.goto(url);
      assert.equal(await page.textContent('#count'),'4');
      assert.equal(await page.locator('#preview mark').count(),4);
      await page.click('#copy');
      assert.match(await page.evaluate(()=>window.testCopy),/\[PASSWORD_1\]/);
      await page.click('#stats');
      assert.equal(await page.textContent('#values'),'4');
      await page.click('#reset');
      assert.equal(await page.textContent('#copies'),'0');
      await page.click('#review');
      const support = await page.inputValue('#draft');
      await page.fill('#draft',support.replace('\n\nSend','\nPassport: aaaaa2223323\nSend'));
      assert.equal(await page.textContent('#count'),'5');
      const preview = await page.textContent('#preview');
      assert.match(preview,/Passport: \[PASSPORT_1\]\nSend the update to \[EMAIL_1\]/);
      assert.ok(!preview.includes('aaaaa2223323'));
      await page.click('#copy');
      assert.equal(await page.evaluate(()=>window.testCopy), preview);
      await page.getByRole('button',{name:'Locate [PASSPORT_1] in the draft'}).click();
      assert.equal(await page.locator('#draft').evaluate(d=>d.value.slice(d.selectionStart,d.selectionEnd)), 'aaaaa2223323');
      await page.selectOption('#samples','documents');
      await page.click('#confirm');
      assert.deepEqual(await page.locator('#preview mark').allTextContents(),
        ['[PASSPORT_1]','[DL_1]','[VOTER_ID_1]','[BIRTH_CERT_1]','[DOB_1]']);
      assert.equal(await page.textContent('#risk'),'High risk');
      await page.selectOption('#samples','banking');
      assert.deepEqual(await page.locator('#preview mark').allTextContents(),
        ['[ACCOUNT_1]','[IFSC_1]','[UPI_1]','[GSTIN_1]']);
      await page.selectOption('#samples','identity');
      assert.equal(await page.textContent('#count'),'4');
      await page.click('#clear');
      assert.equal(await page.inputValue('#draft'),'');
      await page.fill('#draft','Project Juniper <img src="x"> a@example.com');
      assert.equal(await page.locator('#preview img').count(),0);
      await page.click('#terms');
      await page.fill('#phrases','juniper');
      await page.click('#save');
      assert.equal(await page.textContent('#preview'),'Project [CUSTOM_1] <img src="x"> [EMAIL_1]');
      await page.click('.jump >> nth=0');
      assert.equal(await page.evaluate(()=>document.querySelector('#draft').selectionStart),8);
      await page.click('#clear');
      await page.click('#replace .cancel');
      assert.match(await page.inputValue('#draft'),/Juniper/);
      await page.fill('#draft','x'.repeat(50001));
      assert.ok(await page.isDisabled('#copy'));
      assert.equal(await page.textContent('#preview'),'');
      await page.reload();
      assert.equal(await page.textContent('#terms'),'Private terms');
      await page.setViewportSize({width:375,height:812});
      await page.selectOption('#samples','documents');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await page.setViewportSize({width:1280,height:800});
      console.log('Workspace OK:',new URL(url).protocol);
    }
    assert.deepEqual(requested,[]);
    for (const host of fixtures.keys()) {
      await page.goto('https://'+host+'/',{waitUntil:'domcontentloaded'});
      const field = page.locator('textarea,[contenteditable]').first();
      await field.fill('password=demo_only');
      await field.press('Enter');
      await page.click('form button');
      const state = () => page.evaluate(()=>[window.enters, window.sends]);
      if (host === 'example.org') {
        assert.deepEqual(await state(),[1,1]);
        console.log('Unlisted origin unaffected');
        continue;
      }
      assert.deepEqual(await state(),[0,0]);
      for (const sample of ['Passport: aaaaa2223323','DL: MH-12-2020-0123456','Voter ID: XYZ1234567','Birth certificate no.: BC/2001/004321']) {
        await field.fill(sample);
        await page.click('form button');
        assert.deepEqual(await state(),[0,0]);
      }
      await page.evaluate(()=>document.querySelector('form').requestSubmit());
      assert.deepEqual(await state(),[0,0]);
      await field.press('Shift+Enter');
      assert.deepEqual(await state(),[1,0]);
      await field.fill('Short public question');
      await page.click('form button');
      assert.deepEqual(await state(),[1,1]);
      await field.fill('Please review demo@example.org');
      await page.waitForSelector('html > div');
      await page.focus('form button');
      // Tab through the closed shadow root to Allow once.
      for (let n=0;n<3;n++) await page.keyboard.press('Tab');
      await page.keyboard.press('Space');
      await page.click('form button');
      assert.deepEqual(await state(),[1,2]);
      await page.click('form button');
      assert.deepEqual(await state(),[1,2]);
      console.log('Guard OK on mock editor:',host);
    }
    assert.deepEqual(errors,[]);
    console.log('Integration checks passed.');
  } finally {await context.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
