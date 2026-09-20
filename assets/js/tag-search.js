(() => {
  'use strict';
  const entries = Array.from(document.querySelectorAll('#search-results > li')).map(element => ({
    element,
    category: element.dataset.category,
    tags: JSON.parse(element.dataset.tags) || []
  }));
  const category = document.getElementById('category-filter');
  const options = document.getElementById('tag-options');
  const clear = document.getElementById('clear-filters');
  const selected = new Set();
  const tags = [...new Set(entries.flatMap(entry => entry.tags))].sort((a, b) => a.localeCompare(b, 'ja'));
  const buttons = new Map();

  // Keep unknown URL tags visible so shared links never silently broaden a search.
  function addTag(tag) {
    if (buttons.has(tag)) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.addEventListener('click', () => {
      if (selected.has(tag)) selected.delete(tag);
      else selected.add(tag);
      update(true);
    });
    buttons.set(tag, button);
    options.append(button);
  }
  tags.forEach(addTag);

  function update(push) {
    let count = 0;
    for (const entry of entries) {
      const matches = (!category.value || entry.category === category.value) &&
        [...selected].every(tag => entry.tags.includes(tag));
      entry.element.hidden = !matches;
      if (matches) count++;
    }
    for (const [tag, button] of buttons) {
      const countForTag = entries.filter(entry => (!category.value || entry.category === category.value) &&
        entry.tags.includes(tag) && [...selected].every(value => entry.tags.includes(value))).length;
      button.textContent = `${tag} (${countForTag})`;
      button.setAttribute('aria-pressed', String(selected.has(tag)));
    }
    document.getElementById('search-status').textContent = `${entries.length}件中 ${count}件`;
    document.getElementById('no-results').hidden = count !== 0;
    document.getElementById('active-filters').textContent = selected.size
      ? `選択中：${[...selected].join(' × ')}（タグをもう一度押すと解除）` : 'タグの指定なし';
    clear.disabled = !selected.size && !category.value;
    if (push) {
      const url = new URL(window.location.href);
      url.search = '';
      if (category.value) url.searchParams.set('category', category.value);
      selected.forEach(tag => url.searchParams.append('tag', tag));
      if (url.href !== window.location.href) history.pushState(null, '', url);
    }
  }

  function readURL() {
    const params = new URLSearchParams(window.location.search);
    const categoryValue = params.get('category') || '';
    // Unknown categories remain explicit and produce no matches.
    if (categoryValue && !Array.from(category.options).some(option => option.value === categoryValue)) {
      const option = document.createElement('option');
      option.value = categoryValue;
      option.textContent = `不明な分野：${categoryValue}`;
      category.append(option);
    }
    category.value = categoryValue;
    selected.clear();
    params.getAll('tag').filter(Boolean).forEach(tag => { selected.add(tag); addTag(tag); });
    update(false);
  }
  category.addEventListener('change', () => update(true));
  clear.addEventListener('click', () => { selected.clear(); category.value = ''; update(true); });
  window.addEventListener('popstate', readURL);
  readURL();
  document.getElementById('search-controls').hidden = false;
})();
