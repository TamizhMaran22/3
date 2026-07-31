// js/script.js
// Small shared UI helpers used across every page.

document.addEventListener('DOMContentLoaded', () => {
  // Highlight the current page in the nav bar
  const current = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a[data-page]').forEach(link => {
    if (link.getAttribute('data-page') === current) {
      link.classList.add('active');
    }
  });
});

