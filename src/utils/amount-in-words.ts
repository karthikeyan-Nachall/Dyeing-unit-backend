const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];
const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

function twoDigits(n: number): string {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return `${TENS[t]}${o ? ` ${ONES[o]}` : ''}`.trim();
}

function threeDigits(n: number): string {
  if (n === 0) return '';
  const h = Math.floor(n / 100);
  const rest = n % 100;
  const head = h ? `${ONES[h]} Hundred` : '';
  const tail = rest ? twoDigits(rest) : '';
  return [head, tail].filter(Boolean).join(' ');
}

/** Indian numbering: Rupees X only (paise optional). */
export function amountInWordsInr(amount: number): string {
  const n = Math.round(Number(amount) * 100) / 100;
  if (!n || Number.isNaN(n)) return 'Zero Rupees Only';
  const rupees = Math.floor(n);
  const paise = Math.round((n - rupees) * 100);

  const crore = Math.floor(rupees / 10000000);
  const lakh = Math.floor((rupees % 10000000) / 100000);
  const thousand = Math.floor((rupees % 100000) / 1000);
  const hundredRem = rupees % 1000;

  const parts: string[] = [];
  if (crore) parts.push(`${threeDigits(crore)} Crore`);
  if (lakh) parts.push(`${threeDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${threeDigits(thousand)} Thousand`);
  if (hundredRem) parts.push(threeDigits(hundredRem));

  let words = parts.length ? parts.join(' ') : 'Zero';
  words = `${words} Rupees`;
  if (paise > 0) {
    words += ` and ${twoDigits(paise)} Paise`;
  }
  return `${words} Only`;
}

function parseRouteIds(raw: unknown): number[] {
  if (raw == null) return [];
  if (Array.isArray(raw)) {
    return raw.map(x => Number(x)).filter(x => !Number.isNaN(x));
  }
  if (typeof raw === 'string') {
    try {
      const j = JSON.parse(raw);
      return Array.isArray(j)
        ? j.map((x: unknown) => Number(x)).filter((x: number) => !Number.isNaN(x))
        : [];
    } catch {
      return [];
    }
  }
  return [];
}

function routeNames(ids: number[], routes: Array<{routeId?: number; routeName?: string}>): string {
  if (!ids.length) return '—';
  const names = ids
    .map(id => routes.find(r => Number(r.routeId) === Number(id))?.routeName)
    .filter(Boolean) as string[];
  return names.length ? names.join(' → ') : '—';
}

export type DeliveryBatchRow = {
  batchId: string;
  deliveryChallanNo?: string;
  quantity: number;
  status?: string;
  fabricType?: string;
  colorName?: string;
  processRoutes?: string;
  finishRoutes?: string;
  lineAmount?: number;
};

export type DeliveryContextPayload = {
  enquiryId: number;
  enquiryItemId: number;
  enquiryRef: string;
  enquirySubRef: string;
  orderId?: number;
  orderNo?: string;
  labCardNo?: string;
  purchaseOrderNumber?: string;
  customerName?: string;
  customerAddress?: string;
  companyName?: string;
  companyAddress?: string;
  companyEmail?: string;
  companyPhone?: string;
  fabricType?: string;
  colorName?: string;
  processRoutes?: string;
  finishRoutes?: string;
  totalAmount?: number;
  amountInWords?: string;
  deliveryChallanNumbers?: string;
  allBatchesDelivered: boolean;
  batches: DeliveryBatchRow[];
  invoice?: {
    id?: number;
    invoiceNo?: string;
    createdAt?: string;
  } | null;
};
