import { useState } from 'react';
import { Pager } from '../ui/Pager';
import { useSearchParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '../../lib/supabase';
import { toFriendlyError } from '../../lib/errors';
import { formatRupees as formatINR } from '../../lib/money';
import { formatIndianPhone } from '../../lib/phone';
import { formatOrderDate } from '../../storefront/orders/useOrders';
import { PageHeader } from '../ui/PageHeader';
import { Button } from '../ui/Button';
import { FieldShell, TextInput } from '../ui/Field';
import { Modal } from '../ui/Modal';
import { rpc } from '../catalog/api';
import { downloadCsv, toCsv } from '../export/csv';

interface CustomerRow {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  date_of_birth: string | null;
  created_at: string;
  marketing_opt_in: boolean;
  orders: number;
  spent: number;
  last_order_at: string | null;
}

const SIZE = 50;
const fmtBirthday = (d: string | null) => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '');

async function fetchCustomers(search: string, filter: string, page: number, size = SIZE) {
  const { data, error } = await supabase.rpc('admin_customers', { p_search: search || undefined, p_page: page, p_page_size: size, p_filter: filter || undefined });
  if (error) throw error;
  return data as unknown as { count: number; rows: CustomerRow[] };
}

export default function CustomersPage() {
  const qc = useQueryClient();
  // ?q= comes from the admin search ("open this customer").
  const [params] = useSearchParams();
  const [input, setInput] = useState(() => params.get('q') ?? '');
  const [search, setSearch] = useState(() => params.get('q') ?? '');
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<CustomerRow | null>(null);
  const [dob, setDob] = useState('');
  const [exporting, setExporting] = useState(false);
  const { data, isLoading, error } = useQuery({ queryKey: ['admin', 'customers', search, filter, page], queryFn: () => fetchCustomers(search, filter, page) });
  const pages = Math.max(1, Math.ceil((data?.count ?? 0) / SIZE));

  const exportAll = async () => {
    setExporting(true);
    try {
      const all: CustomerRow[] = [];
      for (let p = 0; ; p++) {
        const chunk = await fetchCustomers(search, filter, p, 200);
        all.push(...chunk.rows);
        if (all.length >= chunk.count || chunk.rows.length === 0) break;
      }
      downloadCsv(`customers-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(all as unknown as Record<string, unknown>[], ['full_name', 'email', 'phone', 'date_of_birth', 'orders', 'spent', 'last_order_at', 'created_at', 'marketing_opt_in']));
    } catch (err) {
      toast.error(toFriendlyError(err));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Customers"
        description="Everyone with an account. Birthdays power the birthday codes under Coupons."
        actions={<Button variant="secondary" busy={exporting} onClick={exportAll}><Download size={14} /> Export CSV</Button>}
      />
      <form className="flex flex-wrap sm:flex-nowrap gap-2 mb-4 max-w-[720px]" onSubmit={(e) => { e.preventDefault(); setPage(0); setSearch(input.trim()); }}>
        <TextInput placeholder="Name, email or phone" value={input} onChange={(e) => setInput(e.target.value)} aria-label="Search customers" />
        <Button type="submit" variant="secondary">Search</Button>
        <select aria-label="Show" value={filter} onChange={(e) => { setPage(0); setFilter(e.target.value); }} className="border border-[#C4C1B9] px-2 py-2 text-[14px] bg-white">
          <option value="">All customers</option>
          <option value="ordered">Have ordered</option>
          <option value="repeat">Ordered more than once</option>
          <option value="none">Never ordered</option>
          <option value="birthday">Birthday saved</option>
          <option value="offers">Said yes to offers</option>
        </select>
      </form>
      {error && <p className="text-[14px] text-rose-600 mb-3">{toFriendlyError(error)}</p>}
      <div className="bg-white border border-[#E2E0DB] overflow-x-auto">
        <table className="w-full text-[14px] min-w-[760px]">
          <thead>
            <tr className="text-left text-[12px] text-[#4A4A4A] border-b border-[#E2E0DB] font-medium">
              <th className="px-3 py-2 font-medium">Customer</th>
              <th className="px-3 py-2 font-medium">Phone</th>
              <th className="px-3 py-2 font-medium text-right">Orders</th>
              <th className="px-3 py-2 font-medium text-right">Spent</th>
              <th className="px-3 py-2 font-medium">Last order</th>
              <th className="px-3 py-2 font-medium">Birthday</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E9E7E2]">
            {isLoading && <tr><td colSpan={6} className="px-3 py-6 text-[#4A4A4A]">Loading…</td></tr>}
            {!isLoading && (data?.rows ?? []).length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-[#4A4A4A]">No customers {search || filter ? 'match' : 'yet'}.</td></tr>}
            {(data?.rows ?? []).map((c) => (
              <tr key={c.id}>
                <td className="px-3 py-2.5">
                  <p>{c.full_name || '—'}</p>
                  <p className="text-[12px] text-[#4F4F4F]">{c.email} · joined {formatOrderDate(c.created_at)}</p>
                </td>
                <td className="px-3 py-2.5 text-[13.5px]">{c.phone ? formatIndianPhone(c.phone) : ''}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{c.orders}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatINR(Number(c.spent))}</td>
                <td className="px-3 py-2.5 text-[13.5px]">{formatOrderDate(c.last_order_at)}</td>
                <td className="px-3 py-2.5 text-[13.5px]">
                  {fmtBirthday(c.date_of_birth)}
                  <button type="button" aria-label={`Set birthday for ${c.full_name || c.email}`} className="ml-1 p-1 text-[#575757] hover:text-tk-ink align-middle" onClick={() => { setEditing(c); setDob(c.date_of_birth ?? ''); }}>
                    <Pencil size={12} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager
        page={page + 1}
        pageCount={pages}
        onPage={(p) => setPage(p - 1)}
        from={(data?.count ?? 0) ? page * SIZE + 1 : 0}
        to={Math.min(data?.count ?? 0, (page + 1) * SIZE)}
        total={data?.count ?? 0}
        noun="customers"
      />

      <Modal
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(null)}
        title={`Birthday · ${editing?.full_name || editing?.email || ''}`}
        description="Customers set their birthday once; correct it here if they ask."
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button
              onClick={async () => {
                if (!editing) return;
                try {
                  await rpc('set_customer_birthday', { p_user: editing.id, p_date: dob || null });
                  await qc.invalidateQueries({ queryKey: ['admin', 'customers'] });
                  setEditing(null);
                  toast.success('Birthday saved.');
                } catch (err) {
                  toast.error(toFriendlyError(err));
                }
              }}
            >
              Save
            </Button>
          </>
        }
      >
        <FieldShell label="Date of birth" htmlFor="cu-dob">
          <TextInput id="cu-dob" type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="max-w-[200px]" />
        </FieldShell>
      </Modal>
    </div>
  );
}
