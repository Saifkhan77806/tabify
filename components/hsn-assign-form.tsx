"use client";

import * as React from "react";
import { Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ProductCombobox } from "@/components/product-combobox";
import { cn } from "@/lib/utils";

interface HsnAssignFormProps {
  products: string[];
  hsnByProduct: Map<string, string>;
  onApply: (products: string[], hsnCode: string) => void;
  className?: string;
}

/**
 * Keeps its own input state so typing only re-renders this card,
 * not the whole page (and its large table).
 */
export const HsnAssignForm = React.memo(function HsnAssignForm({
  products,
  hsnByProduct,
  onApply,
  className,
}: HsnAssignFormProps) {
  const [selected, setSelected] = React.useState<string[]>([]);
  const [hsnCode, setHsnCode] = React.useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = hsnCode.trim();
    if (!code || selected.length === 0) return;
    onApply(selected, code);
    setSelected([]);
    setHsnCode("");
  };

  return (
    <Card className={cn(className)}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Tag className="size-5" />
          Assign HSN Code
        </CardTitle>
        <CardDescription>
          Select one or more products and assign an HSN code to them
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="products">Products</Label>
            <ProductCombobox
              id="products"
              options={products}
              selected={selected}
              onChange={setSelected}
              hints={hsnByProduct}
              placeholder="Search and select products..."
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="hsn">HSN Code</Label>
            <div className="flex gap-2">
              <Input
                id="hsn"
                inputMode="numeric"
                value={hsnCode}
                onChange={(e) => setHsnCode(e.target.value.replace(/\D/g, ""))}
                placeholder="e.g. 3004"
                required
              />
              <Button type="submit" disabled={selected.length === 0 || !hsnCode}>
                Apply
              </Button>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
});
