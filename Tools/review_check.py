"""Check source, built .app or exported IPA against IAC's intended privacy behavior."""
import json
import plistlib
import re
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'App'
DATA = 'NSPrivacyCollectedDataType'
FUNCTION = DATA + 'PurposeAppFunctionality'
MARKETING = DATA + 'PurposeDeveloperAdvertising'
PROHIBITED = re.compile(
    rb'calendar\.ut\.ac\.ir|ut\.ac\.ir|\b(?:Tehran|Iran)\b|'
    rb'(?:https?://|www\.)[a-z0-9.-]+\.ir\b|NSUserTrackingUsageDescription|'
    rb'AppTrackingTransparency|ATTrackingManager|ASIdentifierManager|'
    rb'NSLocation[A-Za-z]*UsageDescription|CLLocationManager|'
    rb'NS(?:Camera|PhotoLibrary|Microphone|Contacts|Calendars)[A-Za-z]*UsageDescription|'
    rb'FirebaseAnalytics|GoogleMobileAds|FBSDKCoreKit|AppsFlyerLib|adjust\.com|'
    rb'imam-ali-center\.square\.site', re.I)
TYPES = {'ProductInteraction', 'Name', 'EmailAddress', 'PhoneNumber',
         'CustomerSupport', 'OtherUserContent', 'SensitiveInfo', 'OtherDataTypes'}


def require(condition, reason):
    if not condition:
        raise SystemExit('IAC review check failed: ' + reason)


def check_manifest(data):
    manifest = plistlib.loads(data)
    require(manifest.get('NSPrivacyTracking') is False and not manifest.get('NSPrivacyTrackingDomains'),
            'tracking must be off, with no tracking domains')
    entries = manifest['NSPrivacyCollectedDataTypes']
    require({d[DATA] for d in entries} == {DATA + name for name in TYPES}
            and len(entries) == len(TYPES), 'reconcile data types with forms and store disclosures')
    for entry in entries:
        name = entry[DATA]
        expected = {FUNCTION, MARKETING} if name == DATA + 'EmailAddress' else {FUNCTION}
        require(entry[DATA + 'Tracking'] is False, name + ' marked as tracking')
        unlinked = {DATA + 'ProductInteraction', DATA + 'OtherDataTypes'}
        require(entry[DATA + 'Linked'] is (name not in unlinked), name + ' linkage mismatch')
        require(set(entry[DATA + 'Purposes']) == expected, name + ' purposes mismatch')
    require(any(d.get('NSPrivacyAccessedAPIType') == 'NSPrivacyAccessedAPICategoryUserDefaults'
                and 'CA92.1' in d.get('NSPrivacyAccessedAPITypeReasons', [])
                for d in manifest['NSPrivacyAccessedAPITypes']), 'missing app-only UserDefaults reason')


