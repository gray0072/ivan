# Super mode merge helper: 3-way merge of diff3 conflict hunks whose three sides have the same
# number of lines, character by character (two sessions changed different parts of one long line,
# e.g. a spec status line or a table row). A hunk where both changed the same characters is left.
# First: git checkout -q --conflict=diff3 <files>   Then: python tools/super/m3b.py <files>
import sys, re, difflib

def posmap(base, ours):
    sm = difflib.SequenceMatcher(None, base, ours, autojunk=False)
    m = {}
    for a, b, n in sm.get_matching_blocks():
        for k in range(n + 1):
            m[a + k] = b + k
    return m

def merge(b, o, t):
    if o == b: return t
    if t == b: return o
    m = posmap(b, o)
    out = o
    for op, i1, i2, j1, j2 in reversed(difflib.SequenceMatcher(None, b, t, autojunk=False).get_opcodes()):
        if op == 'equal': continue
        if i1 not in m or i2 not in m or m[i2] - m[i1] != i2 - i1 or o[m[i1]:m[i2]] != b[i1:i2]:
            raise Exception('clash at %d: %r' % (i1, t[j1:j2][:80]))
        out = out[:m[i1]] + t[j1:j2] + out[m[i2]:]
    return out

for p in sys.argv[1:]:
    s = open(p, encoding='utf-8').read()
    bad = [0]
    def f(mm):
        o, b, t = [x.split('\n') for x in mm.groups()]
        if not (len(o) == len(b) == len(t)):
            bad[0] += 1
            return mm.group(0)
        try:
            return '\n'.join(merge(y, x, z) for x, y, z in zip(o, b, t))
        except Exception as e:
            print(p, e); bad[0] += 1
            return mm.group(0)
    s = re.sub(r'<<<<<<< [^\n]*\n(.*?)\|\|\|\|\|\|\| [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n', f, s, flags=re.S)
    open(p, 'w', encoding='utf-8', newline='').write(s)
    print(p, 'hunks left:', bad[0])
