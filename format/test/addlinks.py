import io, sys

def patch(path, old, new, count=1):
    s = io.open(path, encoding='utf-8').read()
    n = s.count(old)
    if n != count:
        print(f'ABORT {path}: found {n} occurrences, expected {count}')
        sys.exit(1)
    s = s.replace(old, new)
    io.open(path, 'w', encoding='utf-8', newline='').write(s)
    print(f'patched {path}')

base = r'D:\Dev\mila-growth\milatech-sites-cite'
cite_anchor = '<a href="https://cite.milatech.tech/">Citation generator</a>'
fmt_link = '<a href="https://format.milatech.tech/">Code formatter</a>'
patch(base + r'\tools-site\src\gen_head.py', cite_anchor, cite_anchor + fmt_link)
patch(base + r'\invoice\src\build.mjs', cite_anchor, cite_anchor + fmt_link)
patch(base + r'\image\src\build.mjs',
      "CITE = 'https://cite.milatech.tech';",
      "CITE = 'https://cite.milatech.tech', FORMAT = 'https://format.milatech.tech';")
patch(base + r'\image\src\build.mjs',
      '<a href="\' + CITE + \'">Citation Generator</a>',
      '<a href="\' + CITE + \'">Citation Generator</a><a href="\' + FORMAT + \'">Code Formatter</a>')
print('ALL PATCHED')
