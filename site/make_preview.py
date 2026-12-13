"""Copy _site to preview/ with relative links, so it opens straight from disk (file://)."""
import os, re, shutil, sys
src, dst = "_site", "preview"
shutil.rmtree(dst, ignore_errors=True); shutil.copytree(src, dst)
for root, _, files in os.walk(dst):
    for f in files:
        if not f.endswith(".html"): continue
        p = os.path.join(root, f)
        depth = os.path.relpath(p, dst).count(os.sep)
        up = "../" * depth or "./"
        s = open(p, encoding="utf-8").read()
        def fix(m):
            attr, url = m.group(1), m.group(2)
            path, sep, frag = url.partition("#")
            path = path.lstrip("/")
            if path == "" or path.endswith("/"): path += "index.html"
            return f'{attr}="{up}{path}{sep}{frag}"'
        s = re.sub(r'(href|src)="(/[^"/][^"]*|/)"', fix, s)
        open(p, "w", encoding="utf-8").write(s)
print("preview written")
