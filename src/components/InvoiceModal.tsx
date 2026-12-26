import React from 'react';
import { Download, Printer, X } from 'lucide-react';
import type { InvoiceRecord } from '../types';

interface InvoiceModalProps {
  invoice: InvoiceRecord | null;
  onClose: () => void;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function downloadInvoiceDocument(invoice: InvoiceRecord): void {
  const rowsHtml = invoice.items
    .map(
      (it) => `
      <tr>
        <td style="padding:10px;border-bottom:1px solid #dce6de;">
          <strong>${escapeHtml(it.title)}</strong>
          ${it.packSize ? `<div style="font-size:11px;color:#55665c;">${escapeHtml(it.packSize)}</div>` : ''}
        </td>
        <td style="padding:10px;border-bottom:1px solid #dce6de;text-align:center;">${it.quantity}</td>
        <td style="padding:10px;border-bottom:1px solid #dce6de;text-align:right;">Rs. ${it.price.toLocaleString()}</td>
        <td style="padding:10px;border-bottom:1px solid #dce6de;text-align:right;"><strong>Rs. ${(it.price * it.quantity).toLocaleString()}</strong></td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Invoice ${escapeHtml(invoice.invoiceNumber)} — Karar Matab</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #101f16; padding: 32px; background: #fff; max-width: 800px; margin: 0 auto; }
    .header { display: flex; justify-content: space-between; border-bottom: 3px solid #054223; padding-bottom: 18px; margin-bottom: 24px; }
    .brand { color: #054223; font-size: 26px; font-weight: 900; }
    .meta { text-align: right; font-size: 13px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-bottom: 24px; font-size: 13px; }
    .box { background: #f4faf6; border: 1px solid #dce6de; border-radius: 10px; padding: 14px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 20px; }
    th { background: #054223; color: #fff; padding: 10px; text-align: left; }
    .totals { max-width: 320px; margin-left: auto; font-size: 13px; }
    .totals div { display: flex; justify-content: space-between; padding: 6px 0; }
    .grand { font-size: 17px; font-weight: 900; color: #054223; border-top: 2px solid #054223; padding-top: 10px; margin-top: 6px; }
    @media print { .no-print { display: none; } body { padding: 12px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">Karar Matab Dawakhana</div>
      <div style="font-size:12px;color:#55665c;margin-top:4px;">100% Pure Unani Herbal Formulations<br/>14-B Main Market, Gulberg II, Lahore · Phone: 0305-8886882<br/>support@kararmatab.com</div>
    </div>
    <div class="meta">
      <div style="font-size:18px;font-weight:900;color:#054223;">INVOICE</div>
      <div><strong>Invoice #:</strong> ${escapeHtml(invoice.invoiceNumber)}</div>
      <div><strong>Order ID:</strong> #${escapeHtml(invoice.orderId)}</div>
      <div><strong>Date:</strong> ${escapeHtml(invoice.invoiceDate)}</div>
      <div><strong>Payment:</strong> ${escapeHtml(invoice.paymentMethod)}</div>
    </div>
  </div>
  <div class="grid">
    <div class="box">
      <div style="font-weight:800;color:#054223;margin-bottom:6px;">Bill To</div>
      <div><strong>${escapeHtml(invoice.billingAddress.name)}</strong></div>
      <div>${escapeHtml(invoice.billingAddress.address)}</div>
      <div>${escapeHtml(invoice.billingAddress.city)}</div>
      <div>${escapeHtml(invoice.billingAddress.phone)}</div>
      ${invoice.customerEmail ? `<div>${escapeHtml(invoice.customerEmail)}</div>` : ''}
    </div>
    <div class="box">
      <div style="font-weight:800;color:#054223;margin-bottom:6px;">Ship To</div>
      <div><strong>${escapeHtml(invoice.shippingAddress.name)}</strong></div>
      <div>${escapeHtml(invoice.shippingAddress.address)}</div>
      <div>${escapeHtml(invoice.shippingAddress.city)}${invoice.shippingAddress.province ? `, ${escapeHtml(invoice.shippingAddress.province)}` : ''}${invoice.shippingAddress.country ? `, ${escapeHtml(invoice.shippingAddress.country)}` : ''}</div>
      <div>${escapeHtml(invoice.shippingAddress.phone)}</div>
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th>Product</th>
        <th style="text-align:center;">Qty</th>
        <th style="text-align:right;">Unit Price</th>
        <th style="text-align:right;">Line Total</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="totals">
    <div><span>Subtotal</span><span>Rs. ${invoice.subtotal.toLocaleString()}</span></div>
    <div><span>Shipping Charges</span><span>${invoice.shippingCharges === 0 ? 'FREE' : `Rs. ${invoice.shippingCharges.toLocaleString()}`}</span></div>
    ${invoice.discount > 0 ? `<div style="color:#054223;font-weight:700;"><span>Discount</span><span>- Rs. ${invoice.discount.toLocaleString()}</span></div>` : ''}
    <div><span>Tax (GST)</span><span>Rs. ${invoice.tax.toLocaleString()}</span></div>
    <div class="grand"><span>Grand Total</span><span>Rs. ${invoice.grandTotal.toLocaleString()}</span></div>
  </div>
  <div style="margin-top:32px;font-size:11px;color:#707971;text-align:center;border-top:1px solid #dce6de;padding-top:12px;">
    Thank you for choosing Karar Matab Dawakhana. Keep this invoice for warranty, returns, or order verification.
  </div>
  <div class="no-print" style="margin-top:20px;text-align:center;">
    <button onclick="window.print()" style="background:#054223;color:#fff;border:none;padding:10px 20px;border-radius:8px;font-weight:700;cursor:pointer;">Save as PDF / Print</button>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${invoice.invoiceNumber}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const InvoiceModal: React.FC<InvoiceModalProps> = ({
  invoice,
  onClose,
}) => {
  if (!invoice) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto print:bg-white print:p-0">
      <div className="bg-white rounded-2xl border border-[#dce6de] max-w-3xl w-full shadow-2xl overflow-hidden print:border-0 print:shadow-none">
        {/* Toolbar (hidden when printing) */}
        <div className="bg-[#054223] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="text-xs sm:text-sm font-extrabold">
            Invoice {invoice.invoiceNumber} · Order #{invoice.orderId}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => downloadInvoiceDocument(invoice)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f6c431] hover:bg-[#ffdb66] text-[#101f16] text-xs font-extrabold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF / HTML</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="p-1.5 rounded-lg hover:bg-white/15"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Body */}
        <div className="p-6 sm:p-8 flex flex-col gap-6 text-[#101f16]">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#054223] pb-5">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#054223] text-[#f6c431] font-display-serif font-extrabold text-lg flex items-center justify-center">
                  KM
                </div>
                <div>
                  <h2 className="font-display-serif text-xl font-extrabold text-[#054223]">
                    Karar Matab Dawakhana
                  </h2>
                  <p className="text-[11px] text-[#55665c]">
                    100% Pure Unani Herbal Remedies
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-[#55665c] mt-2 leading-relaxed">
                14-B Main Market, Gulberg II, Lahore, Pakistan<br />
                Phone: 0305-8886882 · Email: support@kararmatab.com
              </p>
            </div>

            <div className="text-xs sm:text-right flex flex-col gap-0.5">
              <span className="text-lg font-extrabold text-[#054223] tracking-wide">
                TAX INVOICE
              </span>
              <span>
                <strong>Invoice #:</strong> {invoice.invoiceNumber}
              </span>
              <span>
                <strong>Order ID:</strong> #{invoice.orderId}
              </span>
              <span>
                <strong>Date:</strong> {invoice.invoiceDate}
              </span>
              <span>
                <strong>Payment:</strong> {invoice.paymentMethod}
              </span>
            </div>
          </div>

          {/* Billing & Shipping */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl bg-[#f4faf6] border border-[#dce6de] p-3.5">
              <h3 className="font-extrabold text-[#054223] uppercase text-[10px] tracking-wider mb-1">
                Billing Address
              </h3>
              <p className="font-extrabold text-[#101f16]">
                {invoice.billingAddress.name}
              </p>
              <p className="text-[#404942]">{invoice.billingAddress.address}</p>
              <p className="text-[#404942]">{invoice.billingAddress.city}</p>
              <p className="text-[#404942]">{invoice.billingAddress.phone}</p>
              {invoice.customerEmail ? (
                <p className="text-[#55665c]">{invoice.customerEmail}</p>
              ) : null}
            </div>

            <div className="rounded-xl bg-[#f4faf6] border border-[#dce6de] p-3.5">
              <h3 className="font-extrabold text-[#054223] uppercase text-[10px] tracking-wider mb-1">
                Shipping Address
              </h3>
              <p className="font-extrabold text-[#101f16]">
                {invoice.shippingAddress.name}
              </p>
              <p className="text-[#404942]">{invoice.shippingAddress.address}</p>
              <p className="text-[#404942]">
                {invoice.shippingAddress.city}
                {invoice.shippingAddress.province
                  ? `, ${invoice.shippingAddress.province}`
                  : ''}
                {invoice.shippingAddress.country
                  ? `, ${invoice.shippingAddress.country}`
                  : ''}
              </p>
              <p className="text-[#404942]">{invoice.shippingAddress.phone}</p>
            </div>
          </div>

          {/* Line Items */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-[#054223] text-white">
                  <th className="py-2.5 px-3 font-extrabold rounded-tl-lg">Product</th>
                  <th className="py-2.5 px-3 font-extrabold text-center">Qty</th>
                  <th className="py-2.5 px-3 font-extrabold text-right">Unit Price</th>
                  <th className="py-2.5 px-3 font-extrabold text-right rounded-tr-lg">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dce6de]">
                {invoice.items.map((it, idx) => (
                  <tr key={`${it.id}-${idx}`}>
                    <td className="py-2.5 px-3">
                      <p className="font-bold text-[#101f16]">{it.title}</p>
                      {it.packSize ? (
                        <p className="text-[10px] text-[#707971]">{it.packSize}</p>
                      ) : null}
                    </td>
                    <td className="py-2.5 px-3 text-center tabular-nums">
                      {it.quantity}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">
                      Rs. {it.price.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold tabular-nums">
                      Rs. {(it.price * it.quantity).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="flex flex-col gap-1.5 text-xs max-w-xs w-full ml-auto tabular-nums">
            <div className="flex justify-between text-[#404942]">
              <span>Subtotal</span>
              <span>Rs. {invoice.subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-[#404942]">
              <span>Shipping Charges</span>
              <span className="font-bold text-[#054223]">
                {invoice.shippingCharges === 0
                  ? 'FREE'
                  : `Rs. ${invoice.shippingCharges.toLocaleString()}`}
              </span>
            </div>
            {invoice.discount > 0 ? (
              <div className="flex justify-between text-[#054223] font-bold">
                <span>Discount</span>
                <span>- Rs. {invoice.discount.toLocaleString()}</span>
              </div>
            ) : null}
            <div className="flex justify-between text-[#404942]">
              <span>Tax (GST)</span>
              <span>Rs. {invoice.tax.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-[#054223] border-t-2 border-[#054223] pt-2 mt-1">
              <span>Grand Total</span>
              <span>Rs. {invoice.grandTotal.toLocaleString()}</span>
            </div>
          </div>

          <p className="text-[11px] text-[#707971] text-center border-t border-[#e5ece7] pt-3">
            Thank you for shopping with Karar Matab Dawakhana. Use your browser&apos;s &ldquo;Save as PDF&rdquo; inside Print to save an official PDF copy.
          </p>
        </div>
      </div>
    </div>
  );
};
