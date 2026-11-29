/**
 * WhatsApp Order & Contact Utilities for DARUL BUSHRA
 * Store number reads from VITE_WHATSAPP_NUMBER (international digits only) with the official store default.
 */

export const DEFAULT_STORE_WHATSAPP_NUMBER = '919020812303'
export const STORE_CONTACT_DISPLAY = '+91 90208 12303'
export const STORE_CONTACT_TEL = '+919020812303'

export function getConfiguredWhatsAppNumber() {
  const env = import.meta.env || {}
  const raw = String(env.VITE_WHATSAPP_NUMBER || DEFAULT_STORE_WHATSAPP_NUMBER).trim()
  const digits = raw.replace(/\D/g, '')
  return digits || DEFAULT_STORE_WHATSAPP_NUMBER
}

export function buildWhatsAppOrderMessage({
  customer,
  items,
  totalBooks,
  totalQuantity,
  totalAmount,
}) {
  const orderLines = items
    .map((item, idx) => {
      const qty = item.quantity || 1
      const price = Number(item.price) || 0
      const subtotal = price * qty
      return [
        `${idx + 1}. ${item.title}`,
        `   Quantity: ${qty}`,
        `   Price: ₹${price}`,
        `   Subtotal: ₹${subtotal}`,
      ].join('\n')
    })
    .join('\n\n')

  return [
    'DARUL BUSHRA – NEW BOOK ORDER',
    '',
    'Customer Details:',
    `Name: ${customer.fullName.trim()}`,
    `Phone: ${customer.phone.trim()}`,
    `Address: ${customer.address.trim()}`,
    `City/District: ${customer.city.trim()}`,
    `PIN Code: ${customer.pinCode.trim()}`,
    '',
    'ORDER DETAILS:',
    '',
    orderLines,
    '',
    `Total Books: ${totalBooks}`,
    `Total Quantity: ${totalQuantity}`,
    `TOTAL AMOUNT: ₹${totalAmount}`,
    '',
    'Order placed through DARUL BUSHRA Website.',
    '',
    'Please confirm the order.',
  ].join('\n')
}

export function buildWhatsAppOrderUrl(phoneDigits, message) {
  const cleanDigits = String(phoneDigits || '').replace(/\D/g, '')
  if (!cleanDigits) {
    throw new Error('Store WhatsApp number is not configured.')
  }
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(message)}`
}
