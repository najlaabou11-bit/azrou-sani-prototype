import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export async function generateInvoicePdf(invoice: any, details: any) {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595, 842]); // A4
  const { height } = page.getSize();

  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const draw = (
    text: string,
    x: number,
    y: number,
    size = 12,
    f = font
  ) => {
    page.drawText(text, {
      x,
      y: height - y,
      size,
      font: f,
      color: rgb(0, 0, 0),
    });
  };

  // HEADER
  draw("AZROU SANI", 40, 40, 18, bold);
  draw("Ait Hamou Hamade, Ait Yacoub", 40, 60);
  draw("Commune Ben Samin", 40, 80);
  draw("Centre Boîte Postale 1174 – Ben Smim", 40, 100);
  draw("ICE: 000231336000049", 40, 120);

  // INVOICE INFO
  draw("FACTURE", 400, 40, 20, bold);
  draw(`Facture n°: ${invoice.invoice_number}`, 400, 70);
  draw(
    `Date: ${new Date(invoice.validated_at).toLocaleDateString("fr-FR")}`,
    400,
    90
  );

  // NAME (client or supplier)
  draw(invoice.source_type === "client" ? "Client" : "Fournisseur", 40, 160, 14, bold);
  draw(invoice.name, 40, 180);

  // TABLE HEADERS
  draw("DESCRIPTION", 40, 240, 12, bold);
  draw("QUANTITÉ", 200, 240, 12, bold);
  draw("PRIX UNIT. HT", 300, 240, 12, bold);
  draw("MONTANT HT", 430, 240, 12, bold);

  // SINGLE LINE ITEM
  const qty = details?.quantity || 1;
  const unit = details?.unit_price || invoice.montant_brut;
  const montantHT = qty * unit;
  const tva = montantHT * 0.2;
  const totalTTC = montantHT + tva;

  draw("Commande", 40, 270);
  draw(String(qty), 200, 270);
  draw(`${unit} DH`, 300, 270);
  draw(`${montantHT} DH`, 430, 270);

  // TOTALS
  draw(`Total HT: ${montantHT} MAD`, 40, 330, 12, bold);
  draw(`TVA (20%): ${tva.toFixed(2)} MAD`, 40, 350, 12, bold);
  draw(`Total TTC: ${totalTTC.toFixed(2)} MAD`, 40, 370, 14, bold);

  return await pdfDoc.save();
}

