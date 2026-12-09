const currencyDigits = (currency: string) => ["IDR", "JPY"].includes(currency) ? 0 : 2;
const discountedPrice = (price: number, discount: number, currency = "IDR") => {
  const scale = 10 ** currencyDigits(currency);
  return Math.round(price * (100 - discount) / 100 * scale) / scale;
};
const formatPrice = (price: number, language: "id" | "en", currency = "IDR") => new Intl.NumberFormat(language === "en" ? "en-US" : "id-ID", { style: "currency", currency, minimumFractionDigits: currencyDigits(currency), maximumFractionDigits: currencyDigits(currency) }).format(price);
export { discountedPrice, formatPrice };
