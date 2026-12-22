(function () {
  try {
    var saved = localStorage.getItem('aky-theme');
    if (saved === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  } catch (e) {}
  try {
    var t1Seen = sessionStorage.getItem('aky-t1-seen') === '1';
    var rm = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (t1Seen || rm) document.documentElement.classList.add('aky-t1-skip');
  } catch (e) {}
})();
