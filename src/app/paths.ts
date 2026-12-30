// The shop's web addresses. They are the old WooCommerce site's (saudagarperfumers.in) exact addresses, slash at the
// end included, so every old link and Google result opens the same page here. Build every storefront link from these.
const seg = (v: string) => encodeURIComponent(v);

export const paths = {
  home: '/',
  shop: '/shop/',
  product: (slug: string) => `/product/${seg(slug)}/`,
  category: (slug: string) => `/product-category/${seg(slug)}/`,
  categories: '/categories/',
  collection: (slug: string) => `/collections/${seg(slug)}/`,
  notes: '/notes/',
  note: (slug: string) => `/notes/${seg(slug)}/`,
  /** A page made in Admin → Pages lives at /its-link/ (e.g. /contact-us/, /refund_returns/). */
  page: (slug: string) => (slug === 'home' ? '/' : `/${seg(slug)}/`),
  search: (q?: string) => (q ? `/search/?q=${encodeURIComponent(q)}` : '/search/'),
  cart: '/shopping-cart/',
  checkout: '/checkouts/',
  account: '/my-account/',
  accountTab: (tab: string) => (tab ? `/my-account/${seg(tab)}/` : '/my-account/'),
  order: (id: string) => `/my-account/view-order/${seg(id)}/`,
  invoice: (id: string) => `/my-account/view-order/${seg(id)}/invoice/`,
  wishlist: '/wishlist/',
  recent: '/recently-view-products/',
  track: '/track-order/',
  giftPack: '/gift-pack/',
  story: '/story/',
  login: (next?: string) => (next ? `/login/?next=${encodeURIComponent(next)}` : '/login/'),
  register: '/register/',
  forgotPassword: '/my-account/lost-password/',
  resetPassword: '/reset-password/',
  unsubscribe: '/unsubscribe/',
};
