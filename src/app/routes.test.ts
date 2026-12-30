import { describe, expect, it } from 'vitest';
import { isShopAddress, resolveStorefrontView } from './routes';

const r = (path: string, search = '') => resolveStorefrontView(path, search);

describe('resolveStorefrontView', () => {
  it('home', () => expect(r('/')).toEqual({ view: 'home' }));
  it('product page', () => expect(r('/product/fabhir/')).toEqual({ view: 'product', productId: 'fabhir' }));
  it('any product slug resolves; the page shows the 404 when the database has no such product', () =>
    expect(r('/product/nope/')).toEqual({ view: 'product', productId: 'nope' }));
  it('every address gets its final slash, keeping the query', () => {
    expect(r('/product/fabhir')).toEqual({ view: 'product', redirectTo: '/product/fabhir/' });
    expect(r('/search', '?q=oud')).toEqual({ view: 'listing', redirectTo: '/search/?q=oud' });
  });
  it('legacy ?id= redirects to the product path', () => expect(r('/', '?id=deep-canopy')).toEqual({ view: 'home', redirectTo: '/product/deep-canopy/' }));
  it('legacy ?collection= redirects to the collection path', () => expect(r('/', '?collection=royal')).toEqual({ view: 'home', redirectTo: '/collections/royal/' }));
  it('the old site search (/?s=) opens search', () => expect(r('/', '?s=oud&post_type=product')).toEqual({ view: 'home', redirectTo: '/search/?q=oud' }));

  it('old site category pages', () => {
    expect(r('/product-category/mens/')).toEqual({ view: 'listing', listing: { kind: 'category', slug: 'mens' } });
    expect(r('/product-category/mens/page/2/')).toEqual({ view: 'listing', listing: { kind: 'category', slug: 'mens' } });
  });
  it('shop, also its old paged addresses', () => {
    expect(r('/shop/')).toEqual({ view: 'listing', listing: { kind: 'shop' } });
    expect(r('/shop/page/3/')).toEqual({ view: 'listing', listing: { kind: 'shop' } });
  });
  it('old site pages', () => {
    expect(r('/shopping-cart/')).toEqual({ view: 'cart' });
    expect(r('/cart/')).toEqual({ view: 'cart' });
    expect(r('/checkouts/')).toEqual({ view: 'checkout' });
    expect(r('/wishlist/')).toEqual({ view: 'wishlist' });
    expect(r('/track-order/')).toEqual({ view: 'track' });
    expect(r('/unsubscribe/')).toEqual({ view: 'unsubscribe' });
    expect(r('/categories/')).toEqual({ view: 'categories' });
    expect(r('/recently-view-products/')).toEqual({ view: 'recent' });
    expect(r('/my-account/lost-password/')).toEqual({ view: 'forgot-password' });
  });
  it('my account and its tabs', () => {
    expect(r('/my-account/')).toEqual({ view: 'account' });
    expect(r('/my-account/edit-address/')).toEqual({ view: 'account' });
  });
  it('an order', () => expect(r('/my-account/view-order/abc/')).toEqual({ view: 'order', orderId: 'abc' }));
  it('pages made in the admin live at /their-link/', () => {
    expect(r('/contact-us/')).toEqual({ view: 'page', pageSlug: 'contact-us' });
    expect(r('/refund_returns/')).toEqual({ view: 'page', pageSlug: 'refund_returns' });
    expect(r('/faq/')).toEqual({ view: 'page', pageSlug: 'faq' });
  });

  it('our former addresses move to the old site ones', () => {
    expect(r('/checkout')).toEqual({ view: 'home', redirectTo: '/checkouts/' });
    expect(r('/account')).toEqual({ view: 'home', redirectTo: '/my-account/' });
    expect(r('/account/addresses').redirectTo).toBe('/my-account/addresses/');
    expect(r('/profile').redirectTo).toBe('/my-account/');
    expect(r('/forgot-password').redirectTo).toBe('/my-account/lost-password/');
    expect(r('/categories/unisex').redirectTo).toBe('/product-category/unisex/');
    expect(r('/pages/faq').redirectTo).toBe('/faq/');
    expect(r('/orders/abc', '?placed=1').redirectTo).toBe('/my-account/view-order/abc/?placed=1');
    expect(r('/about').redirectTo).toBe('/about-us/');
    expect(r('/wishlist-2/').redirectTo).toBe('/wishlist/');
  });

  it('our own pages', () => {
    expect(r('/collections/royal/')).toEqual({ view: 'collection', collectionSlug: 'royal' });
    expect(r('/collections/')).toEqual({ view: 'collection', collectionSlug: 'signature' });
    expect(r('/notes/')).toEqual({ view: 'notes' });
    expect(r('/notes/taif-rose/')).toEqual({ view: 'listing', listing: { kind: 'note', slug: 'taif-rose' } });
    expect(r('/gift-pack/')).toEqual({ view: 'giftpack' });
    expect(r('/story/')).toEqual({ view: 'story' });
    expect(r('/search/', '?q=oud')).toEqual({ view: 'listing', listing: { kind: 'search' } });
  });
  it('auth pages', () => {
    expect(r('/login/').view).toBe('login');
    expect(r('/register/').view).toBe('register');
    expect(r('/reset-password/').view).toBe('reset-password');
  });
  it('anything deeper and unknown is a 404', () => expect(r('/nope/deeper/')).toEqual({ view: 'notfound' }));
});

describe('isShopAddress', () => {
  it('the shop’s own addresses cannot be page links', () => {
    for (const s of ['shop', 'cart', 'shopping-cart', 'categories', 'wishlist', 'checkouts', 'checkout', 'my-account', 'home', 'story', 'login']) expect(isShopAddress(s)).toBe(true);
  });
  it('anything else can', () => {
    for (const s of ['faq', 'about-us', 'contact-us', 'refund_returns', 'boutiques']) expect(isShopAddress(s)).toBe(false);
  });
});
