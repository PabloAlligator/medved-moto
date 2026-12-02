import { sitePath, staticPage } from './paths.js';
'use strict';

(() => {
  const initHeader = (header) => {
    if (!header) return;

    const menuToggle = header.querySelector('[data-header-menu-toggle]');
    const mobileMenu = header.querySelector('[data-header-mobile-menu]');
    const catalogToggle = header.querySelector('[data-catalog-toggle]');
    const catalogItem = catalogToggle?.closest('.site-header__nav-item--catalog');
    const mobileCatalogToggle = header.querySelector('[data-mobile-catalog-toggle]');
    const mobileCatalog = header.querySelector('[data-mobile-catalog]');
    const equipmentToggle = header.querySelector('[data-equipment-toggle]');
    const equipmentItem = equipmentToggle?.closest('.site-header__nav-item');
    const equipmentMenu = header.querySelector('[data-equipment-menu]');
    const mobileEquipmentToggle = header.querySelector('[data-mobile-equipment-toggle]');
    const mobileEquipment = header.querySelector('[data-mobile-equipment]');
    const searchToggles = [...header.querySelectorAll('[data-header-search-toggle]')];
    const menuClose = header.querySelector('[data-header-menu-close]');
    const bar = header.querySelector('.site-header__bar');
    const main = document.querySelector('main');
    let mainWasInert = false;
    const footer = document.querySelector('.site-footer');
    let footerWasInert = false;
    let searchReturnFocus = null;
    const searchPanel = header.querySelector('[data-header-search]');
    const searchClose = header.querySelector('[data-header-search-close]');
    const searchInput = searchPanel?.querySelector('input[type="search"]');
    const homeLinks = header.querySelectorAll('[data-nav-home]');
    const motorcycleLink = header.querySelector('[data-nav-motorcycles]');

    const isHomePage = staticPage === 'home';
    const isModelPage = staticPage === 'exclusive';

    const catalogMenu = header.querySelector('[data-catalog-menu]');
    const searchForm = header.querySelector('.site-header__search-form');
    const desktop = matchMedia('(min-width: 1081px) and (hover: hover)');
    const setPanel = (panel, open) => { if (panel) { panel.inert = !open; panel.setAttribute('aria-hidden', String(!open)); } };
    function updateActive() {
      const inCatalog = staticPage === 'catalog';
      homeLinks.forEach(link => { link.classList.toggle('is-active', isHomePage && !inCatalog); if (isHomePage && !inCatalog) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current'); });
      motorcycleLink?.classList.toggle('is-active', isModelPage || inCatalog);
      if (isModelPage || inCatalog) motorcycleLink?.setAttribute('aria-current', 'page'); else motorcycleLink?.removeAttribute('aria-current');
    }
    window.addEventListener('popstate', updateActive);
    window.addEventListener('hashchange', updateActive);
    updateActive();
    let lastScrollY = window.scrollY;
    let ticking = false;

    const isMenuOpen = () => header.classList.contains('site-header--menu-open');
    const isSearchOpen = () => header.classList.contains('site-header--search-open');

    const desktopMenus = [
      { item: catalogItem, toggle: catalogToggle, panel: catalogMenu, hoverTarget: motorcycleLink },
      { item: equipmentItem, toggle: equipmentToggle, panel: equipmentMenu, hoverTarget: equipmentToggle },
    ].filter(menu => menu.item && menu.toggle && menu.panel);
    const mobileMenus = [
      { toggle: mobileCatalogToggle, panel: mobileCatalog },
      { toggle: mobileEquipmentToggle, panel: mobileEquipment },
    ].filter(menu => menu.toggle && menu.panel);
    const isDesktopOpen = menu => menu.item.classList.contains('is-open');
    const setDesktopMenu = (menu, open) => {
      clearTimeout(menu.closeTimer);
      if (!open) menu.hoverOpened = false;
      menu.item.classList.toggle('is-open', open);
      menu.toggle.setAttribute('aria-expanded', String(open));
      setPanel(menu.panel, open);
    };
    const closeDesktopCatalog = (except = null) => {
      desktopMenus.forEach(menu => { if (menu !== except) setDesktopMenu(menu, false); });
    };
    const setMobileMenu = (menu, open) => {
      menu.panel.classList.toggle('is-open', open);
      menu.toggle.setAttribute('aria-expanded', String(open));
      setPanel(menu.panel, open);
    };

    const closeSearch = ({ restoreFocus = false } = {}) => {
      header.classList.remove('site-header--search-open');
      setPanel(searchPanel, false);
      searchToggles.forEach(toggle => toggle.setAttribute('aria-expanded', 'false'));

      if (restoreFocus) searchReturnFocus?.focus();
    };

    const closeMobileMenu = ({ restoreFocus = false } = {}) => {
      const wasOpen = isMenuOpen();
      header.classList.remove('site-header--menu-open');
      if (bar) bar.inert = false;
      if (wasOpen && main) main.inert = mainWasInert;
      if (wasOpen && footer) footer.inert = footerWasInert;
      setPanel(mobileMenu, false);
      mobileMenus.forEach(menu => setMobileMenu(menu, false));
      menuToggle?.setAttribute('aria-expanded', 'false');
      menuToggle?.setAttribute('aria-label', 'Открыть меню');
      document.body.classList.remove('header-menu-open');

      if (restoreFocus) menuToggle?.focus();
    };

    const openSearch = (trigger) => {
      searchReturnFocus = mobileMenu?.contains(trigger) ? menuToggle : trigger;
      closeMobileMenu();
      closeDesktopCatalog();
      header.classList.add('site-header--search-open');
      setPanel(searchPanel, true);
      header.classList.remove('site-header--hidden');
      searchToggles.forEach(toggle => toggle.setAttribute('aria-expanded', 'true'));
      requestAnimationFrame(() => searchInput?.focus());
    };

    const toggleMobileMenu = () => {
      if (isMenuOpen()) { closeMobileMenu({ restoreFocus: true }); return; }
      closeSearch();
      closeDesktopCatalog();
      header.classList.remove('site-header--hidden');
      header.classList.add('site-header--menu-open');
      setPanel(mobileMenu, true);
      menuToggle?.setAttribute('aria-expanded', 'true');
      menuToggle?.setAttribute('aria-label', 'Закрыть меню');
      document.body.classList.add('header-menu-open');
      if (main) { mainWasInert = main.inert; main.inert = true; }
      if (footer) { footerWasInert = footer.inert; footer.inert = true; }
      if (bar) bar.inert = true;
      menuClose?.focus();
    };

    const updateScrollState = () => {
      const currentScrollY = Math.max(window.scrollY, 0);
      const delta = currentScrollY - lastScrollY;

      header.classList.toggle('site-header--scrolled', currentScrollY > 24);

      if (!isMenuOpen() && !isSearchOpen() && !desktopMenus.some(isDesktopOpen)) {
        if (currentScrollY <= 18) {
          header.classList.remove('site-header--hidden');
        } else if (delta > 5 && currentScrollY > 110 && !header.contains(document.activeElement)) {
          header.classList.add('site-header--hidden');
          closeDesktopCatalog();
        } else if (delta < -5) {
          header.classList.remove('site-header--hidden');
        }
      } else {
        header.classList.remove('site-header--hidden');
      }

      lastScrollY = currentScrollY;
      ticking = false;
    };

    menuToggle?.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      toggleMobileMenu();
    });

    menuClose?.addEventListener('click', () => closeMobileMenu({ restoreFocus: true }));

    mobileMenu?.querySelectorAll('a').forEach((link) => {
      // Категории закрываются собственным обработчиком после выбора адреса.
      if (!link.hasAttribute('data-catalog-category')) {
        link.addEventListener('click', () => closeMobileMenu());
      }
    });

    desktopMenus.forEach(menu => {
      const open = () => {
        closeSearch();
        closeDesktopCatalog(menu);
        setDesktopMenu(menu, true);
      };
      menu.toggle.addEventListener('click', event => {
        event.preventDefault();
        if (isDesktopOpen(menu) && !(menu.toggle === equipmentToggle && menu.hoverOpened && event.detail > 0)) setDesktopMenu(menu, false);
        else open();
        menu.hoverOpened = false;
      });
      menu.hoverTarget?.addEventListener('pointerenter', event => {
        if (desktop.matches && event.pointerType !== 'touch' && !isSearchOpen()) { open(); menu.hoverOpened = true; }
      });
      menu.item.addEventListener('pointerenter', () => clearTimeout(menu.closeTimer));
      menu.item.addEventListener('pointerleave', () => {
        if (desktop.matches && !menu.item.contains(document.activeElement)) {
          clearTimeout(menu.closeTimer);
          menu.closeTimer = setTimeout(() => setDesktopMenu(menu, false), 220);
        }
      });
      menu.item.addEventListener('focusout', event => {
        if (!menu.item.contains(event.relatedTarget)) setDesktopMenu(menu, false);
      });
    });

    mobileMenus.forEach(menu => menu.toggle.addEventListener('click', () => {
      const shouldOpen = !menu.panel.classList.contains('is-open');
      mobileMenus.forEach(other => { if (other !== menu) setMobileMenu(other, false); });
      setMobileMenu(menu, shouldOpen);
    }));

    // Категория из общего хедера всегда открывает отдельный каталог.
    // Эксклюзивная коллекция на главной не участвует в фильтрации.
    header.querySelectorAll('a[data-catalog-category]').forEach(link => {
      link.addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const url = new URL(sitePath('/catalog'), location.origin);
        if (link.dataset.catalogCategory) url.searchParams.set('category', link.dataset.catalogCategory);
        closeDesktopCatalog();
        closeMobileMenu();
        closeSearch();
        window.location.assign(url.href);
      });
    });
    // Поиск хедера всегда ведёт в общий каталог, в том числе с главной.
    searchForm?.addEventListener('submit', () => closeSearch());
    searchToggles.forEach(toggle => toggle.addEventListener('click', () => {
      if (isSearchOpen()) {
        closeSearch({ restoreFocus: true });
      } else {
        openSearch(toggle);
      }
    }));

    searchClose?.addEventListener('click', () => closeSearch({ restoreFocus: true }));

    document.addEventListener('click', (event) => {
      if (header.contains(event.target)) return;

      closeDesktopCatalog();

      if (isSearchOpen()) {
        closeSearch();
      }

      if (isMenuOpen()) {
        closeMobileMenu();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Tab' && isMenuOpen()) {
        const focusable = [...mobileMenu.querySelectorAll('a[href], button:not(:disabled)')]
          .filter(el => !el.closest('[inert]') && el.getClientRects().length);
        const first = focusable[0], last = focusable.at(-1);
        if (event.shiftKey && (document.activeElement === first || !mobileMenu.contains(document.activeElement))) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || !mobileMenu.contains(document.activeElement))) { event.preventDefault(); first?.focus(); }
        return;
      }
      if (event.key !== 'Escape') return;

      if (isSearchOpen()) {
        closeSearch({ restoreFocus: true });
        return;
      }

      if (isMenuOpen()) {
        closeMobileMenu({ restoreFocus: true });
        return;
      }

      const openMenu = desktopMenus.find(isDesktopOpen);
      if (openMenu) { closeDesktopCatalog(); openMenu.toggle.focus(); }
    });

    window.addEventListener(
      'scroll',
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(updateScrollState);
      },
      { passive: true },
    );

    window.addEventListener('resize', () => {
      closeDesktopCatalog();
      if (window.innerWidth > 1080) {
        closeMobileMenu();
        mobileMenus.forEach(menu => setMobileMenu(menu, false));
      }
    });

    updateScrollState();
    requestAnimationFrame(() => header.classList.add('site-header--ready'));
  };

  initHeader(document.querySelector('[data-site-header]'));
})();
