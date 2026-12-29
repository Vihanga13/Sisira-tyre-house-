'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useStore } from '../../context/StoreContext';
import { formatLkr, ORDER_STATUS_LABELS } from '../../lib/domain';
import type {
  ContactEnquiry,
  Order,
  OrderStatus,
  PaymentRecord,
  PaymentStatus,
  User,
} from '../../types/index';

const ALL_STATUSES: OrderStatus[] = [
  'ORDER_PLACED',
  'ORDER_CONFIRMED',
  'PROCESSING',
  'READY_FOR_DISPATCH',
  'DISPATCHED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'DELIVERY_FAILED',
  'RETURNED',
];

export function AdminOrdersPage({ deliveriesOnly = false }: { deliveriesOnly?: boolean }) {
  const { authFetch } = useAuth();
  const { notify } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [drivers, setDrivers] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [nextStatus, setNextStatus] = useState<OrderStatus>('ORDER_CONFIRMED');
  const [nextDriver, setNextDriver] = useState('');
  const [nextPaymentStatus, setNextPaymentStatus] = useState<PaymentStatus>('PENDING');
  const [note, setNote] = useState('');

  const load = async () => {
    const res = await authFetch<{ orders: Order[]; drivers: User[] }>('/api/admin/orders');
    setOrders(res.orders);
    setDrivers(res.drivers);
    if (selectedOrder) {
      const updated = res.orders.find((o) => o.id === selectedOrder.id) || null;
      setSelectedOrder(updated);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openOrder = (order: Order) => {
    setSelectedOrder(order);
    setNextStatus(order.status);
    setNextDriver(order.delivery.driverId || '');
    setNextPaymentStatus(order.paymentStatus);
    setNote('');
  };

  const handleUpdateOrder = async () => {
    if (!selectedOrder) return;
    try {
      await authFetch(`/api/admin/orders/${selectedOrder.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: nextStatus,
          driverId: nextDriver || null,
          paymentStatus: nextPaymentStatus,
          note: note.trim() || undefined,
        }),
      });
      notify(`Updated order ${selectedOrder.orderNumber}.`, 'success');
      setNote('');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update order.', 'error');
    }
  };

  const filtered = orders.filter((o) => {
    if (deliveriesOnly && !['READY_FOR_DISPATCH', 'DISPATCHED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'DELIVERY_FAILED'].includes(o.status) && !o.delivery.driverId) {
      return false;
    }
    if (statusFilter && o.status !== statusFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      o.orderNumber.toLowerCase().includes(q) ||
      o.customer.fullName.toLowerCase().includes(q) ||
      o.customer.phone.includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#292929]">
          {deliveriesOnly ? 'Delivery Dispatch Management' : 'Order Management'}
        </h1>
        <p className="text-sm text-[#6B6B6B]">
          {deliveriesOnly
            ? 'Assign delivery personnel, monitor dispatch status, and resolve failed deliveries.'
            : 'Confirm orders, assign riders, update payment status, and audit tracking logs.'}
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          type="search"
          placeholder="Search order ID, customer, or phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="px-3.5 py-2 text-sm bg-white border border-[#E5E4E4] min-w-[260px]"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-[#E5E4E4]"
        >
          <option value="">All Statuses</option>
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>
              {ORDER_STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white border border-[#E5E4E4] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E4E4] text-[#6B6B6B]">
                <th className="p-3">Order</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Status</th>
                <th className="p-3">Driver</th>
                <th className="p-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E4E4]">
              {filtered.map((order) => (
                <tr
                  key={order.id}
                  onClick={() => openOrder(order)}
                  className={`cursor-pointer hover:bg-[#F7F7F7] ${
                    selectedOrder?.id === order.id ? 'bg-[#F7F7F7]' : ''
                  }`}
                >
                  <td className="p-3 font-mono font-semibold text-[#292929] whitespace-nowrap">
                    {order.orderNumber}
                    <div className="text-[11px] font-sans font-normal text-[#6B6B6B]">
                      {order.createdAt.slice(0, 10)}
                    </div>
                  </td>
                  <td className="p-3">
                    <p className="font-semibold text-[#292929]">{order.customer.fullName}</p>
                    <p className="text-[#6B6B6B]">{order.customer.district}</p>
                  </td>
                  <td
                    className={`p-3 font-semibold whitespace-nowrap ${
                      order.status === 'DELIVERED'
                        ? 'text-[#15803D]'
                        : ['ORDER_CONFIRMED', 'PROCESSING'].includes(order.status)
                          ? 'text-[#292929]'
                          : 'text-[#E83339]'
                    }`}
                  >
                    {ORDER_STATUS_LABELS[order.status]}
                  </td>
                  <td className="p-3 text-[#6B6B6B] whitespace-nowrap">
                    {order.delivery.driverName || 'Unassigned'}
                  </td>
                  <td className="p-3 text-right font-mono font-bold tabular-nums whitespace-nowrap">
                    {formatLkr(order.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Order Inspector Panel */}
        <div className="lg:col-span-5 bg-white border border-[#E5E4E4] p-5">
          {!selectedOrder ? (
            <p className="text-sm text-[#6B6B6B] py-10 text-center">
              Select an order from the table to inspect details, assign delivery personnel, or
              update status.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="pb-3 border-b border-[#E5E4E4]">
                <p className="font-mono text-lg font-bold text-[#292929]">
                  {selectedOrder.orderNumber}
                </p>
                <p className="text-xs text-[#6B6B6B]">
                  {selectedOrder.customer.fullName} · {selectedOrder.customer.phone}
                </p>
                <p className="text-xs text-[#6B6B6B] mt-0.5">
                  {selectedOrder.customer.address}, {selectedOrder.customer.city},{' '}
                  {selectedOrder.customer.district}
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#292929] mb-1">
                    Order Status
                  </label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                    className="w-full px-3 py-2 text-sm border border-[#E5E4E4] bg-white"
                  >
                    {ALL_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {ORDER_STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#292929] mb-1">
                    Assign Delivery Personnel
                  </label>
                  <select
                    value={nextDriver}
                    onChange={(e) => setNextDriver(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E5E4E4] bg-white"
                  >
                    <option value="">Unassigned</option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.fullName} ({d.phone})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#292929] mb-1">
                    Payment Status ({selectedOrder.paymentMethod})
                  </label>
                  <select
                    value={nextPaymentStatus}
                    onChange={(e) => setNextPaymentStatus(e.target.value as PaymentStatus)}
                    className="w-full px-3 py-2 text-sm border border-[#E5E4E4] bg-white"
                  >
                    {(['PENDING', 'PAID', 'FAILED', 'REFUNDED'] as PaymentStatus[]).map((ps) => (
                      <option key={ps} value={ps}>
                        {ps}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#292929] mb-1">
                    Tracking / Delivery Note
                  </label>
                  <input
                    type="text"
                    placeholder="Optional note visible on customer tracker..."
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#E5E4E4]"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => void handleUpdateOrder()}
                  className="w-full px-4 py-2.5 bg-[#E83339] hover:bg-[#C82329] text-white text-xs font-semibold"
                >
                  Save Order Update
                </button>
              </div>

              <div className="pt-4 border-t border-[#E5E4E4]">
                <h3 className="text-xs font-bold uppercase text-[#6B6B6B] mb-2">Tracking History</h3>
                <ul className="space-y-2 text-xs">
                  {[...selectedOrder.trackingHistory].reverse().map((ev) => (
                    <li key={ev.id} className="border-b border-[#E5E4E4] pb-2 last:border-b-0">
                      <span className="font-semibold text-[#292929]">
                        {ORDER_STATUS_LABELS[ev.status]}
                      </span>{' '}
                      <span className="font-mono text-[#9E9A9A]">
                        · {new Date(ev.timestamp).toLocaleString()}
                      </span>
                      <p className="text-[#6B6B6B]">{ev.note}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminPaymentsPage() {
  const { authFetch } = useAuth();
  const { notify } = useStore();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);

  const load = () =>
    authFetch<{ payments: PaymentRecord[] }>('/api/admin/payments').then((r) => setPayments(r.payments));
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateStatus = async (id: string, status: PaymentStatus) => {
    await authFetch(`/api/admin/payments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    notify(`Payment marked ${status}.`, 'success');
    await load();
  };

  return (
    <div className="space-y-6">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#292929]">
        Payment Management
      </h1>
      <div className="bg-white border border-[#E5E4E4] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E5E4E4] text-[#6B6B6B]">
              <th className="p-3">Reference</th>
              <th className="p-3">Order #</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Method</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Amount</th>
              <th className="p-3 text-right">Update</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E4E4]">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="p-3 font-mono font-semibold text-[#292929]">{p.reference}</td>
                <td className="p-3 font-mono text-[#6B6B6B]">{p.orderNumber}</td>
                <td className="p-3 text-[#292929]">{p.customerName}</td>
                <td className="p-3 text-[#6B6B6B]">
                  {p.method.replace(/_/g, ' ')} ({p.gatewayMode})
                </td>
                <td className="p-3 font-semibold text-[#292929]">{p.status}</td>
                <td className="p-3 text-right font-mono font-bold tabular-nums">
                  {formatLkr(p.amount)}
                </td>
                <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                  {p.status !== 'PAID' && (
                    <button
                      type="button"
                      onClick={() => void updateStatus(p.id, 'PAID')}
                      className="px-2.5 py-1 bg-[#15803D] text-white font-semibold"
                    >
                      Mark Paid
                    </button>
                  )}
                  {p.status === 'PAID' && (
                    <button
                      type="button"
                      onClick={() => void updateStatus(p.id, 'REFUNDED')}
                      className="px-2.5 py-1 border border-[#E5E4E4] hover:border-[#E83339] text-[#E83339] font-semibold"
                    >
                      Refund
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCustomersPage() {
  const { authFetch } = useAuth();
  const [customers, setCustomers] = useState<
    Array<User & { orderCount: number; totalSpent: number; orders: Order[] }>
  >([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    authFetch<{ customers: Array<User & { orderCount: number; totalSpent: number; orders: Order[] }> }>(
      '/api/admin/customers'
    )
      .then((r) => setCustomers(r.customers))
      .catch(() => {});
  }, [authFetch]);

  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.fullName.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#292929]">
        Customer Management
      </h1>
      <input
        type="search"
        placeholder="Search customers by name, email, or phone..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="px-3.5 py-2 text-sm bg-white border border-[#E5E4E4] w-full max-w-md"
      />
      <div className="bg-white border border-[#E5E4E4] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#E5E4E4] text-[#6B6B6B]">
              <th className="p-3">Customer</th>
              <th className="p-3">Contact</th>
              <th className="p-3">Vehicle</th>
              <th className="p-3 text-right">Orders</th>
              <th className="p-3 text-right">Lifetime Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E4E4]">
            {filtered.map((c) => (
              <tr key={c.id}>
                <td className="p-3 font-semibold text-[#292929]">{c.fullName}</td>
                <td className="p-3 text-[#6B6B6B]">
                  {c.email}
                  <div className="font-mono">{c.phone}</div>
                </td>
                <td className="p-3 text-[#6B6B6B]">{c.vehicleInfo || '—'}</td>
                <td className="p-3 text-right font-mono tabular-nums">{c.orderCount}</td>
                <td className="p-3 text-right font-mono font-bold tabular-nums">
                  {formatLkr(c.totalSpent)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminEnquiriesPage() {
  const { authFetch } = useAuth();
  const { notify } = useStore();
  const [enquiries, setEnquiries] = useState<ContactEnquiry[]>([]);

  const load = () =>
    authFetch<{ enquiries: ContactEnquiry[] }>('/api/admin/enquiries').then((r) =>
      setEnquiries(r.enquiries)
    );
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setStatus = async (id: string, status: ContactEnquiry['status']) => {
    await authFetch(`/api/admin/enquiries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    notify(`Enquiry marked ${status}.`, 'success');
    await load();
  };

  return (
    <div className="space-y-6">
      <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[#292929]">
        Customer Enquiries
      </h1>
      <div className="space-y-4">
        {enquiries.map((e) => (
          <div key={e.id} className="bg-white border border-[#E5E4E4] p-5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold text-sm text-[#292929]">{e.subject}</p>
              <span className="font-mono text-xs font-semibold text-[#E83339]">{e.status}</span>
            </div>
            <p className="text-xs text-[#6B6B6B]">
              {e.name} · {e.email} · {e.phone} · {e.createdAt.slice(0, 10)}
            </p>
            <p className="text-sm text-[#292929] pt-1">{e.message}</p>
            <div className="pt-2 flex gap-2">
              {e.status !== 'RESOLVED' && (
                <button
                  type="button"
                  onClick={() => void setStatus(e.id, 'RESOLVED')}
                  className="px-3.5 py-1.5 bg-[#292929] text-white text-xs font-semibold"
                >
                  Mark Resolved
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
