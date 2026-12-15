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
fmt_link = '<a href="https://format.milatech.tech/">Code formatter</a>'
audio_link = '<a href="https://audio.milatech.tech/">Audio cutter</a>'
patch(base + r'\tools-site\src\gen_head.py', fmt_link, fmt_link + audio_link)
patch(base + r'\invoice\src\build.mjs', fmt_link, fmt_link + audio_link)
patch(base + r'\image\src\build.mjs',
      "FORMAT = 'https://format.milatech.tech';",
      "FORMAT = 'https://format.milatech.tech', AUDIO = 'https://audio.milatech.tech';")
patch(base + r'\image\src\build.mjs',
      '<a href="\' + FORMAT + \'">Code Formatter</a>',
      '<a href="\' + FORMAT + \'">Code Formatter</a><a href="\' + AUDIO + \'">Audio Cutter</a>')
print('ALL PATCHED')
