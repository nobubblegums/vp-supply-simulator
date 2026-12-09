from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1360,'height':1000})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    # Offline DOM testing: inject an in-memory storage mock because no origin is used.
    html=(root/'index.html').read_text()
    storage='<script>Object.defineProperty(window,"localStorage",{value:{getItem:k=>window._saved||null,setItem:(k,v)=>window._saved=v}});</script>'
    page.set_content(html.replace('<body>','<body>'+storage,1))
    assert page.locator('#player-count').inner_text()=='3 / 10'
    assert page.locator('#individual-cities-section').get_attribute('open') is None
    assert page.locator('#development-timeline-section').get_attribute('open') is None
    assert page.locator('#bonus-groups h3').all_text_contents()==['Common buildings','Coastal buildings','Policies','Wonders (one per player)','Faith buildings / beliefs','Unique buildings (optional)']
    assert page.locator('#chart path').count()==3
    assert page.locator('[data-scenario]').count()==4
    assert page.locator('#scenario-count').inner_text()=='4 / 9'
    assert 'cities' in page.locator('#chart-legend').inner_text()
    assert 'pop' in page.locator('#chart-legend').inner_text()
    assert page.locator('#snapshot-fields + .snapshot-chart-options #peace').count()==1
    assert page.locator('[data-scenario="1"]').inner_text().startswith('Current VP')
    page.locator('[data-scenario="1"]').click()
    page.get_by_text('Selected scenario balance coefficients',exact=True).click()
    assert not page.locator('#protect-policy-tech').is_checked()
    assert not page.locator('#protect-trait-tech').is_checked()
    page.locator('[data-scenario="2"]').click()
    assert page.locator('#protect-policy-tech').is_checked()
    assert page.locator('#protect-trait-tech').is_checked()
    assert not page.locator('#protect-guardhouse-tech').is_checked()
    page.locator('#protect-guardhouse-tech').check()
    page.get_by_text('Player-wide traits and handicap overrides',exact=True).click()
    assert not page.locator('#protect-trait-pop-tech').is_checked()
    assert page.locator('#protect-trait-pop-tech').is_enabled()
    page.locator('#protect-trait-tech').uncheck()
    assert not page.locator('#protect-trait-pop-tech').is_checked()
    page.locator('#protect-trait-pop-tech').check()
    assert page.locator('#protect-guardhouse-tech').is_checked()
    assert page.locator('#protect-trait-pop-tech').is_checked()
    page.locator('#protect-trait-tech').check()
    assert page.locator('#protect-trait-pop-tech').is_enabled()
    page.locator('#protect-guardhouse-tech').uncheck()
    assert page.locator('#protect-trait-pop-tech').is_checked()
    page.locator('#protect-trait-pop-tech').uncheck()
    page.locator('#protect-trait-tech').check()
    page.get_by_text('Player-wide traits and handicap overrides',exact=True).click()
    page.locator('#protect-policy-tech').uncheck()
    page.locator('#protect-policy-tech').check()
    page.locator('[data-scenario="1"]').click()
    assert page.locator('[data-scenario]').nth(3).get_attribute('data-scenario')=='4'
    page.locator('[data-scenario="4"]').click()
    assert page.locator('#naval-split').is_checked()
    assert '+10% population naval' in page.locator('#bonus-groups').inner_text()
    assert not page.locator('#boost-tradition').is_checked()
    page.locator('[data-scenario="1"]').click()
    page.locator('[data-select="3"]').click()
    assert page.locator('[data-snapshot="weariness"]').input_value()=='0'
    page.locator('[data-select="1"]').click()
    assert not page.locator('#boost-tradition').is_checked()
    page.locator('#boost-tradition').check()
    assert 'Current VP (Modified)' in page.locator('[data-scenario="6"]').inner_text()
    assert page.locator('[data-scenario]').count()==5
    assert page.evaluate('JSON.parse(window._saved).scenarios[0].rules.policyBoosts')==0
    assert page.evaluate('JSON.parse(window._saved).activeScenarioId')==6
    page.locator('#boost-tradition').uncheck()
    page.locator('#naval-split').check()
    assert 'Land supply' in page.locator('#kpis').inner_text()
    assert 'Naval supply' in page.locator('#kpis').inner_text()
    assert page.locator('#roster-supply-key').is_visible()
    assert ' | ' in page.locator('.roster-cap').first.inner_text()
    assert page.locator('#chart path').count()==3
    assert page.locator('#naval-chart').is_visible()
    assert page.locator('#naval-chart path').count()==3
    assert 'Land | Naval' in page.locator('#checkpoint-supply-heading').inner_text()
    page.locator('#view-compare').click()
    assert page.locator('.compare-pool').count()==3
    page.locator('#view-within').click()
    page.get_by_text('Naval supply coefficients',exact=True).click()
    assert page.locator('[data-naval-rule="gpLandPercent"]').input_value()=='40'
    page.locator('[data-naval-rule="gpLandPercent"]').fill('30')
    page.locator('[data-naval-rule="gpLandPercent"]').press('Tab')
    assert page.locator('[data-naval-rule="gpLandPercent"]').input_value()=='30'
    assert page.evaluate('JSON.parse(window._saved).scenarios.find(s=>s.id===6).rules.gpLandPercent')==70
    page.locator('[data-naval-rule="navalBase"]').fill('4')
    page.locator('[data-naval-rule="navalBase"]').press('Tab')
    assert page.locator('[data-naval-rule="navalBase"]').input_value()=='4'
    page.locator('#naval-split').uncheck()
    assert page.locator('#metric').input_value()=='total'
    assert not page.locator('#naval-chart-section').is_visible()
    assert ' | ' not in page.locator('.roster-cap').first.inner_text()
    page.locator('[data-scenario="2"]').click()
    assert 'City count:' in page.locator('#sources .source-loss').all_text_contents().__str__()
    assert 'Technology:' in page.locator('#sources .source-loss').all_text_contents().__str__()
    page.locator('[data-scenario="1"]').click()
    page.locator('[data-scenario="5"]').click()
    assert page.locator('#protect-base-supply').is_checked()
    assert page.locator('#protect-city-flat').is_checked()
    assert page.locator('#reduce-starting-supply').is_checked()
    assert not page.locator('#protect-flat-group').is_checked()
    assert not page.locator('#protect-flat-group').evaluate('(el)=>el.indeterminate')
    page.locator('#protect-flat-group').check()
    assert page.locator('#protect-trait-tech').is_checked()
    page.locator('#protect-trait-tech').uncheck()
    page.locator('#protect-policy-tech').uncheck()
    assert not page.locator('#boost-progress').is_checked()
    page.locator('#boost-progress').check()
    assert not page.locator('#boost-tradition').is_checked()
    assert not page.locator('#boost-authority').is_checked()
    page.locator('#boost-progress').uncheck()
    page.locator('#boost-tradition').check()
    page.get_by_text('Policy boost proposal coefficients and finisher timing',exact=True).click()
    page.locator('[data-policy-rule="guardhouseRate"]').fill('22')
    page.locator('[data-policy-rule="guardhouseRate"]').press('Tab')
    assert page.locator('[data-policy-rule="guardhouseRate"]').input_value()=='22'
    page.locator('[data-scenario="1"]').click()
    assert not page.locator('#boost-tradition').is_checked()
    page.screenshot(path='/mnt/data/vp-supply-preview.png')
    page.locator('#turn-number').fill('200');page.locator('#turn-number').press('Enter')
    assert page.locator('#turn-label').inner_text().startswith('Turn 200')
    page.get_by_text('Other global supply adjustments (manual)',exact=True).click();page.locator('[data-snapshot="policyFlat"]').fill('25');page.locator('[data-snapshot="policyFlat"]').press('Tab')
    assert page.locator('#checkpoint-status').inner_text()=='Saved checkpoint'
    assert page.locator('[data-snapshot="policyFlat"]').input_value()=='25'
    page.locator('#individual-cities-section summary').click()
    page.locator('#add-city').click();assert page.locator('#cities tr').count()==7
    page.get_by_text('Save and manage custom player presets',exact=True).click()
    page.locator('[data-bonus="teocalli"]').check()
    page.locator('#custom-preset-name').fill('Faithful Tradition')
    page.locator('#save-player-preset').click()
    assert 'Saved Faithful Tradition' in page.locator('#preset-feedback').inner_text()
    page.locator('#add-preset').select_option('saved:1')
    page.locator('#add').click();assert page.locator('#player-count').inner_text()=='4 / 10'
    assert page.locator('[data-bonus="teocalli"]').is_checked()
    for _ in range(6):page.locator('[data-duplicate]').first.click()
    assert page.locator('#player-count').inner_text()=='10 / 10' and page.locator('#add').is_disabled()
    page.locator('[data-remove]').last.click();assert page.locator('#player-count').inner_text()=='9 / 10'
    assert page.locator('#army').count()==0
    assert page.locator('[data-snapshot="units"], [data-snapshot="free"]').count()==0
    page.locator('#peace').check();assert page.locator('#chart path').count()==18
    page.locator('#metric').select_option('techReduction');assert page.locator('#chart path').count()==9
    assert page.locator('[data-snapshot="gp"]').get_attribute('step')=='2'
    page.locator('[data-snapshot="gp"]').fill('7');page.locator('[data-snapshot="gp"]').press('Tab')
    assert page.locator('[data-snapshot="gp"]').input_value()=='6'
    assert page.evaluate('JSON.parse(window._saved).players.length')==9
    assert page.evaluate("JSON.parse(window._saved).players.every(p=>p.points.every(s=>!('units' in s)&&!('free' in s)))")
    page.locator('#view-compare').click()
    assert 'Over cap' not in page.locator('#scenario-report').inner_text()
    assert 'Mean production loss' not in page.locator('#scenario-report').inner_text()
    page.locator('#view-within').click()
    page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors,errors
    page.set_viewport_size({'width':1360,'height':1000})
    while page.locator('[data-scenario]').count()<9:
        page.locator('#scenario-add').click()
    assert page.locator('#scenario-count').inner_text()=='9 / 9'
    assert page.locator('#scenario-add').is_disabled()
    assert page.locator('#scenario-copy').is_disabled()
    page.locator('#view-compare').click()
    assert not errors,errors
    browser.close()
print('PASS: browser, checkpoint editing, city creation, player limits, overlays, scenario serialization (mocked storage), mobile width.')
