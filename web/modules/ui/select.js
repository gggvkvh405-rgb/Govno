'use strict';

window.byazenModules.createUiSelect = function createUiSelect(mw) {
  function closeSelectMenu() {
    if (mw.openSelectMenu) mw.openSelectMenu.remove();
    if (mw.openSelectTrigger) {
      mw.openSelectTrigger.classList.remove('is-open');
      mw.openSelectTrigger.setAttribute('aria-expanded', 'false');
    }
    mw.openSelectMenu = null;
    mw.openSelectTrigger = null;
  }

  function syncThemedSelect(select) {
    const trigger = select.__themedTrigger;
    if (!trigger) return;
    const label = trigger.querySelector('.themed-select-label');
    if (!label) return;
    const option = select.options[select.selectedIndex];
    label.textContent = option ? option.textContent : '';
    if (select.dataset.setting === 'coverShape' && option) label.prepend(coverShapeSample(option.value));
    trigger.title = option ? option.textContent : '';
  }

  function coverShapeSample(shape) {
    const sample = document.createElement('span');
    sample.className = 'cover-shape-demo shape-demo-' + shape;
    sample.setAttribute('aria-hidden', 'true');
    return sample;
  }

  function openThemedSelect(select, trigger) {
    if (mw.openSelectTrigger === trigger) { closeSelectMenu(); return; }
    closeSelectMenu();
    const menu = document.createElement('div');
    menu.className = 'themed-select-menu';
    menu.setAttribute('role', 'listbox');
    const shapes = select.dataset.setting === 'coverShape';
    if (shapes) menu.classList.add('cover-shape-menu');
    Array.from(select.options).forEach((option) => {
      if(option.disabled)return;
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'themed-select-option' + (option.selected ? ' is-selected' : '');
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', option.selected ? 'true' : 'false');
      item.textContent = option.textContent;
      if(select.dataset.setting==='themePreset'){
        const colors=mw.app.allThemePresets()[option.value]?.colors||{};
        const sample=document.createElement('span');
        sample.className='palette-dots';
        for(const color of [colors.bg || colors.background || '#090910',colors.accent || '#def5cb',colors.text || '#ffffff']){
          const dot=document.createElement('i');dot.style.backgroundColor=color;sample.append(dot);
        }
        item.prepend(sample);
      }
      if (shapes) item.prepend(coverShapeSample(option.value));
      item.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        closeSelectMenu();
        trigger.focus();
        if (select.id!=='sound-output' && select.value === option.value && select.dataset.setting !== 'themePreset') return;
        select.value = option.value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      });
      menu.appendChild(item);
    });
    document.body.appendChild(menu);
    const rect = trigger.getBoundingClientRect();
    const width = Math.max(rect.width, 150);
    menu.style.minWidth = width + 'px';
    menu.style.left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)) + 'px';
    const height = menu.offsetHeight;
    let top = rect.bottom + 6;
    if (top + height > window.innerHeight - 8) top = Math.max(8, rect.top - height - 6);
    menu.style.top = top + 'px';
    mw.openSelectMenu = menu;
    mw.openSelectTrigger = trigger;
    trigger.classList.add('is-open');
    trigger.setAttribute('aria-expanded', 'true');
    const selected = menu.querySelector('.is-selected');
    if (selected && typeof selected.scrollIntoView === 'function') selected.scrollIntoView({ block: 'nearest' });
  }

  function enhanceSelects(root) {
    mw.$$('select.select', root || document).forEach((select) => {
      if (select.dataset.themedSelect === '1') return;
      select.dataset.themedSelect = '1';
      select.classList.add('select-native');
      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'select themed-select';
      trigger.setAttribute('aria-haspopup', 'listbox');
      trigger.setAttribute('aria-expanded', 'false');
      const label = document.createElement('span');
      label.className = 'themed-select-label';
      trigger.appendChild(label);
      select.insertAdjacentElement('afterend', trigger);
      select.__themedTrigger = trigger;
      syncThemedSelect(select);
      select.addEventListener('change', () => syncThemedSelect(select));
      trigger.addEventListener('click', (event) => {
        event.preventDefault();
        event.stopPropagation();
        openThemedSelect(select, trigger);
      });
    });
  }

  return { closeSelectMenu, syncThemedSelect, enhanceSelects };
};
