from pathlib import Path
from playwright.sync_api import sync_playwright
page_html=Path('dist/online-pages/index.html').read_text(encoding='utf8')
errors=[]; calls=[]
def route(r):
    url=r.request.url
    if url=='http://localhost:4173/': return r.fulfill(content_type='text/html; charset=utf-8',body=page_html)
    assert 'challenges.cloudflare.com' not in url
    headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,GET,OPTIONS'}
    if r.request.method=='OPTIONS':return r.fulfill(headers=headers,status=204)
    if '/functions/v1/frontier-entry' in url:
        assert r.request.method=='POST'
        calls.append(r.request.post_data_json)
        return r.fulfill(headers=headers,status=400,json={'code':'username_taken' if calls[-1]['action']=='register' else 'invalid_credentials'})
    if '/auth/v1/token' in url:
        calls.append({'action':'legacy'})
        return r.fulfill(headers=headers,status=400,json={'error_code':'invalid_credentials','code':'invalid_credentials','message':'Invalid login credentials'})
    return r.abort()
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge',headless=True)
    page=browser.new_page(viewport={'width':360,'height':640})
    page.set_default_timeout(5500)
    page.on('pageerror',lambda e:errors.append(str(e)[:120]))
    page.route('**/*',route)
    try:
        page.goto('http://localhost:4173/',wait_until='domcontentloaded')
        submit=page.locator('#accountSubmit')
        page.wait_for_function("document.querySelector('#accountSubmit').textContent.includes('注册') && !document.querySelector('#accountSubmit').disabled")
        assert not calls
        page.keyboard.press('Escape'); assert page.locator('#accountDialog').is_visible()
        page.fill('[name=login_name]','Test_23');page.fill('#accountForm [name=password]','test-password')
        submit.click();page.wait_for_function("document.querySelector('#accountFormStatus').textContent.includes('已被使用')")
        assert calls[-1]['username']=='test_23' and 'challenge' not in calls[-1] and submit.is_enabled()
        page.click('#entryMode');page.fill('#accountForm [name=password]','test-password');submit.click()
        page.wait_for_function("document.querySelector('#accountFormStatus').textContent.includes('不正确')")
        assert calls[-1]['action']=='login' and 'challenge' not in calls[-1]
        page.fill('[name=login_name]','test@example.invalid');page.fill('#accountForm [name=password]','test-password');submit.click()
        page.wait_for_function("document.querySelector('#accountFormStatus').textContent.includes('不正确')")
        assert calls[-1]['action']=='legacy'
        assert not errors,errors
        print('OK: local mocked registration, no captcha, name collision, username + email login, Esc lock')
    finally:
        print('errors:',errors,'actions:',[x['action'] for x in calls],page.locator('#accountDialog').inner_text()[:230])
        browser.close()
