import React, { useState, useEffect, useCallback } from 'react';
import { Navigate, useLocation, useNavigate, useNavigationType } from 'react-router';
import { AnimatePresence } from 'framer-motion';
import BluorngAnnouncementBar from './components/BluorngAnnouncementBar.jsx';
import BluorngHeader from './components/BluorngHeader.jsx';
import BluorngHome from './components/BluorngHome.jsx';
import BluorngPDP from './components/BluorngPDP.jsx';
import BluorngCollectionPage from './components/BluorngCollectionPage.jsx';
import BluorngFooter from './components/BluorngFooter.jsx';
import BluorngMobileBottomNav from './components/BluorngMobileBottomNav.jsx';
import BluorngStoryViewer from './components/BluorngStoryViewer.jsx';
import BluorngCartDrawer from './components/BluorngCartDrawer.jsx';
import BluorngSearchModal from './components/BluorngSearchModal.jsx';
import BluorngQuickBuyModal from './components/BluorngQuickBuyModal.jsx';
import CheckoutPage from './storefront/checkout/CheckoutPage.jsx';
import OrderPage from './storefront/orders/OrderPage.jsx';
import { useCartSync } from './storefront/bag/useQuote';
import { addToBag, bagCount } from './storefront/bag/bagLines';
import GiftPackPage from './storefront/giftpack/GiftPackPage';
import { useWishlistSync } from './storefront/wishlistSync';
import BluorngWishlistPage from './components/BluorngWishlistPage.jsx';
import BluorngAccountPage from './components/BluorngAccountPage.jsx';
import BluorngStoryPage from './components/BluorngStoryPage.jsx';
import Toast from './components/Toast.jsx';
import { playSound } from './utils/sound.js';
import { flyToCart } from './utils/flyToCart.js';

// Luxury Motion System
import LuxuryPreloader from './components/motion/LuxuryPreloader.jsx';
import PageTransition from './components/motion/PageTransition.jsx';
import { useSmoothScroll } from './components/motion/SmoothScrollProvider.jsx';

import {
  getStoredCart,
  setStoredCart,
  getStoredWishlist,
  setStoredWishlist,
  getStoredSamples,
  setStoredSamples,
  getStoredNote,
  setStoredNote,
  getStoredCoupon,
  setStoredCoupon
} from './lib/localStore';
import { readRecent } from './storefront/catalog/recentlyViewed';
import { resolveStorefrontView, AUTH_VIEWS } from './app/routes';
import { paths } from './app/paths';
import TrackOrderPage from './storefront/orders/TrackOrderPage.jsx';
import UnsubscribePage from './storefront/UnsubscribePage';
import CategoriesPage from './storefront/CategoriesPage.jsx';
import { useAuth } from './lib/auth';
import { useBlock } from './cms/useSite';
import { resolveLink } from './cms/links';
import { initAnalytics, track, trackPageView } from './lib/analytics';
import { useBootstrap, useSetting } from './lib/bootstrap';
import ServiceDown from './components/ServiceDown';
import PageLoader from './components/PageLoader';
import LoginPage from './storefront/auth/LoginPage';
import RegisterPage from './storefront/auth/RegisterPage';
import ForgotPasswordPage from './storefront/auth/ForgotPasswordPage';
import ResetPasswordPage from './storefront/auth/ResetPasswordPage';
import NotFoundPage from './storefront/NotFoundPage';
import ListingPage from './storefront/ListingPage.jsx';
import NotesIndexPage from './storefront/NotesIndexPage.jsx';
import CmsPage from './storefront/CmsPage.jsx';
import { StorefrontProvider } from './cms/StorefrontContext';
import { introStore, markIntroSeen, shouldPlayIntro } from './lib/intro';
import { PRIVATE_VIEWS, pageTitle } from './lib/pageTitles';

