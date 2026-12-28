const STORAGE_KEY = 'animtech-theme';

export const themeScript = `(() => {
  const saved = localStorage.getItem('${STORAGE_KEY}');
  const dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.classList.toggle('dark', dark);
})();`;

export function toggleTheme(): void {
  const dark = document.documentElement.classList.toggle('dark');
  localStorage.setItem(STORAGE_KEY, dark ? 'dark' : 'light');
}
