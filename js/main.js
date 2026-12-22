/**
 * DIMART - Interacciones del sitio
 * - Menú móvil
 * - Reveal al hacer scroll
 * - Formulario de contacto (mailto)
 */
(function () {
  // --- Menú móvil ---
  const menuBtn = document.getElementById('mobile-menu-btn');
  const mobileNav = document.getElementById('mobile-nav');
  const menuIcon = document.getElementById('mobile-menu-icon');

  function setMenu(open) {
    if (!menuBtn || !mobileNav) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    mobileNav.classList.toggle('is-open', open);
    if (menuIcon) menuIcon.textContent = open ? 'close' : 'menu';
  }

  if (menuBtn && mobileNav) {
    menuBtn.addEventListener('click', function () {
      const isOpen = menuBtn.getAttribute('aria-expanded') === 'true';
      setMenu(!isOpen);
    });

    mobileNav.querySelectorAll('a[href^="#"]').forEach(function (link) {
      link.addEventListener('click', function () {
        setMenu(false);
      });
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth >= 1024) setMenu(false);
    });
  }

  // --- Reveal al hacer scroll (ligero) ---
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const items = document.querySelectorAll('.reveal');

  if (items.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
    } else {
      const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

      items.forEach(function (el) { observer.observe(el); });
    }
  }

  // --- Formulario de contacto (sin backend: abre correo) ---
  const form = document.getElementById('contact-form');
  const feedback = document.getElementById('form-feedback');

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      const nombre = (document.getElementById('nombre').value || '').trim();
      const correo = (document.getElementById('correo').value || '').trim();
      const telefono = (document.getElementById('telefono').value || '').trim();
      const servicio = (document.getElementById('servicio').value || '').trim();
      const mensaje = (document.getElementById('mensaje').value || '').trim();

      const subject = encodeURIComponent('Solicitud de información - DIMART');
      const body = encodeURIComponent(
        'Nombre: ' + nombre + '\n' +
        'Correo: ' + correo + '\n' +
        'Teléfono: ' + telefono + '\n' +
        'Servicio de interés: ' + servicio + '\n\n' +
        'Mensaje:\n' + mensaje
      );

      const mailto = 'mailto:contacto@dimart.mx?subject=' + subject + '&body=' + body;
      window.location.href = mailto;

      if (feedback) {
        feedback.textContent = 'Se abrió tu correo para enviar la solicitud. Si no se abrió, escríbenos por WhatsApp o a contacto@dimart.mx.';
        feedback.classList.remove('hidden');
      }

      form.reset();
    });
  }
})();