export default function App() {
  // The URL is the source of truth for which page is showing (src/app/routes.ts).
  const location = useLocation();
  const navigationType = useNavigationType();
  const routerNavigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const brandBlock = useBlock('brand');
  const boot = useBootstrap();
  const resolved = resolveStorefrontView(location.pathname, location.search);
  const view = resolved.view;
  const selectedProductId = resolved.productId || 'saudagar-deep-canopy';
  const selectedCategory = resolved.collectionSlug || 'signature';
  const isAuthView = AUTH_VIEWS.includes(view);
  const needsSignIn = view === 'account' || view === 'checkout' || view === 'order';

  // Global State
  const [cart, setCart] = useState(() => getStoredCart().filter((i) => i && i.variantId));
  const [samples, setSamplesState] = useState(getStoredSamples);
  const [bagNote, setBagNoteState] = useState(getStoredNote);
  const setSamples = useCallback((next) => {
    setSamplesState(next);
    setStoredSamples(next);
  }, []);
  const setBagNote = useCallback((next) => {
    setBagNoteState(next);
    setStoredNote(next);
  }, []);
  const [couponCode, setCouponCodeState] = useState(getStoredCoupon);
  const setCouponCode = useCallback((next) => {
    setCouponCodeState(next || '');
    setStoredCoupon(next || '');
  }, []);
  const replaceCart = useCallback((next) => {
    setCart(next);
    setStoredCart(next);
  }, []);
  useCartSync(cart, replaceCart, samples, setSamples);
  const ga4Id = useSetting('analytics.ga4_id', '');
  const gtmId = useSetting('analytics.gtm_id', '');
  const metaPixelId = useSetting('analytics.meta_pixel_id', '');
  useEffect(() => {
    initAnalytics(ga4Id, gtmId, metaPixelId);
  }, [ga4Id, gtmId, metaPixelId]);
  useEffect(() => {
    const t = setTimeout(() => trackPageView(location.pathname, document.title), 300);
    return () => clearTimeout(t);
  }, [location.pathname, ga4Id, gtmId]);

  // Where each page was scrolled to, so Back returns to the same place.
  const scrollMemory = React.useRef(new Map());
  const lastKey = React.useRef(location.key);
  useEffect(() => {
    const remember = () => scrollMemory.current.set(lastKey.current, window.scrollY);
    window.addEventListener('scroll', remember, { passive: true });
    return () => window.removeEventListener('scroll', remember);
  }, []);
  // A new page opens at the top; Back/Forward returns to where that page was. The smooth scroller keeps its own
  // position, so it is moved too (otherwise a new page could open at the old page's footer).
  useEffect(() => {
    lastKey.current = location.key;
    const jump = (y) => {
      window.scrollTo({ top: y, behavior: 'instant' });
      window.__lenis?.scrollTo(y, { immediate: true, force: true });
    };
    const saved = navigationType === 'POP' ? scrollMemory.current.get(location.key) : undefined;
    if (saved == null) {
      jump(0);
      return undefined;
    }
    // The page's content may still be loading: try again until it is tall enough.
    let tries = 0;
    const t = setInterval(() => {
      tries += 1;
      const loading = document.querySelector('[data-page-loading]') && tries < 200;
      if (!loading && (document.documentElement.scrollHeight - window.innerHeight >= saved || tries > 20)) {
        jump(saved);
        clearInterval(t);
      }
    }, 100);
    return () => clearInterval(t);
  }, [location.key]);
  const [wishlist, setWishlist] = useState(getStoredWishlist());
  useWishlistSync(wishlist, (next) => {
    setWishlist(next);
    setStoredWishlist(next);
  });

  // Theme State: 'light' (Editorial Clean Canvas) | 'dark' (Noir Obsidian Luxury)
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('saudagar_theme_mode') || 'light';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
      document.body.classList.add('dark');
      document.documentElement.style.colorScheme = 'dark';
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
      document.body.classList.remove('dark');
      document.documentElement.style.colorScheme = 'light';
    }
    localStorage.setItem('saudagar_theme_mode', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => {
      const nextTheme = prev === 'dark' ? 'light' : 'dark';
      triggerToast(nextTheme === 'dark' ? 'Switched to Noir Obsidian Theme' : 'Switched to Editorial Light Theme', 'theme');
      return nextTheme;
    });
  };

  // Modals & Overlays State
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isStoryOpen, setIsStoryOpen] = useState(false);
  const [quickBuyProduct, setQuickBuyProduct] = useState(null);

  // Brand intro: once per visit, and only when the visit starts on the home page (src/lib/intro.ts).
  // "enabled" is true here: the owner's switch (brand.show_preloader) may not be loaded on the first render, so it is
  // checked where the intro is drawn.
  const [introWanted] = useState(() => shouldPlayIntro(view, true, introStore()));
  const [isPreloaderDone, setIsPreloaderDone] = useState(false);
  // Stable, so the intro's timer is not restarted every time the page re-renders while data loads.
  const finishIntro = useCallback(() => {
    markIntroSeen(introStore());
    setIsPreloaderDone(true);
  }, []);

  // Global Keyboard Shortcut: Cmd+K / Ctrl+K toggles luxury search
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Toast State
  const [toastMessage, setToastMessage] = useState('');

  const triggerToast = (msg, sound) => {
    if (sound) playSound(sound);
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage('');
    }, 3200);
  };

  // Tab titles for the fixed pages (src/lib/pageTitles.ts); private pages are kept out of search results.
  // Products, listings, CMS pages and the home page set their own title and Google words once loaded.
  useEffect(() => {
    const title = pageTitle(view, brandBlock?.name);
    if (title) document.title = title;
    let robots = document.querySelector('meta[name="robots"][data-private]');
    if (PRIVATE_VIEWS.has(view)) {
      if (!robots) {
        robots = document.createElement('meta');
        robots.setAttribute('name', 'robots');
        robots.setAttribute('data-private', '');
        document.head.appendChild(robots);
      }
      robots.setAttribute('content', 'noindex, nofollow');
    } else if (robots) {
      robots.remove();
    }
  }, [view, brandBlock?.name]);

  const { scrollTo } = useSmoothScroll();

  // Fast instant scroll reset helper
  const resetScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (window.__lenis) {
      window.__lenis.scrollTo(0, { immediate: true });
    }
  };

  // Navigation Handlers
  const navigateToProduct = (id) => {
    routerNavigate(paths.product(id));
    resetScrollToTop();
  };

  const navigateToHome = () => {
    routerNavigate(paths.home);
    resetScrollToTop();
  };

  const navigateToWishlist = () => {
    routerNavigate(paths.wishlist);
    resetScrollToTop();
  };

  const navigateToAccount = () => {
    playSound('nav');
    routerNavigate(paths.account);
    resetScrollToTop();
  };

  const navigateToStory = () => {
    playSound('nav');
    routerNavigate(paths.story);
    resetScrollToTop();
  };

  const navigateToCheckout = () => {
    setIsCartOpen(false);
    routerNavigate(paths.checkout);
    resetScrollToTop();
  };

  const navigateToCollection = (categorySlug = 'signature') => {
    if (categorySlug === 'wishlist') {
      navigateToWishlist();
      return;
    }
    if (categorySlug === 'all' || categorySlug === 'shop') {
      // Admin → Site content → Brand → "Shop all" buttons go to (defaults to every product).
      const shopLink = resolveLink(brandBlock?.shop_link);
      if (shopLink?.external) window.open(shopLink.href, '_blank', 'noopener,noreferrer');
      else routerNavigate(shopLink?.href || paths.shop);
      resetScrollToTop();
      return;
    }
    const target = categorySlug;
    const wasInCollection = view === 'collection';
    routerNavigate(paths.collection(target));
    if (!wasInCollection) {
      resetScrollToTop();
    }
  };

  // Boutiques live on the "boutiques" page (Admin → Pages). Until Brand → "Show boutiques" is on,
  // the concierge message from the Brand block is shown instead.
  const scrollToStores = () => {
    if (brandBlock?.show_boutiques) {
      routerNavigate(paths.page('boutiques'));
      resetScrollToTop();
    } else if (brandBlock?.boutiques_message) {
      triggerToast(brandBlock.boutiques_message);
    }
  };

  // Wishlist Handler
  const handleToggleWishlist = (productId) => {
    setWishlist((prevList) => {
      let updated;
      if (prevList.includes(productId)) {
        updated = prevList.filter((id) => id !== productId);
        triggerToast('Removed from your saved Wishlist.', 'remove');
      } else {
        updated = [...prevList, productId];
        triggerToast('Saved to your Wishlist.', 'wishlist');
      }
      setStoredWishlist(updated);
      return updated;
    });
  };

  // Cart Handlers
  const handleAddToCart = (incoming, { openCart = true } = {}) => {
    // flyImage is only the picture for the fly-to-bag animation; the bag line keeps the product photo.
    const { flyImage, ...item } = incoming;
    setCart((prevCart) => {
      const updated = addToBag(prevCart, item);
      setStoredCart(updated);
      return updated;
    });

    track('add_to_cart', { value: (Number(item.price) || 0) * (item.quantity || 1), items: [{ item_id: item.productId, item_name: item.name, item_variant: item.size, price: Number(item.price) || 0, quantity: item.quantity || 1 }] });
    const productImage = flyImage || item.image || null;

    triggerToast(`${item.name || 'Fragrance'} added to your bag.`);

    // Product flies into the bag; the bag chime plays as it lands, then the drawer opens
    flyToCart({
      src: productImage,
      onLand: () => {
        playSound('bag');
        if (openCart) setIsCartOpen(true);
      }
    });
  };

  const handleUpdateQuantity = (index, delta) => {
    playSound('tap');
    setCart((prevCart) => {
      const target = prevCart[index];
      if (!target) return prevCart;

      // Pure update (no mutation): React StrictMode runs updaters twice in development
      const newQuantity = target.quantity + delta;
      const updated =
        newQuantity <= 0
          ? prevCart.filter((_, i) => i !== index)
          : prevCart.map((item, i) => (i === index ? { ...item, quantity: newQuantity } : item));

      setStoredCart(updated);
      return updated;
    });
  };

  const handleRemoveItem = (index) => {
    setCart((prevCart) => {
      const updated = prevCart.filter((_, i) => i !== index);
      setStoredCart(updated);
      return updated;
    });
    triggerToast('Item removed from your bag.', 'remove');
  };

  const handleOrderPlaced = (order, query = 'placed=1') => {
    if (query === 'placed=1') track('purchase', { transaction_id: order.order_number, value: Number(order.total) || 0 });
    replaceCart([]);
    setSamples([]);
    setBagNote('');
    setCouponCode('');
    routerNavigate(`${paths.order(order.id)}?${query}`, { replace: true });
    resetScrollToTop();
  };

  const totalCartCount = bagCount(cart);

  // Shop actions every CMS section can use (product cards, reels, stories, boutiques).
  const storefrontActions = {
    wishlist,
    onToggleWishlist: handleToggleWishlist,
    onSelectProduct: navigateToProduct,
    onQuickBuy: (prod) => setQuickBuyProduct(prod),
    onOpenStory: () => setIsStoryOpen(true),
    onScrollToStores: scrollToStores,
    onNavigateCollection: navigateToCollection,
  };

  if (resolved.redirectTo) {
    return <Navigate to={resolved.redirectTo} replace />;
  }
  if (needsSignIn && !authLoading && !user) {
    return <Navigate to={paths.login(location.pathname + location.search)} replace />;
  }
  if (needsSignIn && authLoading) {
    return <PageLoader />;
  }
  if (isAuthView) {
    return (
      <>
        {view === 'login' && <LoginPage />}
        {view === 'register' && <RegisterPage />}
        {view === 'forgot-password' && <ForgotPasswordPage />}
        {view === 'reset-password' && <ResetPasswordPage />}
      </>
    );
  }

  // The shop's settings and content could not be loaded (outage or no connection): say so instead of an empty page.
  if (boot.isError && !boot.data) {
    return <ServiceDown />;
  }

  return (
    <StorefrontProvider value={storefrontActions}>
    <div className="min-h-screen bg-[#FFFFFF] dark:bg-tk-night text-tk-ink dark:text-[#FFFFFF] flex flex-col font-sans selection:bg-tk-accent dark:selection:bg-tk-gold dark:selection:text-tk-night selection:text-white transition-colors duration-300">
      {/* Toast Notification */}
      <Toast message={toastMessage} />

      {/* 1. MAIN HEADER: the same on every page except checkout, which keeps a quiet header of its own */}
      {view !== 'checkout' && (
        <BluorngHeader
          isHomePage={view === 'home'}
          cartCount={totalCartCount}
          wishlistCount={wishlist.length}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenCart={() => view !== 'cart' && setIsCartOpen(true)}
          onOpenSearch={() => setIsSearchOpen(true)}
          onOpenStory={navigateToStory}
          onNavigateHome={navigateToHome}
          onNavigateCollection={navigateToCollection}
          onScrollToStores={scrollToStores}
          onOpenAccount={navigateToAccount}
        />
      )}

      {/* Luxury Branded Preloader (runs smoothly on initial application mount / reload) */}
      {introWanted && !isPreloaderDone && brandBlock?.show_preloader !== false && (
        <LuxuryPreloader onComplete={finishIntro} />
      )}

      {/* 3. MAIN PAGE CONTENT VIEW WITH LUXURY ROUTE TRANSITIONS */}
      <main className="flex-1">
        <PageTransition routeKey={view === 'product' ? `product-${selectedProductId}` : view === 'collection' ? 'collection' : `${view}:${location.pathname}`}>
          {view === 'checkout' ? (
            <CheckoutPage
              cart={cart}
              samples={samples}
              onSamplesChange={setSamples}
              note={bagNote}
              onNoteChange={setBagNote}
              couponCode={couponCode}
              onCouponChange={setCouponCode}
              onNavigateHome={navigateToHome}
              onNavigateCollection={navigateToCollection}
              onOpenBag={() => setIsCartOpen(true)}
              onOrderPlaced={handleOrderPlaced}
            />
          ) : view === 'story' ? (
            <BluorngStoryPage />
          ) : view === 'order' ? (
            <OrderPage orderId={resolved.orderId} />
          ) : view === 'account' ? (
            <BluorngAccountPage
              onNavigateHome={navigateToHome}
              onNavigateCollection={navigateToCollection}
              onSelectProduct={navigateToProduct}
            />
          ) : view === 'wishlist' || view === 'recent' ? (
            <BluorngWishlistPage
              key={view}
              wishlist={wishlist}
              recent={view === 'recent' ? readRecent() : null}
              onToggleWishlist={handleToggleWishlist}
              onSelectProduct={navigateToProduct}
              onQuickBuy={(prod) => setQuickBuyProduct(prod)}
              onNavigateCollection={navigateToCollection}
            />
          ) : view === 'cart' ? (
            <BluorngCartDrawer
              asPage
              isOpen
              onClose={() => navigateToCollection('all')}
              cart={cart}
              onUpdateQuantity={handleUpdateQuantity}
              onRemoveItem={handleRemoveItem}
              samples={samples}
              onSamplesChange={setSamples}
              note={bagNote}
              onNoteChange={setBagNote}
              couponCode={couponCode}
              onCouponChange={setCouponCode}
              onProceedToCheckout={navigateToCheckout}
            />
          ) : view === 'track' ? (
            <TrackOrderPage />
          ) : view === 'unsubscribe' ? (
            <UnsubscribePage />
          ) : view === 'categories' ? (
            <CategoriesPage />
          ) : view === 'product' ? (
            <BluorngPDP
              productId={selectedProductId}
              wishlist={wishlist}
              onToggleWishlist={handleToggleWishlist}
              onSelectProduct={navigateToProduct}
              onAddToCart={handleAddToCart}
              onQuickBuy={(prod) => setQuickBuyProduct(prod)}
              onNavigateHome={navigateToHome}
              onNavigateCollection={navigateToCollection}
            />
          ) : view === 'listing' ? (
            <ListingPage
              listing={resolved.listing}
              wishlist={wishlist}
              onToggleWishlist={handleToggleWishlist}
              onSelectProduct={navigateToProduct}
              onQuickBuy={(prod) => setQuickBuyProduct(prod)}
              onNavigateHome={navigateToHome}
              onNavigateCollection={navigateToCollection}
            />
          ) : view === 'page' ? (
            <CmsPage slug={resolved.pageSlug} onNavigateHome={navigateToHome} onNavigateCollection={navigateToCollection} />
          ) : view === 'notes' ? (
            <NotesIndexPage />
          ) : view === 'giftpack' ? (
            <GiftPackPage onAddToCart={handleAddToCart} onNavigateCollection={navigateToCollection} />
          ) : view === 'notfound' ? (
            <NotFoundPage onNavigateHome={navigateToHome} onNavigateCollection={navigateToCollection} />
          ) : view === 'collection' ? (
            <BluorngCollectionPage
              initialCategory={selectedCategory}
              wishlist={wishlist}
              onToggleWishlist={handleToggleWishlist}
              onSelectProduct={navigateToProduct}
              onQuickBuy={(prod) => setQuickBuyProduct(prod)}
              onNavigateHome={navigateToHome}
              onNavigateCollection={navigateToCollection}
              onOpenStory={navigateToStory}
            />
          ) : (
            <BluorngHome />
          )}
        </PageTransition>
      </main>

      {/* 4. MASTER LUXURY FOOTER (Links, newsletter, currency, massive SAUDAGAR brand wordmark) */}
      {view !== 'checkout' && (
        <BluorngFooter
          theme={theme}
          onToggleTheme={toggleTheme}
          onNavigateHome={navigateToHome}
          onNavigateCollection={navigateToCollection}
          onScrollToStores={scrollToStores}
          onOpenStory={navigateToStory}
        />
      )}

      {/* 5. MOBILE BOTTOM NAVIGATION (Explore, Account, Stories, Boutiques, Bag) */}
      {view !== 'checkout' && (
        <BluorngMobileBottomNav
          view={view}
          cartCount={totalCartCount}
          wishlistCount={wishlist.length}
          onNavigateHome={navigateToHome}
          onNavigateCollection={navigateToCollection}
          onScrollToStores={scrollToStores}
          onOpenStory={() => setIsStoryOpen(true)}
          onOpenCart={() => setIsCartOpen(true)}
          onOpenAccount={navigateToAccount}
        />
      )}

      {/* ================= GLOBAL OVERLAYS & MODALS ================= */}

      {/* Stories Viewer Modal */}
      <BluorngStoryViewer
        isOpen={isStoryOpen}
        onClose={() => setIsStoryOpen(false)}
        onSelectProduct={navigateToProduct}
      />

      {/* Cart Drawer */}
      <BluorngCartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        samples={samples}
        onSamplesChange={setSamples}
        note={bagNote}
        onNoteChange={setBagNote}
        couponCode={couponCode}
        onCouponChange={setCouponCode}
        onProceedToCheckout={() => navigateToCheckout()}
      />

      {/* Search Modal */}
      <BluorngSearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectProduct={navigateToProduct}
        wishlist={wishlist}
        onToggleWishlist={handleToggleWishlist}
      />

      {/* Quick Buy Size Modal (Triggered by "+" on Product Cards) */}
      <AnimatePresence>
        {quickBuyProduct && (
          <BluorngQuickBuyModal
            key="quick-buy-modal"
            product={quickBuyProduct}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onClose={() => setQuickBuyProduct(null)}
            onAddToCart={handleAddToCart}
            onViewDetails={(productId) => {
              setQuickBuyProduct(null);
              navigateToProduct(productId);
            }}
          />
        )}
      </AnimatePresence>
    </div>
    </StorefrontProvider>
  );
}
