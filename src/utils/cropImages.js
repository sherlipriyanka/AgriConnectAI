/**
 * High-quality local and CDN agricultural photography for crops.
 */

export const CROP_IMAGES = {
  rice: '/crops/rice.jpg',
  wheat: '/crops/wheat.jpg',
  onion: '/crops/onion.jpg',
  grapes: '/crops/grapes.jpg',
  tomato: '/crops/tomato.jpg',
  ragi: '/crops/ragi.jpg',
  millet: '/crops/ragi.jpg',
  cotton: '/crops/cotton.jpg',
  sugarcane: '/crops/sugarcane.jpg',
  maize: '/crops/maize.jpg',
  corn: '/crops/maize.jpg',
  potato: '/crops/potato.jpg',
  default: '/crops/default.jpg',
};

// Fallback high-res CDN photos if needed
export const CROP_CDN_FALLBACKS = {
  rice: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80',
  wheat: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=600&q=80',
  onion: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?auto=format&fit=crop&w=600&q=80',
  grapes: 'https://images.unsplash.com/photo-1596363505729-4190a9506133?auto=format&fit=crop&w=600&q=80',
  tomato: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=600&q=80',
  ragi: 'https://images.unsplash.com/photo-1607672632458-9eb56696346b?auto=format&fit=crop&w=600&q=80',
  cotton: 'https://images.unsplash.com/photo-1606041008023-472dfb5e530f?auto=format&fit=crop&w=600&q=80',
  sugarcane: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=600&q=80',
  maize: 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=600&q=80',
  potato: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=600&q=80',
  default: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=600&q=80',
};

/**
 * Returns a high-res image URL for any crop listing or crop name.
 */
export function getCropImage(itemOrName) {
  if (!itemOrName) return CROP_IMAGES.default;

  // If item already has a valid non-placeholder image
  if (typeof itemOrName === 'object') {
    const raw = itemOrName.image || itemOrName.image_url;
    if (raw && typeof raw === 'string' && !raw.includes('placehold.co') && !raw.includes('text=Crop')) {
      return raw;
    }
  }

  const text = (
    typeof itemOrName === 'string'
      ? itemOrName
      : `${itemOrName.crop_name || ''} ${itemOrName.name || ''} ${itemOrName.title || ''} ${itemOrName.crop || ''} ${itemOrName.variety || ''} ${itemOrName.category || ''}`
  ).toLowerCase();

  if (text.includes('rice') || text.includes('basmati') || text.includes('paddy')) return CROP_IMAGES.rice;
  if (text.includes('wheat') || text.includes('sharbati') || text.includes('gehun')) return CROP_IMAGES.wheat;
  if (text.includes('onion') || text.includes('pyaz')) return CROP_IMAGES.onion;
  if (text.includes('grape') || text.includes('grapes') || text.includes('angoor')) return CROP_IMAGES.grapes;
  if (text.includes('tomato') || text.includes('tamatar')) return CROP_IMAGES.tomato;
  if (text.includes('millet') || text.includes('ragi') || text.includes('bajra') || text.includes('jowar')) return CROP_IMAGES.ragi;
  if (text.includes('cotton') || text.includes('kapas')) return CROP_IMAGES.cotton;
  if (text.includes('sugarcane') || text.includes('ganna')) return CROP_IMAGES.sugarcane;
  if (text.includes('maize') || text.includes('corn') || text.includes('makka')) return CROP_IMAGES.maize;
  if (text.includes('potato') || text.includes('aloo')) return CROP_IMAGES.potato;

  return CROP_IMAGES.default;
}

/**
 * Clean human-readable display title for a crop listing.
 */
export function getCropTitle(item) {
  if (!item) return 'Crop';
  if (item.crop_name && item.crop_name.trim()) return item.crop_name;
  if (item.name && item.name.trim()) return item.name;
  if (item.title && item.title.trim()) return item.title;
  if (item.crop && item.crop.trim()) {
    return item.crop
      .split(' ')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  }
  return 'Farm Crop';
}

/**
 * Image error handler fallback
 */
export function handleCropImageError(e, item) {
  e.currentTarget.onerror = null;
  const text = (
    typeof item === 'string'
      ? item
      : `${item?.crop_name || ''} ${item?.name || ''} ${item?.title || ''} ${item?.crop || ''}`
  ).toLowerCase();

  for (const [key, url] of Object.entries(CROP_CDN_FALLBACKS)) {
    if (text.includes(key)) {
      e.currentTarget.src = url;
      return;
    }
  }
  e.currentTarget.src = CROP_CDN_FALLBACKS.default;
}
