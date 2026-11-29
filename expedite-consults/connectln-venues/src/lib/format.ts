export function formatUSD(amount: number): string {
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}

export function formatRating(rating: number): string {
  return Number.isInteger(rating) ? String(rating) : rating.toFixed(1);
}

export function calculatePricing(params: {
  packagePrice: number;
  roomsCount: number;
  nightsCount: number;
  roomNightRate: number;
  paymentOption: "advance25" | "full100";
}) {
  const roomsCost = params.roomsCount * params.nightsCount * params.roomNightRate;
  const baseSubtotal = params.packagePrice + roomsCost;
  const taxAmount = Math.round(baseSubtotal * 0.08875);
  const grossTotal = baseSubtotal + taxAmount;

  if (params.paymentOption === "full100") {
    const discountAmount = Math.round(grossTotal * 0.05);
    const totalCost = grossTotal - discountAmount;
    return {
      roomsCost,
      taxAmount,
      discountAmount,
      totalCost,
      amountPayableNow: totalCost,
      remainingBalance: 0,
    };
  }

  const amountPayableNow = Math.round(grossTotal * 0.25);
  const remainingBalance = grossTotal - amountPayableNow;
  return {
    roomsCost,
    taxAmount,
    discountAmount: 0,
    totalCost: grossTotal,
    amountPayableNow,
    remainingBalance,
  };
}
