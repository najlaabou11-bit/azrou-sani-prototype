import { BillingKpis, CashKpis, DirectionKpis } from "@/domain/queries";
import * as reportingService from "@/services/reportingService";
import { createStore } from "./store";

interface ReportingState {
  billingKpis: BillingKpis | null;
  cashKpis: CashKpis | null;
  directionKpis: DirectionKpis | null;
  loading: boolean;
  error: string | null;
}

const initialState: ReportingState = {
  billingKpis: null,
  cashKpis: null,
  directionKpis: null,
  loading: false,
  error: null,
};

const store = createStore<ReportingState>(initialState);

export const reportingStore = {
  ...store,

  /**
   * Load billing KPIs
   */
  async loadBillingKpis() {
    store.setState({ loading: true, error: null });
    try {
      const billingKpis = await reportingService.getBillingReport();
      store.setState({ billingKpis, loading: false });
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to load billing KPIs",
        loading: false,
      });
    }
  },

  /**
   * Load cash KPIs
   */
  async loadCashKpis() {
    store.setState({ loading: true, error: null });
    try {
      const cashKpis = await reportingService.getCashReport();
      store.setState({ cashKpis, loading: false });
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to load cash KPIs",
        loading: false,
      });
    }
  },

  /**
   * Load direction KPIs
   */
  async loadDirectionKpis() {
    store.setState({ loading: true, error: null });
    try {
      const directionKpis = await reportingService.getDirectionReport();
      store.setState({ directionKpis, loading: false });
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to load direction KPIs",
        loading: false,
      });
    }
  },

  /**
   * Load all dashboard reports
   */
  async loadDashboardReport() {
    store.setState({ loading: true, error: null });
    try {
      const { billing, cash, direction } = await reportingService.getDashboardReport();
      store.setState({
        billingKpis: billing,
        cashKpis: cash,
        directionKpis: direction,
        loading: false,
      });
    } catch (error) {
      store.setState({
        error: error instanceof Error ? error.message : "Failed to load dashboard report",
        loading: false,
      });
    }
  },
};

