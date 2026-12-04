"use client";

import type React from "react";

import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  FileSpreadsheet,
  RotateCcw,
  FileText,
  Link2,
  Download,
  CheckCircle2,
  CircleDashed,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { FileDropzone } from "@/components/file-dropzone";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { InstallAppButton } from "@/components/install-app-button";
import { Logo } from "@/components/logo";
import { HsnAssignForm } from "@/components/hsn-assign-form";
import { SalesTable, type SalesRow } from "@/components/sales-table";
import * as XLSX from "xlsx";

type TableRow = SalesRow;

interface BillData {
  date: string;
  billNo: string;
  partyName: string;
  gstNo: string;
  outOfState: string;
  gross: string;
  discAmt: string;
  others: string;
  adjAmt: string;
  cnAmt: string;
  gstAmt: string;
  tcs: string;
  saCnAmt: string;
  saReamt: string;
  roundOff: string;
  net: string;
  fivePercentTax: string;
  twopointfivePercentSGst: string;
  twopointfivePercentCGst: string;
  twelevePercentGst: string;
  sixPecentSGSt: string;
  sixPercentCGST: string;
  eighteenPercentGst: string;
  ninePercentSGst: string;
  ninePercentCGst: string;
  hsnCode?: string;
}

/** Resolves after the browser has painted, so a loader shows before blocking work. */
const waitForPaint = () =>
  new Promise<void>((resolve) =>
    requestAnimationFrame(() => setTimeout(resolve, 0))
  );

