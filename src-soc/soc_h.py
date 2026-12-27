# -*- coding: utf-8 -*-
"""Helpers for chapter files. See GUIDE.md."""
def T(cap, head, rows): return {'tbl': {'cap': cap, 'head': head, 'rows': rows}}
def H(h): return {'h': h}
def CA(label, txt): return {'ca': '<b>%s:</b> %s' % (label, txt)}
def A(txt): return {'alert': txt}
def F(name, cap, pg, sq=False): return {'fig': {'img': 'img/gs1soc-%s.jpg' % name, 'cap': cap, 'pg': pg, 'sq': sq}}
def MN(word, title, hook, letters, after): return {'type': 'mnemonic', 'word': word, 'title': title + ' (own memory aid)', 'hook': hook, 'note': hook, 'letters': letters, 'after': after}

