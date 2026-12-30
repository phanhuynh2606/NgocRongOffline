"""Refresh the static reference with python docs/gen_data.py from a source checkout."""
from pathlib import Path
import json
import re

DOCS = Path(__file__).resolve().parent
SOURCE = DOCS.parent / 'smali_c21' / 'x'


def read(name):
    return (SOURCE / (name + '.smali')).read_text(encoding='utf-8')


def rows(name):
    """Read const-string registers in the order used by each filled-new-array."""
    registers = {}
    for line in read(name).splitlines():
        value = re.search(r'const-string v(\d+), (".*")', line)
        if value:
            registers[int(value[1])] = json.loads(value[2].replace("\\'", "'"))
        elif 'filled-new-array' in line:
            first, last = map(int, re.findall(r'v(\d+)', line))
            order = range(first, last + 1) if '/range' in line else (first, last)
            if registers[first] != 'id':
                yield [registers[index] for index in order]


sources = re.findall(r'sget-object v1, Lx/(\w+);', read('xjin'))
items = []
costumes = set()
for source in sources:
    for i, kind, gender, name, description, *_ in rows(source):
        item = [int(i), name, int(kind), int(gender)]
        if kind == '5':
            costumes.add(int(i))
            item.append(description)
        items.append(item)
options = [[int(i), name] for i, name in rows('xo1s')]
maps = [[int(i), name] for i, name, *_ in rows('xvqx')]

# Keep separate shop variants of a costume, including time-limited effects.
shop = []
for line in re.findall(r'const-string v1, "(.*)"', read('x3cl')):
    _, tab, i, *_, count, effects = line.split(r'\u0002')
    if int(i) in costumes and effects:
        pairs = [list(map(int, pair.split('/'))) for pair in effects.split(r'\u0001')]
        assert len(pairs) == int(count) and all(o in dict(options) for o, p in pairs)
        shop.append([int(i), int(tab), pairs])

for group in (items, options, maps):
    group.sort()
    assert len(group) == len({row[0] for row in group})
assert len(items) == sum(read(f).count('aput-object') for f in sources)
assert len(options) == read('xo1s').count('aput-object')
assert len(maps) == read('xvqx').count('aput-object')
assert {0, 2, 444, 448, 932, 1044, 1280, 1419, 1429, 1795} <= {i[0] for i in items}
assert {8, 95, 101, 102, 104, 107, 250} <= dict(options).keys()
assert {5, 21, 22, 23, 52, 179} <= dict(maps).keys()
assert {(448, 104, 50), (526, 8, 1), (527, 8, 2), (528, 8, 3), (549, 8, 4)} <= {
    (i, o, p) for i, _, effects in shop for o, p in effects}

datasets = dict(items=items, options=options, maps=maps, shop=shop)
fields = []
for key, group in datasets.items():
    print(key, len(group))
    data = ',\n'.join(json.dumps(row, ensure_ascii=False, separators=(',', ':')) for row in group)
    fields.append(f'"{key}":[\n{data}\n]')
output = DOCS / 'data' / 'game.js'
output.parent.mkdir(exist_ok=True)
output.write_text('const game = {\n' + ',\n'.join(fields) + '\n};\n', encoding='utf-8')
