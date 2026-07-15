const STORAGE_KEY = 'store_wishlists_v1';

/**
 * Initializes the localStorage key 'store_wishlists_v1' with a default empty array
 * if it does not already exist.
 */
export function initWishlistsStore() {
  if (localStorage.getItem(STORAGE_KEY) === null) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
  }
}

/**
 * Reads and parses the wishlists array from localStorage.
 * @returns {Array} The list of wishlists.
 */
export function getWishlists() {
  const data = localStorage.getItem(STORAGE_KEY);
  try {
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.error('Failed to parse wishlists from localStorage:', error);
    return [];
  }
}

/**
 * Stringifies and writes the wishlists data back to localStorage.
 * @param {Array} data - The array of wishlists to save.
 */
export function saveWishlists(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error('Failed to save wishlists to localStorage:', error);
  }
}
