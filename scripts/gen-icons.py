#!/usr/bin/env python3
"""Собирает локальный набор иконок Microsoft Fluent Emoji (MIT) для всех эмодзи, что есть в коде.

Запуск: python3 scripts/gen-icons.py  → пишет src/icons/fluent.ts
Иконки попадают в сборку игры, интернет на устройстве не нужен.
"""
import glob, json, re, unicodedata

ROOT = __file__.rsplit('/scripts/', 1)[0]
icons = json.load(open(f'{ROOT}/node_modules/@iconify-json/fluent-emoji/icons.json'))
names = icons['icons']
aliases = icons.get('aliases', {})
cldr = json.load(open(f'{ROOT}/node_modules/emojibase-data/en/compact.json'))

def strip(e):
    return e.replace('️', '')

label_of = {}
for item in cldr:
    label_of[strip(item['unicode'])] = item['label']
    for sk in item.get('skins', []) or []:
        label_of[strip(sk['unicode'])] = sk['label']

def slug(s):
    s = s.lower().replace('’', '').replace("'", '').replace(':', '').replace('&', 'and')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

EXTRA = '🪙💰💎👑🧪⚗️🔋⚡⭐🧩🏙️🛒✨🎁📺🥫💠🔷🔹🎀🌟🔒🗝️🛍️🎉🏆📋ℹ️🔊'
pat = re.compile(r'(?:[\U0001F000-\U0001FAFF☀-➿⬀-⯿⌀-⏿〰Ⓜℹ⭐⭕▪▫▶◀◻-◾](?:️)?(?:‍[\U0001F000-\U0001FAFF☀-➿♀♂⚕⚖✈❤](?:️)?)*)')
src = ''.join(open(f).read() for f in glob.glob(f'{ROOT}/src/**/*.ts*', recursive=True) if 'icons/fluent' not in f)
found = sorted(set(pat.findall(src + EXTRA)))

out, missing = {}, []
for e in found:
    key = strip(e)
    cands = []
    if key in label_of:
        cands.append(slug(label_of[key]))
    try:
        cands.append(slug(unicodedata.name(key)))
    except (ValueError, TypeError):
        pass
    MANUAL = {'🔺': 'red-triangle'}
    if e in MANUAL:
        cands.insert(0, MANUAL[e])
    name = next((c for c in cands if c in names or c in aliases), None)
    if not name:
        if e not in '✕✓✔→': missing.append((e, cands))
        continue
    base = aliases[name]['parent'] if name in aliases else name
    body = names[base]['body']
    # уникальные id градиентов на иконку, чтобы иконки не конфликтовали на одной странице
    pref = f'fx{len(out)}'
    body = re.sub(r'id="([^"]+)"', lambda m: f'id="{pref}{m.group(1)}"', body)
    body = re.sub(r'url\(#([^)]+)\)', lambda m: f'url(#{pref}{m.group(1)})', body)
    body = re.sub(r'href="#([^"]+)"', lambda m: f'href="#{pref}{m.group(1)}"', body)
    out[key] = body

with open(f'{ROOT}/src/icons/fluent.ts', 'w') as f:
    f.write('// Сгенерировано scripts/gen-icons.py — Microsoft Fluent Emoji (MIT), viewBox 0 0 32 32. Не редактировать вручную.\n')
    f.write('export const FLUENT: Record<string, string> = ' + json.dumps(out, ensure_ascii=False) + ';\n')
print(f'icons: {len(out)}, missing: {len(missing)}')
for e, c in missing:
    print('  missing', e, c)
