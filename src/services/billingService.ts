import { Invoice, Payment } from "@/domain/models";
import { invoices, payments } from "@/domain/billing";
import { delay, generateId } from "./utils";

// In-memory billing state
let currentInvoices: Invoice[] = [...invoices];
let currentPayments: Payment[] = [...payments];

/**
 * Get all invoices
 */
export async function getInvoices(): Promise<Invoice[]> {
  await delay();
  return [...currentInvoices];
}

/**
 * Get invoice by ID
 */
export async function getInvoiceById(invoiceId: string): Promise<Invoice | undefined> {
  await delay();
  return currentInvoices.find((inv) => inv.id === invoiceId);
}

/**
 * Create a new invoice
 */
export async function createInvoice(invoice: Omit<Invoice, "id">): Promise<Invoice> {
  await delay();
  const newInvoice: Invoice = {
    ...invoice,
    id: generateId("FAC"),
  };
  currentInvoices.push(newInvoice);
  return newInvoice;
}

/**
 * Update an invoice
 */
export async function updateInvoice(invoiceId: string, updates: Partial<Invoice>): Promise<Invoice> {
  await delay();
  const index = currentInvoices.findIndex((inv) => inv.id === invoiceId);
  if (index === -1) {
    throw new Error(`Invoice ${invoiceId} not found`);
  }
  currentInvoices[index] = { ...currentInvoices[index], ...updates };
  return currentInvoices[index];
}

/**
 * Delete an invoice
 */
export async function deleteInvoice(invoiceId: string): Promise<void> {
  await delay();
  const index = currentInvoices.findIndex((inv) => inv.id === invoiceId);
  if (index === -1) {
    throw new Error(`Invoice ${invoiceId} not found`);
  }
  currentInvoices.splice(index, 1);
}

/**
 * Get all payments
 */
export async function getPayments(): Promise<Payment[]> {
  await delay();
  return [...currentPayments];
}

/**
 * Get payment by ID
 */
export async function getPaymentById(paymentId: string): Promise<Payment | undefined> {
  await delay();
  return currentPayments.find((p) => p.id === paymentId);
}

/**
 * Get payments by invoice ID
 */
export async function getPaymentsByInvoiceId(invoiceId: string): Promise<Payment[]> {
  await delay();
  return currentPayments.filter((p) => p.invoiceId === invoiceId);
}

/**
 * Create a new payment
 */
export async function createPayment(payment: Omit<Payment, "id">): Promise<Payment> {
  await delay();
  const newPayment: Payment = {
    ...payment,
    id: generateId("PAY"),
  };
  currentPayments.push(newPayment);
  return newPayment;
}

/**
 * Update a payment
 */
export async function updatePayment(paymentId: string, updates: Partial<Payment>): Promise<Payment> {
  await delay();
  const index = currentPayments.findIndex((p) => p.id === paymentId);
  if (index === -1) {
    throw new Error(`Payment ${paymentId} not found`);
  }
  currentPayments[index] = { ...currentPayments[index], ...updates };
  return currentPayments[index];
}

/**
 * Delete a payment
 */
export async function deletePayment(paymentId: string): Promise<void> {
  await delay();
  const index = currentPayments.findIndex((p) => p.id === paymentId);
  if (index === -1) {
    throw new Error(`Payment ${paymentId} not found`);
  }
  currentPayments.splice(index, 1);
}

