import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router';
import { useAccount } from '../storefront/account/useAccount';
import { fieldErrors, personalDetailsSchema } from '../storefront/account/schemas';
import AddressModal from '../storefront/account/AddressModal';
import OrdersList from '../storefront/orders/OrdersList';
import OffersList from '../storefront/account/OffersList';
import ChangePassword from '../storefront/account/ChangePassword';
import { formatIndianPhone } from '../lib/phone';
import { toFriendlyError } from '../lib/errors';
import { useAuth } from '../lib/auth';
import { paths } from '../app/paths';

const inputClass =
  'w-full h-12 px-3.5 text-[16px] sm:text-[15px] border border-[#C4C1B9] dark:border-white/25 rounded-[2px] bg-transparent outline-none focus:border-tk-accent dark:focus:border-tk-gold';
const labelClass = 'block text-[13.5px] font-medium text-tk-ink dark:text-white/90 mb-1.5';
const errorClass = 'text-[12px] text-rose-600 dark:text-rose-400 mt-1';

// Each tab's address under /my-account/, named as on the old site where it had one.
const TAB_PATH = { orders: '', offers: 'offers', addresses: 'edit-address', details: 'edit-account' };
const TAB_FROM_PATH = { orders: 'orders', offers: 'offers', 'edit-address': 'addresses', 'edit-account': 'details', addresses: 'addresses', details: 'details' };