def check(files, source=False, simulator=False):
    names = set(files)
    required = {'PrivacyInfo.xcprivacy', 'HomeEdition.json', 'Content/index.html',
                'Content/mark.png', 'Content/app.css', 'Content/app.js', 'Content/time.js',
                'Content/navigation.js', 'Content/library.js', 'Content/actions.js'}
    if not source:
        required.update({'Info.plist', 'ImamAliCenter'})
    require(not required - names, 'missing ' + ', '.join(sorted(required - names)))
    for name, raw in files.items():
        if name.endswith(('.plist', '.xcprivacy')):
            raw = plistlib.dumps(plistlib.loads(raw))
        match = PROHIBITED.search(raw.replace(b'\0', b''))
        require(not match, name + ' contains a restricted reference ' +
                (match[0].decode('ascii', errors='replace') if match else ''))
        if name.endswith('.xcprivacy') and name != 'PrivacyInfo.xcprivacy':
            extra = plistlib.loads(raw)
            require(not any(extra.get(k) for k in ('NSPrivacyTracking', 'NSPrivacyTrackingDomains',
                    'NSPrivacyCollectedDataTypes')), 'review additional SDK manifest ' + name)
    if not source:
        info = plistlib.loads(files['Info.plist'])
        expected_id = 'com.partner-auto-5118.imamalicenter'
        if simulator:
            require(info.get('DTPlatformName') == 'iphonesimulator', 'expected simulator build')
            expected_id = 'org.imamalicenter.communityguide'
        require(info['CFBundleIdentifier'] == expected_id, 'unexpected app ID')
        require(info['CFBundleShortVersionString'] == '1.0.4' and info['CFBundleVersion'] == '15',
                'expected version 1.0.4 build 15')
        require(info.get('ITSAppUsesNonExemptEncryption') is False, 'review encryption declaration')
        require(not info.get('NSAppTransportSecurity', {}).get('NSAllowsArbitraryLoads'), 'insecure loads enabled')
        require(not [k for k in info if k.endswith('UsageDescription')], 'review requested permissions')
    check_manifest(files['PrivacyInfo.xcprivacy'])
    edition = json.loads(files['HomeEdition.json'])
    require(len(edition['slides']) >= 5 and edition['wisdom'], 'incomplete home content')
    for item in edition['slides']:
        require('Content/' + item['image'].lstrip('/') in files, 'missing ' + item['image'])
    require(b'form-action \'none\'' in files['Content/index.html'], 'unrestricted web form')
    reader = files['Content/app.js']
    require(all(word in reader for word in (b'app-privacy', b'withdraw consent', b'deletion',
            b'iacdmv@gmail.com', b'Cloudflare', b'hash of your IP')), 'incomplete reader privacy notice')
    library = files['Content/library.js'].decode().strip()
    pages = json.loads(library.removeprefix('const library = ').removesuffix(';'))['pages']
    require(not {'privacy-policy', 'terms', 'cookie-policy', 'refund-policy'}.intersection(pages)
            and not re.search(r'policy-review-note|draft for IAC review|draft prepared', library, re.I),
            'website drafts must stay out of the app')
    forms = re.findall(r'<form\b.*?</form>', ''.join(p['html'] for p in pages.values()), re.S)
    require(len(forms) >= 10, 'missing inquiry or service form')
    for form in forms:
        require('data-go="app-privacy"' in form and 'I have read the app privacy policy' in form,
                'form must link to app privacy')
        for name in ('policyConsent', 'marketingConsent'):
            inputs = re.findall(r'<input [^>]*name="' + name + r'"[^>]*>', form)
            require(len(inputs) == 1 and 'type="checkbox"' in inputs[0] and 'checked' not in inputs[0],
                    'missing or preselected ' + name)
            required = name == 'policyConsent' or 'data-public-inquiry="newsletter"' in form
            require(('required' in inputs[0]) == required, 'incorrect requirement for ' + name)
    print(f'Checked {len(names)} files and {len(TYPES)} data types. Public App Privacy must be verified separately.')


def main():
    if len(sys.argv) == 1:
        files = {p.relative_to(SOURCE).as_posix().removeprefix('Resources/'): p.read_bytes()
                 for p in SOURCE.rglob('*') if p.is_file()}
        files['project.pbxproj'] = (ROOT / 'ImamAliCenter.xcodeproj/project.pbxproj').read_bytes()
        require(b'visitRow("App privacy"' in files['ExploreVisit.swift'], 'missing privacy route on Visit')
        require(b'setValue("https://imamalicenter.org", forHTTPHeaderField: "Origin")'
                in files['DetailReader.swift'], 'missing first-party form origin')
        check(files, source=True)
        return
    target = Path(sys.argv[1])
    if target.suffix == '.ipa':
        with zipfile.ZipFile(target) as ipa:
            prefix = 'Payload/ImamAliCenter.app/'
            entries = [i for i in ipa.infolist() if i.filename.startswith(prefix) and not i.is_dir()]
            files = {i.filename[len(prefix):]: ipa.read(i) for i in entries}
            require(len(files) == len(entries), 'duplicate files in IPA')
    else:
        files = {p.relative_to(target).as_posix(): p.read_bytes() for p in target.rglob('*') if p.is_file()}
    # Xcode uses a separate development identifier on Simulator. The archive and
    # every IPA must still match the production app on App Store Connect.
    simulator = target.suffix == '.app' and target.parent.name.endswith('-iphonesimulator')
    check(files, simulator=simulator)


if __name__ == '__main__':
    main()
