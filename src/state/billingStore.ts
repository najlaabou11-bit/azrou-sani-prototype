import { Invoice, Payment } from "@/domain/models";
import * as billingService from "@/services/billingService";
import { createStore } from "./store";

interface BillingState {
  invoices: Invoice[];
  payments: Payment[];
  loading: boolean;
  error: string | null;
}

const initialState: BillingState = {
  invoices: [],
  payments: [],
  loading: false,
  error: null,
};

const store = createStore<BillingState>(initialState);

export const billingStore = {
  ...store,

  /**
   * Load all invoices
   */
  async loadInvoices() {
    store.setState({ loading: true, error: null });
    try {
      const invoices = await billingService.getInvoices();
      store.setState({ invoices, loading: false });
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to load invoices",
        loading: false,
      });
    }
  },

  /**
   * Load all payments
   */
  async loadPayments() {
    store.setState({ loading: true, error: null });
    try {
      const payments = await billingService.getPayments();
      store.setState({ payments, loading: false });
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to load payments",
        loading: false,
      });
    }
  },

  /**
   * Create a new invoice
   */
  async addInvoice(invoice: Omit<Invoice, "id">) {
    store.setState({ loading: true, error: null });
    try {
      const newInvoice = await billingService.createInvoice(invoice);
      store.setState({
        invoices: [...store.getState().invoices, newInvoice],
        loading: false,
      });
      return newInvoice;
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to create invoice",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Update an invoice
   */
  async updateInvoice(invoiceId: string, updates: Partial<Invoice>) {
    store.setState({ loading: true, error: null });
    try {
      const updatedInvoice = await billingService.updateInvoice(invoiceId, updates);
      store.setState({
        invoices: store.getState().invoices.map((inv) => (inv.id === invoiceId ? updatedInvoice : inv)),
        loading: false,
      });
      return updatedInvoice;
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to update invoice",
        loading: false,
      });
      throw error;
    }
  },

  /**
   * Create a new payment
   */
  async addPayment(payment: Omit<Payment, "id">) {
    store.setState({ loading: true, error: null });
    try {
      const newPayment = await billingService.createPayment(payment);
      store.setState({
        payments: [...store.getState().payments, newPayment],
        loading: false,
      });
      return newPayment;
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to create payment",
        loading: false,
      });
      throw error;
    }
  },
};