export default function SalesReportManager() {
  const [tableData, setTableData] = useState<TableRow[]>([]);
  const [data2, setData2] = useState<BillData[]>([]);
  const [products, setProducts] = useState<string[]>([]);
  const [mapLoading, setMapLoading] = useState<boolean>(false);
  // Current import step per upload box (null = idle), shown as a loader
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [importStatus2, setImportStatus2] = useState<string | null>(null);
  // Ignores a lookup response if a newer report was imported meanwhile
  const importIdRef = useRef(0);
  const [storeInfo, setStoreInfo] = useState({
    name: "",
    address: "",
    mobile: "",
    reportTitle: "",
    dateRange: "",
  });

  const handleFileUpload = async (file: File) => {
    setImportStatus("Reading file...");
    try {
      const html = await file.text();
      setImportStatus("Processing rows...");
      await waitForPaint(); // let the loader render before the heavy parsing
      const productList = parseHTMLTable(html);

      if (productList.length === 0) {
        toast.warning("No product rows found in this file", {
          description: "Make sure it's the sales report with product details.",
        });
        return;
      }

      setImportStatus("Applying saved HSN codes...");
      await applySavedHsnCodes(productList);
    } catch (err) {
      console.error("Failed to import report:", err);
      toast.error("Couldn't import this file", {
        description: "Make sure it's a sales report exported as HTML.",
      });
    } finally {
      setImportStatus(null);
    }
  };

  const handleFileUpload2 = async (file: File) => {
    setImportStatus2("Reading file...");
    try {
      const html = await file.text();
      setImportStatus2("Processing bills...");
      await waitForPaint();
      const count = parseHTMLTable2(html);

      if (count === 0) {
        toast.warning("No bills found in this file", {
          description: "Make sure it's the sales report without product details.",
        });
      } else {
        toast.success(`Imported ${count} bills`);
      }
    } catch (err) {
      console.error("Failed to import bill report:", err);
      toast.error("Couldn't import this file", {
        description: "Make sure it's a sales report exported as HTML.",
      });
    } finally {
      setImportStatus2(null);
    }
  };

  const parseHTMLTable2 = (html: string) => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    const row = doc.querySelectorAll("table tbody tr");
    const bills: BillData[] = [];

    row.forEach((item, index) => {
      if (index === 0) return;

      const cells = item.querySelectorAll("td");

      bills.push({
        date: cells[0]?.textContent?.trim() || "",
        billNo: cells[1]?.textContent?.trim() || "",
        partyName: cells[2]?.textContent?.trim() || "",
        gstNo: cells[3]?.textContent?.trim() || "",
        outOfState: cells[4]?.textContent?.trim() || "",
        gross: cells[5]?.textContent?.trim() || "",
        discAmt: cells[6]?.textContent?.trim() || "",
        others: cells[7]?.textContent?.trim() || "",
        adjAmt: cells[8]?.textContent?.trim() || "",
        cnAmt: cells[9]?.textContent?.trim() || "",
        gstAmt: cells[10]?.textContent?.trim() || "",
        tcs: cells[11]?.textContent?.trim() || "",
        saCnAmt: cells[12]?.textContent?.trim() || "",
        saReamt: cells[13]?.textContent?.trim() || "",
        roundOff: cells[14]?.textContent?.trim() || "",
        net: cells[15]?.textContent?.trim() || "",
        fivePercentTax: cells[16]?.textContent?.trim() || "",
        twopointfivePercentSGst: cells[17]?.textContent?.trim() || "",
        twopointfivePercentCGst: cells[18]?.textContent?.trim() || "",
        twelevePercentGst: cells[19]?.textContent?.trim() || "",
        sixPecentSGSt: cells[20]?.textContent?.trim() || "",
        sixPercentCGST: cells[21]?.textContent?.trim() || "",
        eighteenPercentGst: cells[22]?.textContent?.trim() || "",
        ninePercentSGst: cells[23]?.textContent?.trim() || "",
        ninePercentCGst: cells[24]?.textContent?.trim() || "",
      });
    });

    // Replace (not append to) the previous import, and let React re-render
    setData2(bills);
    return bills.length;
  };

  const parseHTMLTable = (html: string) => {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    // Extract store information
    const paragraphs = doc.querySelectorAll("p");
    if (paragraphs.length > 0) {
      const pText = paragraphs[0].textContent || "";
      const lines = pText.split("\n").filter((line) => line.trim());
      setStoreInfo({
        name: lines[0]?.trim() || "",
        address: lines.slice(1, -3).join(", ").trim() || "",
        mobile: lines[lines.length - 3]?.trim() || "",
        reportTitle: lines[lines.length - 2]?.trim() || "",
        dateRange: lines[lines.length - 1]?.trim() || "",
      });
    }

    // Extract table data
    const rows = doc.querySelectorAll("table tbody tr");
    const data: TableRow[] = [];
    const productSet = new Set<string>();

    rows.forEach((row, index) => {
      if (index === 0) return; // Skip header row

      const cells = row.querySelectorAll("td");
      if (cells.length >= 13) {
        const product = cells[9]?.textContent?.trim() || "";
        if (product) productSet.add(product);

        data.push({
          srNo: cells[0]?.textContent?.trim() || "-",
          date: cells[1]?.textContent?.trim() || "-",
          vchNo: cells[2]?.textContent?.trim() || "-",
          patient: cells[3]?.textContent?.trim() || "-",
          patientAddr: cells[4]?.textContent?.trim() || "-",
          patientMobile: cells[5]?.textContent?.trim() || "-",
          doctor: cells[6]?.textContent?.trim() || "-",
          doctorAddr: cells[7]?.textContent?.trim() || "-",
          doctorTelephone: cells[8]?.textContent?.trim() || "-",
          product: product,
          qty: cells[10]?.textContent?.trim() || "-",
          unit: cells[11]?.textContent?.trim() || "-",
          batch: cells[12]?.textContent?.trim() || "-",
          hsnCode: cells[13]?.textContent?.trim() || "-",
        });
      }
    });

    setTableData(data);
    const productList = Array.from(productSet).sort();
    setProducts(productList);
    return productList;
  };

  /** Fetch HSN codes saved earlier for these products and apply them to the table. */
  const applySavedHsnCodes = async (productList: string[]) => {
    const importId = ++importIdRef.current;
    if (productList.length === 0) return;

    try {
      const res = await fetch("/api/product-hsn/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ products: productList }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Lookup failed");
      if (importId !== importIdRef.current) return; // a newer report was imported

      const codes: Record<string, string> = body.codes ?? {};
      const matched = Object.keys(codes).length;
      if (matched > 0) {
        setTableData((prev) =>
          prev.map((row) =>
            codes[row.product] ? { ...row, hsnCode: codes[row.product] } : row
          )
        );
      }
      toast.success(
        matched > 0
          ? `Applied saved HSN codes to ${matched} of ${productList.length} products`
          : "No saved HSN codes found for this report's products"
      );
    } catch (err) {
      console.error("Failed to load saved HSN codes:", err);
      if (importId === importIdRef.current) {
        toast.error("Couldn't load saved HSN codes", {
          description: "You can still assign codes manually.",
        });
      }
    }
  };

  /**
   * Save the HSN code for the selected products to the database, then apply it
   * to the table. Returns false if saving failed (the form keeps its input).
   * Stable reference so the memoized HSN form doesn't re-render needlessly.
   */
  const handleApplyHSN = useCallback(
    async (selectedProducts: string[], hsnCode: string): Promise<boolean> => {
      try {
        const res = await fetch("/api/product-hsn", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ products: selectedProducts, hsnCode }),
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error || "Save failed");

        const selected = new Set(selectedProducts);
        setTableData((prev) =>
          prev.map((row) =>
            selected.has(row.product) ? { ...row, hsnCode } : row
          )
        );

        const n = selectedProducts.length;
        toast.success(`HSN ${hsnCode} saved for ${n} product${n > 1 ? "s" : ""}`, {
          description:
            body.updated > 0
              ? `${body.updated} updated, ${body.created} new. Future imports will use this code.`
              : "Future imports will use this code automatically.",
        });
        return true;
      } catch (err) {
        console.error("Failed to save HSN code:", err);
        toast.error("Couldn't save HSN code", {
          description: err instanceof Error ? err.message : "Please try again.",
        });
        return false;
      }
    },
    []
  );

  const downloadHTML = () => {
    const htmlContent = generateHTMLTable();
    const blob = new Blob([htmlContent], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sales-report.html";
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadHTML2 = () => {
    MapHsn();
    const htmlContent = generateHTMLTable2();
    const blob = new Blob([htmlContent], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sales-report.html";
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadExcel = () => {
    const ws = XLSX.utils.json_to_sheet(
      tableData.map((row) => ({
        "Sr No": row.srNo,
        Date: row.date,
        "Vch No": row.vchNo,
        Patient: row.patient,
        "Patient Address": row.patientAddr,
        "Patient Mobile": row.patientMobile,
        Doctor: row.doctor,
        "Doctor Address": row.doctorAddr,
        "Doctor Telephone": row.doctorTelephone,
        Product: row.product,
        Qty: row.qty,
        Unit: row.unit,
        Batch: row.batch,
        "HSN Code": row.hsnCode || "",
      }))
    );

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sales Report");

    // Generate binary string and create blob for browser download
    const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([wbout], { type: "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sales-report.xlsx";
    a.click();
    URL.revokeObjectURL(url);
  };

  const generateHTMLTable = () => {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${storeInfo.reportTitle}</title>
  <style>
    body { font-family: Arial, sans-serif; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #000; padding: 8px; text-align: left; }
    th { background-color: #f2f2f2; }
    .header { text-align: center; margin-bottom: 20px; }
  </style>
</head>
<body>
  <div class="header">
    <h2>${storeInfo.name}</h2>
    <p>${storeInfo.address}</p>
    <p>${storeInfo.mobile}</p>
    <h3>${storeInfo.reportTitle}</h3>
    <p>${storeInfo.dateRange}</p>
  </div>
  <table>
    <thead>
      <tr>
        <th>Sr No</th>
        <th>Date</th>
        <th>Vch No</th>
        <th>Patient</th>
        <th>Patient Address</th>
        <th>Patient Mobile</th>
        <th>Doctor</th>
        <th>Doctor Address</th>
        <th>Doctor Telephone</th>
        <th>Product</th>
        <th>Qty</th>
        <th>Unit</th>
        <th>Batch</th>
        <th>HSN Code</th>
      </tr>
    </thead>
    <tbody>
      ${tableData
        .map(
          (row) => `
        <tr>
          <td>${row.srNo}</td>
          <td>${row.date}</td>
          <td>${row.vchNo}</td>
          <td>${row.patient}</td>
          <td>${row.patientAddr}</td>
          <td>${row.patientMobile}</td>
          <td>${row.doctor}</td>
          <td>${row.doctorAddr}</td>
          <td>${row.doctorTelephone}</td>
          <td>${row.product}</td>
          <td>${row.qty}</td>
          <td>${row.unit}</td>
          <td>${row.batch}</td>
          <td>${row.hsnCode || ""}</td>
        </tr>
      `
        )
        .join("")}
    </tbody>
  </table>
</body>
</html>
    `;
  };
  const generateHTMLTable2 = () => {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${storeInfo.reportTitle}</title>
  <style>
    body { font-family: Arial, sans-serif; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border: 1px solid #000; padding: 8px; text-align: left; }
    th { background-color: #f2f2f2; }
    .header { text-align: center; margin-bottom: 20px; }
  </style>
</head>
<body>
  <div class="header">
    <h2>${storeInfo.name}</h2>
    <p>${storeInfo.address}</p>
    <p>${storeInfo.mobile}</p>
    <h3>${storeInfo.reportTitle}</h3>
    <p>${storeInfo.dateRange}</p>
  </div>
  <table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Bill No</th>
        <th>Party Name</th>
        <th>Gst No </th>
        <th>Out of State</th>
        <th>Gross</th>
        <th>Disc Amt</th>
        <th>Others</th>
        <th>Adj Amt</th>
        <th>CN Amt</th>
        <th>Gst Amt</th>
        <th>TCS</th>
        <th>SaCNAdjAmt</th>
        <th>SaRe Amt</th>
        <th>Round Off</th>
        <th>Net</th>
        <th>5% Taxable</th>
        <th>2.5% SGST Tax</th>
        <th>2.5% CGST Tax</th>
        <th>12% Taxable</th>
        <th>6% SGST Tax</th>
        <th>6% CGST Tax</th>
        <th>18% Taxable</th>
        <th>9% SGST TAX</th>
        <th>9% CGST Tax</th>
        <th>HSN Code</th>


      </tr>
    </thead>
    <tbody>
      ${data2
        .map(
          (row) => `
        <tr>
          <td>${row.date}</td>
          <td>${row.billNo}</td>
          <td>${row.partyName}</td>

          <td>${row.gstNo}</td>
          <td>${row.outOfState}</td>
          <td>${row.gross}</td>

          <td>${row.discAmt}</td>
          <td>${row.others}</td>
          <td>${row.adjAmt}</td>

          <td>${row.cnAmt}</td>
          <td>${row.gstAmt}</td>
          <td>${row.tcs}</td>

          <td>${row.saCnAmt}</td>
          <td>${row.saReamt}</td>
          <td>${row.roundOff}</td>
          <td>${row.net}</td>

          <td>${row.fivePercentTax}</td>
          <td>${row.twopointfivePercentSGst}</td>
          <td>${row.twopointfivePercentCGst}</td>

          <td>${row.twelevePercentGst}</td>
          <td>${row.sixPecentSGSt}</td>
          <td>${row.sixPercentCGST}</td>

          <td>${row.eighteenPercentGst}</td>
          <td>${row.ninePercentSGst}</td>
          <td>${row.ninePercentCGst}</td>

          <td>${row.hsnCode}</td>
        </tr>
      `
        )
        .join("")}
    </tbody>
  </table>
</body>
</html>
    `;
  };

  const downloadExcel2 = () => {
    const ws = XLSX.utils.json_to_sheet(
      data2.map((row) => ({
        Date: row.date,
        "Bill No": row.billNo,
        "Party Name": row.partyName,
        "GST No": row.gstNo,
        "Out of State": row.outOfState,
        Gross: row.gross,
        "Disc Amt": row.discAmt,
        Others: row.others,
        "Adj Amt": row.adjAmt,
        "CN Amt": row.cnAmt,
        "GST Amt": row.gstAmt,
        TCS: row.tcs,
        "SaCN Adj Amt": row.saCnAmt,
        "SaRe Amt": row.saReamt,
        "Round Off": row.roundOff,
        Net: row.net,
        "5% Taxable": row.fivePercentTax,
        "2.5% SGST Tax": row.twopointfivePercentSGst,
        "2.5% CGST Tax": row.twopointfivePercentCGst,
        "12% Taxable": row.twelevePercentGst,
        "6% SGST Tax": row.sixPecentSGSt,
        "6% CGST Tax": row.sixPercentCGST,
        "18% Taxable": row.eighteenPercentGst,
        "9% SGST Tax": row.ninePercentSGst,
        "9% CGST Tax": row.ninePercentCGst,
        "HSN Code": Array.isArray(row.hsnCode)
          ? row.hsnCode.join(", ")
          : row.hsnCode ?? "",
      }))
    );

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sales Report");

    // Generate binary string and create blob for browser download
    const wbout = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    const blob = new Blob([wbout], { type: "application/octet-stream" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "sales-report.xlsx";
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetTable = () => {
    setTableData([]);
    setProducts([]);
    setStoreInfo({
      name: "",
      address: "",
      mobile: "",
      reportTitle: "",
      dateRange: "",
    });
  };


  const MapHsn = () => {
    setMapLoading(true);

    data2.forEach((item) => {
      const hsnData = tableData.filter((items) => items.vchNo === item.billNo);

      const hsnArr = hsnData.map((el) => el.hsnCode);

      item.hsnCode = hsnArr.join(", ");
    });

    console.log("mapped data2", data2);
    setMapLoading(false);
  };

  // Derived data, recomputed only when the table or product list changes
  const hsnByProduct = useMemo(() => {
    const map = new Map<string, string>();
    for (const row of tableData) {
      if (row.hsnCode && row.hsnCode !== "-" && !map.has(row.product)) {
        map.set(row.product, row.hsnCode);
      }
    }
    return map;
  }, [tableData]);

  const uniqueProductsWithHSN = useMemo(
    () => Array.from(hsnByProduct.keys()),
    [hsnByProduct]
  );
  const productsWithoutHSN = useMemo(
    () => products.filter((p) => !hsnByProduct.has(p)),
    [products, hsnByProduct]
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="flex items-center gap-4">
            <Logo className="size-12 drop-shadow-sm" />
            <div className="space-y-1">
              <h1 className="text-3xl font-bold tracking-tight">
                Sales Report Manager
              </h1>
              <p className="text-muted-foreground">
                Upload, manage HSN codes, and export your sales data
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <InstallAppButton />
            <ThemeSwitcher />
            {tableData.length > 0 && (
              <Button variant="outline" onClick={resetTable}>
                <RotateCcw />
                Reset
              </Button>
            )}
          </div>
        </div>

        {/* Upload Section */}
        <Card>
          <CardHeader>
            <CardTitle>Upload Sales Reports</CardTitle>
            <CardDescription>
              Drop your exported HTML sales reports below to get started
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <FileDropzone
                title="Sales report with product details"
                description="Used to assign HSN codes per product"
                onFileSelect={handleFileUpload}
                loading={importStatus !== null}
                loadingText={importStatus ?? undefined}
              />
              <FileDropzone
                title="Sales report without product details"
                description="Bill-wise summary that HSN codes are mapped onto"
                onFileSelect={handleFileUpload2}
                loading={importStatus2 !== null}
                loadingText={importStatus2 ?? undefined}
              />
            </div>
            {tableData.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Badge variant="secondary">{tableData.length} rows loaded</Badge>
                <Badge variant="secondary">{products.length} products</Badge>
              </div>
            )}
          </CardContent>
        </Card>

        {tableData.length > 0 && (
          <>
            <div className="grid gap-6 lg:grid-cols-3">
              {/* HSN Code Form */}
              <HsnAssignForm
                className="lg:col-span-2"
                products={products}
                hsnByProduct={hsnByProduct}
                onApply={handleApplyHSN}
              />

              {/* Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>Summary</CardTitle>
                  <CardDescription>
                    {storeInfo.reportTitle || "Current report"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Rows</span>
                    <span className="font-medium">{tableData.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Products</span>
                    <span className="font-medium">{products.length}</span>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <CheckCircle2 className="size-4 text-emerald-500" />
                      With HSN
                    </span>
                    <span className="font-medium">
                      {uniqueProductsWithHSN.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <CircleDashed className="size-4 text-amber-500" />
                      Without HSN
                    </span>
                    <span className="font-medium">
                      {productsWithoutHSN.length}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Product Status */}
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <CheckCircle2 className="size-4 text-emerald-500" />
                    Products with HSN Code
                    <Badge variant="secondary" className="ml-auto">
                      {uniqueProductsWithHSN.length}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-56 pr-3">
                    {uniqueProductsWithHSN.length > 0 ? (
                      <div className="space-y-1">
                        {uniqueProductsWithHSN.map((product) => (
                          <div
                            key={product}
                            className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted/50"
                          >
                            <span className="truncate">{product}</span>
                            <Badge variant="outline" className="font-mono">
                              {hsnByProduct.get(product)}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="py-8 text-center text-sm text-muted-foreground">
                        No products with HSN codes yet
                      </p>
                    )}
                  </ScrollArea>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <CircleDashed className="size-4 text-amber-500" />
                    Products without HSN Code
                    <Badge variant="secondary" className="ml-auto">
                      {productsWithoutHSN.length}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-56 pr-3">
                    {productsWithoutHSN.length > 0 ? (
                      <div className="space-y-1">
                        {productsWithoutHSN.map((product) => (
                          <div
                            key={product}
                            className="truncate rounded-md px-2 py-1.5 text-sm hover:bg-muted/50"
                          >
                            {product}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="py-8 text-center text-sm text-emerald-500">
                        All products have HSN codes!
                      </p>
                    )}
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>

            {/* Export */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Download className="size-5" />
                  Export
                </CardTitle>
                <CardDescription>
                  Download the reports with HSN codes applied
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3">
                  <p className="text-sm font-medium">Product details report</p>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" onClick={downloadHTML}>
                      <FileText />
                      Download HTML
                    </Button>
                    <Button variant="outline" onClick={downloadExcel}>
                      <FileSpreadsheet />
                      Download Excel
                    </Button>
                  </div>
                </div>
                <div className="space-y-3">
                  <p className="text-sm font-medium">Bill summary report</p>
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={MapHsn} disabled={mapLoading}>
                      <Link2 />
                      {mapLoading ? "Mapping..." : "Map HSN"}
                    </Button>
                    <Button variant="outline" onClick={downloadHTML2}>
                      <FileText />
                      Download HTML
                    </Button>
                    <Button variant="outline" onClick={downloadExcel2}>
                      <FileSpreadsheet />
                      Download Excel
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Table Display */}
            <Card>
              <CardHeader>
                <CardTitle>Sales Report Data</CardTitle>
                <CardDescription>{tableData.length} rows</CardDescription>
                {storeInfo.name && (
                  <div className="space-y-1 pt-4 text-center">
                    <h3 className="text-lg font-semibold">{storeInfo.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {storeInfo.address}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {storeInfo.mobile}
                    </p>
                    <p className="text-sm font-medium">{storeInfo.reportTitle}</p>
                    <p className="text-sm text-muted-foreground">
                      {storeInfo.dateRange}
                    </p>
                  </div>
                )}
              </CardHeader>
              <CardContent>
                <SalesTable rows={tableData} />
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
