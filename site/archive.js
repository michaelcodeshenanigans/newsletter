(() => {
  const storageKey = 'aiops-saved';
  const normalize = (text) => text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  const readArray = (json) => {
    try {
      const value = JSON.parse(json);
      return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];
    } catch {
      return [];
    }
  };

  function init() {
    const root = document.querySelector('[data-archive]');
    if (!root) return;
    const find = (name) => root.querySelector(`[data-archive-${name}]`);
    const controls = find('controls');
    if (!controls) return;
    const query = find('query');
    const company = find('company');
    const topic = find('topic');
    const savedView = find('saved');
    const clear = find('clear');
    const empty = find('empty');
    const count = find('count');
    const notice = find('notice');
    const issues = [...root.querySelectorAll('[data-archive-issue]')];
    const trends = [...root.querySelectorAll('[data-trend]')];
    const cards = [...root.querySelectorAll('[data-story]')].map((node) => ({
      node,
      key: node.dataset.story,
      search: normalize(node.dataset.search ?? ''),
      companies: readArray(node.dataset.companies),
      topics: readArray(node.dataset.topics),
      save: node.querySelector('[data-save]'),
      issue: node.closest('[data-archive-issue]'),
    }));
    const keys = new Set(cards.map(({ key }) => key));
    let saved = new Set();
    let onlySaved = false;
    let storageFailed = false;

    function unavailable() {
      storageFailed = true;
      notice.hidden = false;
      notice.textContent = 'Bookmark storage is unavailable. Changes are kept on this page only.';
    }

    function syncSaved() {
      if (storageFailed) return;
      try { saved = new Set(readArray(window.localStorage.getItem(storageKey))); }
      catch { unavailable(); }
    }

    function render() {
      const terms = normalize(query.value).trim().split(/\s+/u).filter(Boolean);
      const filtered = Boolean(terms.length || company.value || topic.value);
      const active = filtered || onlySaved;
      const visibleIssues = new Set();
      let matches = 0;
      root.classList.toggle('ao-results', active);
      for (const card of cards) {
        const bookmarked = saved.has(card.key);
        const visible = (!onlySaved || bookmarked)
          && terms.every((term) => card.search.includes(term))
          && (!company.value || card.companies.includes(company.value))
          && (!topic.value || card.topics.includes(topic.value));
        card.node.hidden = !visible;
        if (visible) {
          matches++;
          visibleIssues.add(card.issue);
        }
        if (card.save) {
          card.save.hidden = false;
          card.save.setAttribute('aria-pressed', String(bookmarked));
        }
      }
      for (const issue of issues) issue.hidden = active && !visibleIssues.has(issue);
      for (const trend of trends) trend.setAttribute('aria-pressed', String(trend.dataset.trend === topic.value));
      savedView.setAttribute('aria-pressed', String(onlySaved));
      clear.hidden = !filtered;
      count.hidden = !active;
      count.textContent = active ? `${matches} ${onlySaved ? 'saved ' : ''}${matches === 1 ? 'article' : 'articles'}` : '';
      empty.hidden = !active || matches > 0;
      empty.textContent = onlySaved && !filtered ? 'No saved articles yet. Use the bookmark beside an article to save it.'
        : 'No articles match. Try a different search or clear the filters.';
    }

    root.addEventListener('input', (event) => { if (event.target === query) render(); });
    root.addEventListener('change', (event) => { if (event.target === company || event.target === topic) render(); });
    root.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      const bookmark = button.closest('[data-save]');
      const trend = button.closest('[data-trend]');
      if (bookmark && keys.has(bookmark.dataset.save)) {
        const { save: key } = bookmark.dataset;
        syncSaved();
        if (!saved.delete(key)) saved.add(key);
        if (!storageFailed) {
          try { window.localStorage.setItem(storageKey, JSON.stringify([...saved])); }
          catch { unavailable(); }
        }
        if (onlySaved && !saved.has(key)) savedView.focus();
      } else if (button.closest('[data-archive-saved]')) {
        onlySaved = !onlySaved;
      } else if (button.closest('[data-archive-clear]')) {
        query.value = company.value = topic.value = '';
        query.focus();
      } else if (trend) {
        topic.value = topic.value === trend.dataset.trend ? '' : trend.dataset.trend;
        topic.focus();
      } else return;
      render();
    });
    window.addEventListener('storage', (event) => {
      if (storageFailed || (event.key !== storageKey && event.key !== null)) return;
      saved = new Set(readArray(event.newValue));
      render();
    });
    window.addEventListener('pageshow', () => { syncSaved(); render(); });
    for (const trend of trends) trend.disabled = false;
    syncSaved();
    render();
    controls.hidden = false;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
