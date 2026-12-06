import type React from 'react';

const FALLBACK_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">` +
      `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
      `<stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#0f172a"/>` +
      `</linearGradient></defs>` +
      `<rect width="400" height="300" fill="url(#g)"/>` +
      `<text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#94a3b8" font-family="sans-serif" font-size="20">Go-Mart Product</text>` +
      `</svg>`
  );

export const getFallbackProductImage = (title?: string, category?: string): string => {
  const t = `${title || ''} ${category || ''}`.toLowerCase();

  if (/\b(headphone|headphones)\b/.test(t)) {
    return 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80';
  }
  if (/\b(earbud|earbuds|buds|airpods|audio)\b/.test(t)) {
    return 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=600&q=80';
  }
  if (/\b(bag|backpack|handbag|tote)\b/.test(t)) {
    return 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=600&q=80';
  }
  if (/\b(laptop|macbook|notebook)\b/.test(t)) {
    return 'https://images.unsplash.com/photo-1488590528505-98d2b5aba04b?auto=format&fit=crop&w=600&q=80';
  }
  if (/\b(television|tv|screen|monitor)\b/.test(t)) {
    return 'https://images.unsplash.com/photo-1593305841991-05c297ba4575?auto=format&fit=crop&w=600&q=80';
  }
  if (/\b(phone|iphone|mobile|mobiles|smartphone|galaxy|pixel|oneplus)\b/.test(t)) {
    return 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80';
  }
  if (/\b(tab|ipad|tablet)\b/.test(t)) {
    return 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?auto=format&fit=crop&w=600&q=80';
  }
  if (/\b(watch|smartwatch)\b/.test(t)) {
    return 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80';
  }
  if (/\b(keyboard|keycap)\b/.test(t)) {
    return 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=600&q=80';
  }
  if (/\b(shoe|shoes|sneaker|sneakers|footwear|running|boots)\b/.test(t)) {
    return 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80';
  }
  if (/\b(jacket|coat|hoodie|blazer)\b/.test(t)) {
    return 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=600&q=80';
  }
  if (/\b(kurti|shirt|t-shirt|tshirt|top|dress|saree|apparel|clothing|fashion|wear)\b/.test(t)) {
    return 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=80';
  }

  return 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=600&q=80';
};

export const getProductImage = (
  imageUrl?: string,
  title?: string,
  category?: string
): string => {
  const trimmed = imageUrl?.trim();
  if (trimmed) {
    return trimmed;
  }
  return getFallbackProductImage(title, category);
};

export const handleProductImageError = (
  e: React.SyntheticEvent<HTMLImageElement>,
  title?: string,
  category?: string
) => {
  const img = e.currentTarget;
  const fallback = getFallbackProductImage(title, category);
  if (img.dataset.fallbackStage === 'svg') {
    return;
  }
  if (img.dataset.fallbackStage === 'unsplash' || img.src === fallback) {
    img.dataset.fallbackStage = 'svg';
    img.src = FALLBACK_SVG;
    return;
  }
  img.dataset.fallbackStage = 'unsplash';
  img.src = fallback;
};

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatINR = (amount?: number | null): string => {
  const value = Number(amount ?? 0);
  return inrFormatter.format(Number.isFinite(value) ? value : 0);
};

export const formatExpectedDelivery = (
  expectedAt?: string | null,
  createdAt?: string,
  seed = 1
): string => {
  let targetDate: Date | null = null;
  if (expectedAt) {
    const parsed = new Date(expectedAt);
    if (!Number.isNaN(parsed.getTime())) {
      targetDate = parsed;
    }
  } else if (createdAt) {
    const base = new Date(createdAt);
    if (!Number.isNaN(base.getTime())) {
      const days = 2 + (Math.abs(seed) % 4);
      targetDate = new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
      targetDate.setHours(11 + (Math.abs(seed) % 8), (seed % 2) * 30, 0, 0);
    }
  }

  if (!targetDate) {
    return '2–5 business days';
  }

  return targetDate.toLocaleString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

