import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
def load():
    full = json.load(open(os.path.join(HERE, 'gs4_full.json'), encoding='utf8'))
    tn = json.load(open(os.path.join(HERE, 'teacher_notes.json'), encoding='utf8'))['notes']
    chs = {c['id']: c for p in full['parts'] for c in p['chapters']}
    for n in tn:
        c = chs[n['chapter']]; notes = c['notes']
        strip = lambda t: re.sub(r'<[^>]+>', '', t if isinstance(t, str) else '')
        pos = None
        for i, it in enumerate(notes):
            if isinstance(it, dict) and 'h' in it and n['after'].lower() in strip(it['h']).lower():
                pos = i
        if pos is None:
            raise SystemExit('teacher note anchor not found: %r (chapter %s)' % (n['after'], n['chapter']))
        j = pos + 1
        while j < len(notes) and not (isinstance(notes[j], dict) and 'h' in notes[j]): j += 1
        body = list(n['body']) + (['(Source: %s)' % n['src']] if n.get('src') else [])
        notes.insert(j, {'call': {'kind': n.get('kind', 'teacher'), 'tag': n.get('tag', 'Teacher stressed'), 'body': body}})
    return full