function formatBirthday(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export default function BluorngAccountPage({ onNavigateHome }) {
  const { signOut, isAdmin } = useAuth();
  const { user, profile, addresses, saveProfile, saveAddress, deleteAddress, setDefault } = useAccount();
  const location = useLocation();
  const navigate = useNavigate();
  const activeTab = TAB_FROM_PATH[location.pathname.split('/')[2]] ?? 'orders';
  const setActiveTab = (tab) => navigate(paths.accountTab(TAB_PATH[tab] ?? ''), { replace: true });

  const [toastMessage, setToastMessage] = useState('');
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 2600);
  };

  // ---------------- Personal details form ----------------
  const [details, setDetails] = useState({ full_name: '', phone: '', date_of_birth: '', whatsapp_opt_in: false });
  const [detailErrors, setDetailErrors] = useState({});
  useEffect(() => {
    if (!profile) return;
    setDetails({
      full_name: profile.full_name || '',
      phone: profile.phone || '',
      date_of_birth: profile.date_of_birth || '',
      whatsapp_opt_in: !!profile.whatsapp_opt_in,
    });
  }, [profile]);

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    const parsed = personalDetailsSchema.safeParse(details);
    if (!parsed.success) {
      setDetailErrors(fieldErrors(parsed.error));
      return;
    }
    setDetailErrors({});
    try {
      await saveProfile.mutateAsync(parsed.data);
      showToast('Details saved.');
    } catch (err) {
      showToast(toFriendlyError(err));
    }
  };

  // ---------------- Address modal ----------------
  const [addressModal, setAddressModal] = useState(null); // null | { address?: object }
  const openNewAddress = () => setAddressModal({ address: null });
  const openEditAddress = (a) => setAddressModal({ address: a });

  const handleRemoveAddress = async (id) => {
    try {
      await deleteAddress.mutateAsync(id);
      showToast('Address removed.');
    } catch (err) {
      showToast(toFriendlyError(err));
    }
  };

  const handleSetDefault = async (id) => {
    try {
      await setDefault.mutateAsync(id);
      showToast('Default address updated.');
    } catch (err) {
      showToast(toFriendlyError(err));
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } finally {
      onNavigateHome();
    }
  };

  const addressList = addresses.data || [];
  const displayName = profile?.full_name || 'Welcome';

  return (
    <div className="min-h-screen bg-[#FFFFFF] dark:bg-tk-night text-tk-ink dark:text-white transition-colors duration-300 font-sans pb-28">
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            role="status"
            className="fixed top-6 right-6 left-6 sm:left-auto z-50 bg-tk-ink dark:bg-white text-white dark:text-tk-night px-4 py-2.5 rounded-[2px] text-[12px] tracking-wide shadow-md"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================= 2. CLEAN EDITORIAL HERO ==================== */}
      <section className="max-w-5xl mx-auto px-6 sm:px-10 pt-8 sm:pt-16 pb-8 sm:pb-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-7 sm:pb-10 sm:border-b border-tk-gold-line/60 dark:border-tk-gold/50">
          <div className="min-w-0">
            <span className="sf-eyebrow">Your account</span>
            <h1 className="text-[28px] sm:text-[36px] font-normal tracking-[-0.015em] text-tk-ink dark:text-white leading-tight break-words">{displayName}</h1>
            <p className="text-[12.5px] text-[#5F5F5F] dark:text-[#999999] mt-1 font-normal break-all">
              {[user?.email, profile?.phone ? formatIndianPhone(profile.phone) : null].filter(Boolean).join(' · ')}
            </p>
            {!profile?.full_name && (
              <button
                onClick={() => setActiveTab('details')}
                className="mt-3 text-[12px] uppercase tracking-[0.14em] text-tk-accent-ink dark:text-tk-accent-night underline underline-offset-4 cursor-pointer"
              >
                Add your name, phone and birthday
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="flex-1 sm:flex-none h-11 px-5 bg-tk-ink hover:bg-tk-accent text-white dark:bg-tk-gold dark:text-tk-night text-[14px] font-medium rounded-[2px] transition-colors cursor-pointer"
              >
                Admin panel
              </button>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              className="flex-1 sm:flex-none h-11 px-5 border border-[#C4C1B9] dark:border-white/30 hover:border-tk-ink dark:hover:border-white text-[14px] font-medium text-tk-ink dark:text-white rounded-[2px] transition-colors cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>

        {/* Four boxes on phones, one underlined row on wider screens */}
        <nav aria-label="Your account" className="grid grid-cols-2 gap-2 sm:flex sm:gap-8 text-[14px] sm:pt-4 sm:border-b border-tk-gold-line/60 dark:border-tk-gold/50">
          {[
            { id: 'orders', label: 'Orders' },
            { id: 'offers', label: 'Offers' },
            { id: 'addresses', label: `Addresses (${addressList.length})` },
            { id: 'details', label: 'Personal details' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-current={activeTab === tab.id ? 'page' : undefined}
              onClick={() => setActiveTab(tab.id)}
              className={`relative h-12 px-2 border rounded-[2px] sm:h-auto sm:px-0 sm:pb-4 sm:border-0 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === tab.id
                  ? 'font-medium border-tk-ink bg-tk-ink text-white dark:border-tk-gold dark:bg-tk-gold dark:text-tk-night sm:bg-transparent sm:text-tk-ink sm:dark:bg-transparent sm:dark:text-white'
                  : 'border-[#C4C1B9] dark:border-white/25 text-[#4A4A4A] hover:text-tk-ink dark:text-[#BDBDBD] dark:hover:text-white'
              }`}
            >
              {tab.label}
              {activeTab === tab.id && <motion.span layoutId="minimalTabIndicator" className="hidden sm:block absolute bottom-0 left-0 right-0 h-[1.5px] bg-tk-ink dark:bg-tk-accent-night" />}
            </button>
          ))}
        </nav>
      </section>

      {/* ================= 3. MINIMAL TAB CONTENTS ==================== */}
      <main className="max-w-5xl mx-auto px-6 sm:px-10">
        {/* TAB 1: ORDERS */}
        {activeTab === 'orders' && (
          <OrdersList />
        )}

        {activeTab === 'offers' && <OffersList />}

        {/* TAB 2: ADDRESSES */}
        {activeTab === 'addresses' && (
          <div className="space-y-8">
            <div className="flex items-center justify-between pb-3 border-b border-tk-gold-line/60 dark:border-tk-gold/50">
              <h2 className="text-[17px] font-medium">Saved addresses</h2>
              <button onClick={openNewAddress} className="h-11 px-4 border border-tk-ink dark:border-tk-gold text-[14px] text-tk-ink dark:text-white rounded-[2px] cursor-pointer font-medium">
                Add address
              </button>
            </div>

            {addresses.isLoading && <p className="text-[12.5px] text-[#666666]">Loading addresses…</p>}
            {addresses.error && <p className={errorClass}>{toFriendlyError(addresses.error)}</p>}
            {!addresses.isLoading && addressList.length === 0 && (
              <p className="py-10 text-center text-[13px] text-[#666666]">No saved addresses yet. Add one to check out faster.</p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {addressList.map((a) => (
                <div
                  key={a.id}
                  className={`p-6 rounded-[2px] border transition-colors ${a.is_default ? 'border-tk-ink dark:border-tk-gold/90' : 'border-tk-gold-line/60 dark:border-tk-gold/50'}`}
                >
                  <div className="flex items-center justify-between mb-3 text-[12px]">
                    <span className="uppercase tracking-widest text-[#666666] font-medium">{a.label}</span>
                    {a.is_default && <span className="text-[12px] uppercase tracking-wider text-tk-accent-ink dark:text-tk-accent-night font-semibold">Default</span>}
                  </div>
                  <p className="text-[13.5px] font-medium text-tk-ink dark:text-white">{a.full_name}</p>
                  <p className="text-[12.5px] text-[#666666] dark:text-[#AAAAAA] mt-1 leading-relaxed font-normal">
                    {a.line1}
                    {a.line2 ? <>, {a.line2}</> : null}
                    <br />
                    {a.landmark ? (
                      <>
                        Near {a.landmark}
                        <br />
                      </>
                    ) : null}
                    {a.city}, {a.state} {a.pincode}
                  </p>
                  <p className="text-[12px] text-[#666666] mt-2 font-mono">{formatIndianPhone(a.phone)}</p>

                  <div className="mt-4 pt-2 border-t border-tk-gold-line/60 dark:border-tk-gold/50 flex flex-wrap gap-x-6">
                    <button onClick={() => openEditAddress(a)} className="h-11 text-[14px] text-[#4A4A4A] dark:text-white/75 hover:text-tk-ink dark:hover:text-white underline-offset-4 hover:underline cursor-pointer">
                      Edit
                    </button>
                    {!a.is_default && (
                      <button onClick={() => handleSetDefault(a.id)} className="h-11 text-[14px] text-[#4A4A4A] dark:text-white/75 hover:text-tk-ink dark:hover:text-white underline-offset-4 hover:underline cursor-pointer">
                        Make Default
                      </button>
                    )}
                    <button onClick={() => handleRemoveAddress(a.id)} className="h-11 text-[14px] text-rose-700 dark:text-rose-400 underline-offset-4 hover:underline cursor-pointer">
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <AddressModal
              open={!!addressModal}
              address={addressModal?.address || null}
              onClose={() => setAddressModal(null)}
              onSaved={() => showToast(addressModal?.address ? 'Address updated.' : 'Address added.')}
            />
          </div>
        )}

        {/* TAB 3: PERSONAL DETAILS */}
        {activeTab === 'details' && (
          <div className="max-w-xl space-y-10">
            <form onSubmit={handleSaveDetails} noValidate className="space-y-6">
              <h2 className="text-[17px] font-medium">Personal details</h2>
              <div>
                <label htmlFor="pd-name" className={labelClass}>Full Name</label>
                <input id="pd-name" type="text" value={details.full_name} onChange={(e) => setDetails((d) => ({ ...d, full_name: e.target.value }))} className={inputClass} autoComplete="name" />
                {detailErrors.full_name && <p className={errorClass}>{detailErrors.full_name}</p>}
              </div>

              <div>
                <label htmlFor="pd-email" className={labelClass}>Email</label>
                <input id="pd-email" type="email" value={user?.email || ''} readOnly className={`${inputClass} text-[#666666] cursor-not-allowed`} />
              </div>

              <div>
                <label htmlFor="pd-phone" className={labelClass}>Mobile</label>
                <input
                  id="pd-phone"
                  type="tel"
                  inputMode="tel"
                  placeholder="98765 43210"
                  value={details.phone}
                  onChange={(e) => setDetails((d) => ({ ...d, phone: e.target.value }))}
                  className={inputClass}
                  autoComplete="tel-national"
                />
                {detailErrors.phone && <p className={errorClass}>{detailErrors.phone}</p>}
              </div>

              <div>
                <label htmlFor="pd-dob" className={labelClass}>Birthday</label>
                {profile?.dob_locked ? (
                  <>
                    <p id="pd-dob" className="h-12 px-3.5 flex items-center border border-[#C4C1B9] dark:border-white/25 rounded-[2px] text-[15px] text-tk-ink dark:text-white">
                      {formatBirthday(profile.date_of_birth)}
                    </p>
                    <p className="text-[13px] text-[#5F5F5F] dark:text-white/65 mt-1.5">Your birthday is saved. Contact us if it needs correcting.</p>
                  </>
                ) : (
                  <>
                    <input
                      id="pd-dob"
                      type="date"
                      max={new Date().toISOString().slice(0, 10)}
                      value={details.date_of_birth}
                      onChange={(e) => setDetails((d) => ({ ...d, date_of_birth: e.target.value }))}
                      className={inputClass}
                    />
                    <p className="text-[13px] text-[#5F5F5F] dark:text-white/65 mt-1.5">We send a birthday gift every year. It can only be set once.</p>
                  </>
                )}
                {detailErrors.date_of_birth && <p className={errorClass}>{detailErrors.date_of_birth}</p>}
              </div>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={details.whatsapp_opt_in}
                  onChange={(e) => setDetails((d) => ({ ...d, whatsapp_opt_in: e.target.checked }))}
                  className="mt-0.5 w-5 h-5 shrink-0 accent-tk-ink dark:accent-tk-gold"
                />
                <span className="text-[14px] leading-relaxed text-[#4A4A4A] dark:text-white/75">Send me new launches and offers on WhatsApp. Order updates are always sent.</span>
              </label>

              <div>
                <button
                  type="submit"
                  disabled={saveProfile.isPending}
                  className="w-full sm:w-auto h-12 px-7 bg-tk-ink text-white dark:bg-tk-gold dark:text-tk-night text-[15px] rounded-[2px] cursor-pointer font-medium hover:opacity-90 transition-opacity disabled:opacity-60"
                >
                  {saveProfile.isPending ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </form>
            <ChangePassword />
          </div>
        )}
      </main>
    </div>
  );
}
