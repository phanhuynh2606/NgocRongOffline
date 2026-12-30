const $ = selector => document.querySelector(selector);
const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#${name}"/></svg>`;
const format = n => n.toLocaleString('vi-VN');
const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('đ', 'd');
const escapeText = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const planets = ['Trái Đất', 'Namếc', 'Xayda', 'Chung'];
const kinds = {
  0: 'Áo', 1: 'Quần', 2: 'Găng', 3: 'Giày', 4: 'Rada', 5: 'Cải trang', 6: 'Đậu thần',
  7: 'Sách', 9: 'Vàng', 10: 'Ngọc', 12: 'Ngọc Rồng', 13: 'Bùa', 14: 'Đá',
  17: 'Đai lưng', 22: 'Vệ tinh', 23: 'Thú cưỡi', 24: 'Thú cưỡi VIP', 25: 'Sách / gói',
  28: 'Cờ', 30: 'Sao pha lê', 32: 'Giáp tập luyện', 34: 'Hồng ngọc', 37: 'Sách kỹ năng'
};
const popular = new Map([
  [101, 'TNSM %'], [95, 'Hút máu'], [104, 'Hút máu quái'], [8, 'Hút HP/KI'],
  [107, 'Số lỗ sao'], [102, 'Sao đã ép'], [250, 'Kilis']
]);
const items = new Map(game.items.map(item => [item[0], item]));
const options = new Map(game.options);
const query = $('#query'), kind = $('#kind'), planet = $('#planet');
const catalog = $('#catalog'), builder = $('#builder'), dialog = $('dialog');
const itemId = $('#itemId'), qty = $('#qty'), ops = $('#ops'), params = $('#params');
const preview = $('#preview'), notice = $('#notice');
const perPage = 25;
let view, results, page, timer;

$('#nItems').textContent = format(items.size);
$('#nOptions').textContent = format(options.size);
$('#nMaps').textContent = format(game.maps.length);
for (const id of [...new Set(game.items.map(item => item[2]))].sort((a,b) => a-b)) {
  kind.add(new Option(kinds[id] ? `${kinds[id]} (${id})` : `Loại ${id}`, id));
}
planets.forEach((name, id) => planet.add(new Option(name, id)));

function costumeName([, name, , , description]) {
  return name === 'Cải trang' && description ? description.replace(/^Cải trang thành /i, '') : name;
}

const shop = game.shop.map(([id, tab, pairs]) => {
  const effects = pairs.map(([op, value]) => {
    const text = options.get(op).replaceAll('#', value);
    return `${text} (${op}:${value})`;
  });
  return [id, costumeName(items.get(id)), tab, effects.join(' · '), pairs.some(([op]) => [8,95,104].includes(op))];
});
const tables = {
  '#vat-pham': {
    title: 'vật phẩm', headings: ['ID', 'Tên vật phẩm', 'Loại', 'Hành tinh', 'Thao tác'],
    data: game.items, search: item => item[1] + ' ' + (item[4] || '')
  },
  '#option': {
    title: 'option', headings: ['ID', 'Hiệu ứng', 'Thao tác'],
    data: [...popular.keys()].map(id => [id, options.get(id)]).concat(game.options.filter(([id]) => !popular.has(id))),
    search: ([id, text]) => text + ' ' + (popular.get(id) || '') + (id === 8 ? ' hút máu' : ''),
    help: 'Option phổ biến xếp đầu. Dấu # là giá trị tham số. Chọn + để thêm ID rồi nhập tham số theo cùng thứ tự.'
  },
  '#cai-trang': {
    title: 'cải trang', headings: ['ID', 'Cải trang và hiệu ứng trong shop', 'Thao tác'],
    data: shop.sort((a,b) => b[4]-a[4] || a[0]-b[0]),
    search: ([, name, , effects, drain]) => name + ' ' + effects + (drain ? ' hút máu' : ''),
    help: 'Các mẫu hút máu xếp đầu. Mỗi dòng là một phiên bản trong shop. Lệnh it lấy theo ID, có thể tự kèm option shop. Không cần nhập lại hiệu ứng mặc định.'
  },
  '#ban-do': {
    title: 'bản đồ', headings: ['ID', 'Tên bản đồ', 'Lệnh chat'],
    data: game.maps, search: ([, name]) => name,
    help: 'Bấm lệnh để sao chép. Một số bản đồ cùng tên có ID khác nhau. Bản đồ nhiệm vụ có thể yêu cầu điều kiện vào.'
  }
};
for (const table of Object.values(tables)) {
  table.index = table.data.map(row => fold(table.search(row)));
}

