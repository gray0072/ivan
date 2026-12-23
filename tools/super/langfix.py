# Super mode merge helper: resolve merge conflicts in language tables (data/lang-*.js) by keeping
# ours and then theirs, adding the missing comma, and listing keys that are now defined twice.
# Run: python tools/super/langfix.py <folder>/data/lang-ru.js <folder>/data/lang-sv.js
# Then delete the duplicates it prints by hand (keep the better translation).
import re, sys
from collections import Counter

def fix(m):
    o, t = m.group(1), m.group(2)
    lines = o.rstrip('\n').split('\n')
    for i in range(len(lines) - 1, -1, -1):
        s = lines[i].rstrip()
        if s and not s.lstrip().startswith('//'):
            if not s.endswith(','):
                lines[i] = s + ','
            break
    return '\n'.join(lines) + '\n' + t

for p in sys.argv[1:]:
    s = open(p, encoding='utf-8').read()
    s = re.sub(r'<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n', fix, s, flags=re.S)
    open(p, 'w', encoding='utf-8', newline='').write(s)
    keys = re.findall(r'^\s*"((?:[^"\\]|\\.)*)"\s*:', s, flags=re.M)
    dups = [k for k, c in Counter(keys).items() if c > 1]
    print(p, 'conflicts left' if '<<<<<<<' in s else 'ok', 'duplicate keys:', dups)
