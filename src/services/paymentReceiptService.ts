import { supabase } from "@/lib/supabase";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

// Upload helper (FIXED)
async function uploadReceipt(buffer: Uint8Array, fileName: string): Promise<string | null> {
  try {
    console.log("📤 Uploading receipt:", fileName, "Size:", buffer.length);
    
    // Convert Uint8Array → Blob (REQUIRED for Supabase)
    const blob = new Blob([buffer as BlobPart], { type: "application/pdf" });

    const { data, error } = await supabase.storage
      .from("receipts")
      .upload(fileName, blob, {
        contentType: "application/pdf",
        upsert: true
      });

    if (error) {
      console.error("Upload error:", error);
      return null;
    }

    // Retrieve public URL
    const { data: urlData } = supabase.storage
      .from("receipts")
      .getPublicUrl(fileName);

    console.log("📁 Receipt saved successfully:", urlData.publicUrl);
    return urlData.publicUrl;
  } catch (e) {
    console.error("Receipt upload failed:", e);
    return null;
  }
}

export async function generatePaymentReceipt(payment: any, account: any) {
  try {
    console.log("🧾 generatePaymentReceipt() CALLED");
    console.log("Payment object received:", payment);
    console.log("Account object received:", account);

    if (!payment.id || !payment.invoice_id) {
      console.error("❌ Missing critical payment fields:", {
        id: payment.id,
        invoice_id: payment.invoice_id
      });
    }

    if (!account) {
      console.error("❌ Account is NULL inside PDF generation");
      return null;
    }

    ["total_amount", "total_paid", "remaining", "status"].forEach(key => {
      if (account[key] === undefined || account[key] === null) {
        console.error(`⚠ Missing account field: ${key}`, account);
      }
    });

    let pdf;
    try {
      pdf = await PDFDocument.create();
    } catch (err) {
      console.error("❌ PDFDocument.create() failed:", err);
      return null;
    }

    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const page = pdf.addPage([595, 842]); // A4
    const { width } = page.getSize();

    const titleColor = rgb(0.2, 0.2, 0.2);
    const labelColor = rgb(0.35, 0.35, 0.35);
    const valueColor = rgb(0, 0, 0);

    let y = 780;

    // Header
    page.drawText("Reçu de Paiement", {
      x: 50,
      y,
      size: 26,
      font,
      color: titleColor
    });
    y -= 40;

    // Receipt info
    page.drawText(`Reçu ID: ${payment.id}`, { x: 50, y, size: 12, font, color: labelColor });
    y -= 20;
    page.drawText(`Facture: ${payment.invoice_id}`, { x: 50, y, size: 12, font, color: labelColor });
    y -= 30;

    // Payment section
    page.drawText("Détails du Paiement", {
      x: 50,
      y,
      size: 16,
      font,
      color: titleColor
    });
    y -= 25;

    const write = (label: string, value: string) => {
      page.drawText(label, { x: 50, y, size: 13, font, color: labelColor });
      page.drawText(value, { x: 200, y, size: 13, font, color: valueColor });
      y -= 20;
    };

    write("Nom:", payment.name);
    write("Montant:", `${Number(payment.amount).toLocaleString()} DH`);
    write("Méthode:", payment.method);
    write("Date:", new Date(payment.paid_at).toLocaleString());
    write("Notes:", payment.notes || "—");

    y -= 20;

    // Account summary
    page.drawText("Résumé de la Facture", {
      x: 50,
      y,
      size: 16,
      font,
      color: titleColor
    });
    y -= 25;

    write("Montant Total:", `${Number(account.total_amount).toLocaleString()} DH`);
    write("Déjà Payé:", `${Number(account.total_paid).toLocaleString()} DH`);
    write("Reste:", `${Number(account.remaining).toLocaleString()} DH`);
    write("Statut:", account.status);

    y -= 40;

    // Footer
    page.drawText("Merci pour votre paiement.", {
      x: 50,
      y,
      size: 12,
      font,
      color: rgb(0.15, 0.15, 0.15)
    });

    const pdfBytes = await pdf.save();
    const fileName = `receipt_${payment.id}.pdf`;

    return await uploadReceipt(pdfBytes, fileName);
  } catch (err) {
    console.error("❌ Fatal error during receipt generation:", err);
    return null;
  }
}

