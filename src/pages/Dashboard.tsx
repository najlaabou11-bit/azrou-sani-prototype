import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import KPICards from "@/components/logistics/KPICards";
import ClientOrdersTable from "@/components/logistics/ClientOrdersTable";
import FinishedProductsStock from "@/components/logistics/FinishedProductsStock";
import RawMaterialsStock from "@/components/logistics/RawMaterialsStock";
import ProductionFormulas from "@/components/logistics/ProductionFormulas";
import SupplierOrderModal from "@/components/modals/SupplierOrderModal";
import SupplierOrdersTable from "@/components/logistics/SupplierOrdersTable";

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState("logistics");
  const [supplierModalOpen, setSupplierModalOpen] = useState(false);

  return (
    <DashboardLayout>
      <div className="p-8 space-y-8">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Logistique</h2>
          <p className="text-gray-600">
            Gérer les commandes, les livraisons et la production
          </p>
        </div>

        <KPICards />

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 max-w-4xl">
            <TabsTrigger value="logistics">Logistique</TabsTrigger>
            <TabsTrigger value="finished-products">Stock Produits Finis</TabsTrigger>
            <TabsTrigger value="raw-materials">Stock Matières Premières</TabsTrigger>
            <TabsTrigger value="formulas">Formules</TabsTrigger>
          </TabsList>

          <TabsContent value="logistics" className="space-y-6">
            <ClientOrdersTable />
            <SupplierOrdersTable />
          </TabsContent>

          <TabsContent value="finished-products">
            <FinishedProductsStock />
          </TabsContent>

          <TabsContent value="raw-materials" className="space-y-4">
            <div className="flex justify-end">
              <Button onClick={() => setSupplierModalOpen(true)}>
                Nouvelle commande MP
              </Button>
            </div>
            <RawMaterialsStock />
          </TabsContent>

          <TabsContent value="formulas">
            <ProductionFormulas />
          </TabsContent>
        </Tabs>
      </div>

      <SupplierOrderModal 
        open={supplierModalOpen}
        onOpenChange={setSupplierModalOpen}
      />
    </DashboardLayout>
  );
};

export default Dashboard;
