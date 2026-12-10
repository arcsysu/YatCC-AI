import { $ } from './dom.js';
import { icon } from './icons.js';

let toastTimer = null;

export function toast(message) {
  $('#toast').textContent = message;
  $('#toast').classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 3300);
}
export function modal(title, body, actions = []) {
  $('#modal-title').textContent = title;
  $('#modal-body').innerHTML = body;
  $('#modal-actions').replaceChildren();
  actions.forEach((a) => {
    const b = document.createElement('button');
    b.className = 'button ' + (a.primary ? 'primary' : 'subtle');
    b.textContent = a.label;
    b.onclick = () => a.action();
    $('#modal-actions').append(b);
  });
  $('#modal').showModal();
}
export function download(content, name, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('已生成 ' + name);
}
export function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $('#theme').innerHTML = icon(theme === 'dark' ? 'sun' : 'moon');
  $('#theme').setAttribute('aria-label', theme === 'dark' ? '切换浅色主题' : '切换深色主题');
  try {
    localStorage.setItem('yatcc-theme', theme);
  } catch {}
}
