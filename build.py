#!/usr/bin/env python3
"""Собирает src/ в один index.html в корне — его и отдаёт GitHub Pages.

Запуск:  python3 build.py
"""
import pathlib, re

root = pathlib.Path(__file__).parent
src = root / "src"
html = (src / "index.html").read_text(encoding="utf-8")

def css(m):
    return "<style>\n" + (src / m.group(1)).read_text(encoding="utf-8") + "</style>"

def js(m):
    code = (src / m.group(1)).read_text(encoding="utf-8").replace("</script", "<\\/script")
    return "<script>\n" + code + "\n</script>"

html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', css, html)
html = re.sub(r'<script src="([^"]+)"></script>', js, html)
(root / "index.html").write_text(html, encoding="utf-8")
print("index.html:", round(len(html.encode()) / 1024), "КБ")