function lookup() {
  const table = tables[view];
  const term = fold(query.value.trim()).replace(view === '#ban-do' ? /^m(?=\d+$)/ : /^#/, '');
  const numeric = /^\d+$/.test(term);
  results = table.data.filter(([id, , type, gender], i) =>
    (!kind.value || type === +kind.value) && (!planet.value || gender === +planet.value) &&
    (numeric ? id === Number(term) : table.index[i].includes(term)));
  page = 0;
  render();
}

function resetFilters() {
  query.value = kind.value = planet.value = '';
  lookup();
}

function navigate() {
  const hash = location.hash;
  view = Object.hasOwn(tables, hash) || ['#lenh-chat', '#huong-dan'].includes(hash) ? hash : '#vat-pham';
  const table = tables[view];
  catalog.hidden = !table;
  $('#commands').hidden = view !== '#lenh-chat';
  $('#guides').hidden = view !== '#huong-dan';
  document.querySelectorAll('nav a').forEach(link => {
    if (link.hash === view || (link.id === 'lookup' && table)) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (table) {
    kind.hidden = planet.hidden = view !== '#vat-pham';
    query.placeholder = 'Tìm theo ID hoặc tên ' + table.title + '…';
    $('#head').innerHTML = '<tr>' + table.headings.map(label => `<th scope="col">${label}</th>`).join('') + '</tr>';
    $('#context').hidden = !table.help;
    $('#context').textContent = table.help || '';
    resetFilters();
  }
  window.scrollTo(0, 0);
}

function sprite(id, type) {
  const offset = [0,1,2,2,1,3][id] ?? ({0:2,1:4,2:5,3:6,4:7,6:8,7:9,25:9,30:10,37:9})[type] ?? 11;
  const color = [0,3,1,2,4,0,6,3,1,2,4,6,0,4][id] ?? id % 7;
  if (type === 12) return '<img class="sprite" src="assets/orb.png" alt="">';
  return `<span class="sprite" style="background-position:-${offset * 28}px -${color * 28}px"></span>`;
}

function row(data) {
  const [id, name] = data;
  const label = name ? escapeText(name) : '<em>Chưa có tên</em>';
  const first = `<td><button class="id" data-copy="${id}" title="Sao chép ID ${id}">${id}</button></td>`;
  if (view === '#ban-do') {
    return first + `<td>${label}</td><td><button data-copy="m${id}">m${id}${icon('copy')}</button></td>`;
  }
  let cells;
  if (view === '#vat-pham') {
    const [, , type, gender, description] = data;
    const desc = description && description !== name ? `<small>${escapeText(description)}</small>` : '';
    const typeName = kinds[type] || 'Loại ' + type;
    const planetName = `<span class="p${gender}">${planets[gender]}</span>`;
    cells = `<td><div class="item">${sprite(id,type)}<div>${label}${desc}<small class="mobile">${typeName} ${planetName}</small></div></div></td>
      <td class="type" title="Loại ${type}">${typeName}</td><td class="planet">${planetName}</td>`;
  } else if (view === '#option') {
    cells = `<td>${label}${popular.has(id) ? ` <span class="tag">${popular.get(id)}</span>` : ''}</td>`;
  } else {
    const [, , tab, effects, drain] = data;
    cells = `<td>${label} <small class="tab-id">Tab ${tab}</small>${drain ? ' <span class="tag">Hút máu</span>' : ''}
      <small>${escapeText(effects)}</small></td>`;
  }
  const target = view === '#option' ? 'option' : 'vật phẩm';
  return first + cells + `<td><button data-copy="${id}" title="Sao chép ID ${id}" aria-label="Sao chép ID ${id}">${icon('copy')}</button>
    <button data-add="${id}" title="Thêm ${target} ${id} vào lệnh" aria-label="Thêm ${target} ${id} vào lệnh">${icon('add')}</button></td>`;
}

function render() {
  const start = page * perPage, end = Math.min(start + perPage, results.length);
  $('#rows').innerHTML = results.slice(start, end).map(data => `<tr>${row(data)}</tr>`).join('');
  $('#empty').hidden = results.length !== 0;
  $('#count').textContent = `${results.length ? format(start+1) + '–' + format(end) + ' / ' : ''}${format(results.length)} kết quả`;
  $('#page').textContent = `${page+1} / ${Math.max(1, Math.ceil(results.length / perPage))}`;
  $('#prev').disabled = page === 0;
  $('#more').disabled = end === results.length;
}

function turn(step) {
  page += step;
  render();
  catalog.scrollIntoView({block: 'start'});
  query.focus({preventScroll: true});
}
$('#prev').onclick = () => turn(-1);
$('#more').onclick = () => turn(1);
$('#clear').onclick = resetFilters;
query.oninput = kind.onchange = planet.onchange = lookup;
document.addEventListener('keydown', e => {
  if (e.key === '/' && !dialog.open && !catalog.hidden && !e.target.matches('input,select')) {
    e.preventDefault();
    query.focus();
  }
});

function tell(message) {
  clearTimeout(timer);
  notice.textContent = message;
  notice.hidden = false;
  timer = setTimeout(() => notice.hidden = true, 2300);
}

async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    const input = document.createElement('textarea');
    input.value = value;
    input.style.position = 'fixed';
    (dialog.open ? dialog : document.body).append(input);
    input.select();
    try {
      if (!document.execCommand('copy')) throw new Error();
    } catch {
      window.prompt('Sao chép thủ công', value);
      return;
    } finally {
      input.remove();
    }
  }
  tell('Đã sao chép ' + value);
}

function parts(field) {
  return field.value.trim() ? field.value.split(',').map(n => n.trim()) : [];
}

function updateCommand() {
  const id = itemId.value.trim(), quantity = qty.value.trim();
  const ids = parts(ops), values = parts(params);
  let error = '';
  if (!/^\d+$/.test(id) || !items.has(+id)) error = 'Nhập ID vật phẩm có trong bảng.';
  else if ((+id >= 293 && +id <= 299) || +id === 596 || +id === 597) error = 'Gói đậu trong shop không thể lấy trực tiếp. Hãy chọn từng loại đậu thần.';
  else if (!/^\d+$/.test(quantity) || +quantity < 1) error = 'Số lượng phải là số nguyên dương.';
  else if (ids.some(n => !/^\d+$/.test(n) || !options.has(+n))) error = 'Kiểm tra ID option và dấu phẩy.';
  else if (ids.length !== values.length) error = 'Nhập một tham số cho mỗi ID option.';
  else if (values.some(n => !/^-?\d+$/.test(n) || +n < -2147483648 || +n > 2147483647)) error = 'Tham số phải là số nguyên 32 bit.';

  // AdminMenu skips negative option IDs. Quantity must occupy the fourth argument.
  let cmd = 'it ' + Number(id);
  if (ids.length) cmd += ` ${ids.join(',')} ${values.join(',')} ${+quantity}`;
  else if (+quantity > 1) cmd += ' -1 0 ' + Number(quantity);
  preview.value = error || cmd;
  preview.classList.toggle('error', !!error);
  $('#submit').disabled = !!error;
  $('#short').textContent = error ? 'Chỉnh lệnh' : cmd;
}

document.addEventListener('click', e => {
  const button = e.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-copy')) copy(button.dataset.copy || button.textContent);
  if (button.hasAttribute('data-add')) {
    const id = button.dataset.add;
    if (view === '#option') {
      const ids = parts(ops);
      if (ids.includes(id)) return tell('Đã có option ' + id);
      const next = [...ids, id].join(',');
      if (next.length > ops.maxLength) return tell('Đã hết chỗ nhập ID option.');
      ops.value = next;
      tell('Đã thêm option ' + id + ' · Nhập tham số tương ứng');
    } else {
      itemId.value = id;
      tell('Đã chọn ' + (costumeName(items.get(+id)) || 'ID ' + id));
    }
    updateCommand();
  }
});
builder.oninput = updateCommand;
$('#resetForm').onclick = () => {
  builder.reset();
  updateCommand();
};
builder.onsubmit = e => {
  e.preventDefault();
  if (!$('#submit').disabled) copy(preview.value);
};
$('#openBuilder').onclick = () => {
  dialog.append(builder, notice);
  dialog.showModal();
};
$('#dismiss').onclick = () => dialog.close();
dialog.onclose = () => {
  $('aside').append(builder);
  document.body.append(notice);
};
$('#theme').onclick = () => {
  const light = document.body.classList.toggle('light');
  $('#theme use').setAttribute('href', light ? '#moon' : '#sun');
};
window.addEventListener('hashchange', navigate);
navigate();
updateCommand();
