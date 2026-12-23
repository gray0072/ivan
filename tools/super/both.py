# Super mode merge helper: resolve diff3 conflicts where both sides only ADDED lines (test lists,
# spec tables, plan entries, shots): keep ours, then theirs' lines that are not in the base.
# First: git checkout -q --conflict=diff3 <files>   Then: python tools/super/both.py <files>
# Check the result by eye: the order of plan entries, blank lines between them.
import re, sys

def f(m):
    o, b, t = m.group(1), m.group(2), m.group(3)
    base = set(b.split('\n'))
    add = [l + '\n' for l in t.split('\n')[:-1] if l not in base]
    return o + ''.join(add)

for p in sys.argv[1:]:
    s = open(p, encoding='utf-8').read()
    s = re.sub(r'<<<<<<< [^\n]*\n(.*?)\|\|\|\|\|\|\| [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n', f, s, flags=re.S)
    open(p, 'w', encoding='utf-8', newline='').write(s)
    print(p, 'conflicts left' if '<<<<<<<' in s else 'ok')
