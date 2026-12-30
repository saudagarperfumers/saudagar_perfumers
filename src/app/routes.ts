import { paths } from './paths';

export type StorefrontView =
  | 'home'
  | 'product'
  | 'collection'
  | 'listing'
  | 'notes'
  | 'giftpack'
  | 'page'
  | 'wishlist'
  | 'story'
  | 'account'
  | 'checkout'
  | 'order'
  | 'cart'
  | 'track'
  | 'unsubscribe'
  | 'categories'
  | 'recent'
  | 'login'
  | 'register'
  | 'forgot-password'
  | 'reset-password'
  | 'notfound';

export interface ListingRoute {
  kind: 'shop' | 'category' | 'note' | 'search';
  slug?: string;
}

export interface ResolvedView {
  view: StorefrontView;
  productId?: string;
  collectionSlug?: string;
  listing?: ListingRoute;
  pageSlug?: string;
  orderId?: string;
  redirectTo?: string;
}

export const AUTH_VIEWS: StorefrontView[] = ['login', 'register', 'forgot-password', 'reset-password'];

// Addresses are matched without their final slash (see paths.ts for the addresses themselves).
const EXACT: Record<string, StorefrontView> = {
  '/': 'home',
  '/wishlist': 'wishlist',
  '/story': 'story',
  '/checkouts': 'checkout',
  '/notes': 'notes',
  '/gift-pack': 'giftpack',
  '/shopping-cart': 'cart',
  '/cart': 'cart',
  '/track-order': 'track',
  '/unsubscribe': 'unsubscribe',
  '/categories': 'categories',
  '/recently-view-products': 'recent',
  '/login': 'login',
  '/register': 'register',
  '/my-account/lost-password': 'forgot-password',
  '/reset-password': 'reset-password',
};

/** Addresses this shop used before it took the old site's, and the old site's duplicates. */
const MOVED: Record<string, string> = {
  '/home': paths.home,
  '/checkout': paths.checkout,
  '/account': paths.account,
  '/profile': paths.account,
  '/forgot-password': paths.forgotPassword,
  '/about': paths.page('about-us'),
  '/wishlist-2': paths.wishlist,
};

// The first path segment after a prefix (/product-category/mens/page/2 → mens).
const first = (path: string, prefix: string) => decodeURIComponent(path.slice(prefix.length).split('/')[0] ?? '');

function resolve(path: string): ResolvedView {
  if (MOVED[path]) return { view: 'home', redirectTo: MOVED[path] };
  if (path.startsWith('/account/')) return { view: 'account', redirectTo: paths.accountTab(first(path, '/account/')) };
  if (path.startsWith('/categories/')) return { view: 'listing', redirectTo: paths.category(first(path, '/categories/')) };
  if (path.startsWith('/pages/')) return { view: 'page', redirectTo: paths.page(first(path, '/pages/')) };
  if (path.startsWith('/orders/')) return { view: 'order', redirectTo: paths.order(first(path, '/orders/')) };

  if (path.startsWith('/product/')) return { view: 'product', productId: first(path, '/product/') };
  if (path.startsWith('/product-category/')) return { view: 'listing', listing: { kind: 'category', slug: first(path, '/product-category/') } };
  if (path === '/shop' || path.startsWith('/shop/')) return { view: 'listing', listing: { kind: 'shop' } };
  if (path === '/search') return { view: 'listing', listing: { kind: 'search' } };
  if (path === '/collections' || path.startsWith('/collections/')) {
    return { view: 'collection', collectionSlug: first(path, '/collections/') || 'signature' };
  }
  if (path.startsWith('/notes/')) return { view: 'listing', listing: { kind: 'note', slug: first(path, '/notes/') } };
  if (path.startsWith('/my-account/view-order/')) return { view: 'order', orderId: first(path, '/my-account/view-order/') };
  if (EXACT[path]) return { view: EXACT[path] };
  if (path === '/my-account' || path.startsWith('/my-account/')) return { view: 'account' };
  // Any other one-part address is a page made in Admin → Pages (/contact-us/, /faq/…); the page shows the 404 when
  // there is no such page.
  if (/^\/[^/]+$/.test(path)) return { view: 'page', pageSlug: decodeURIComponent(path.slice(1)) };
  return { view: 'notfound' };
}

/** True when /slug/ is already one of the shop's own addresses, so a page made there could never be opened. */
export function isShopAddress(slug: string): boolean {
  return resolve(`/${slug}`).view !== 'page';
}

/** Maps a URL onto the storefront's view switch. Pure, so routing rules are unit-tested. */
export function resolveStorefrontView(pathname: string, search: string): ResolvedView {
  const params = new URLSearchParams(search);
  const path = pathname.replace(/\/+$/, '') || '/';

  if (path === '/') {
    const legacyId = params.get('id');
    const legacyCollection = params.get('collection');
    const wooSearch = params.get('s');
    if (legacyId) return { view: 'home', redirectTo: paths.product(legacyId) };
    if (legacyCollection) return { view: 'home', redirectTo: paths.collection(legacyCollection) };
    if (wooSearch) return { view: 'home', redirectTo: paths.search(wooSearch) };
  }

  const resolved = resolve(path);
  if (resolved.redirectTo) return { view: resolved.view, redirectTo: resolved.redirectTo + (resolved.redirectTo.includes('?') ? '' : search) };
  // Every address ends with a slash, as on the old site.
  if (path !== '/' && !pathname.endsWith('/')) return { view: resolved.view, redirectTo: `${path}/${search}` };
  return resolved;
}
