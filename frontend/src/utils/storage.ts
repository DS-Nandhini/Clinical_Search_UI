/**
 * Storage utility functions for localStorage operations
 */

const PREFIX = 'react_app_';

/**
 * Gets an item from localStorage with type safety
 * @param key - Storage key
 * @returns Parsed value or null
 */
export function getStorageItem<T>(key: string): T | null {
  try {
    const item = localStorage.getItem(PREFIX + key);
    return item ? (JSON.parse(item) as T) : null;
  } catch (error) {
    console.error(`Error reading from localStorage: ${key}`, error);
    return null;
  }
}

/**
 * Sets an item in localStorage
 * @param key - Storage key
 * @param value - Value to store
 */
export function setStorageItem<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch (error) {
    console.error(`Error writing to localStorage: ${key}`, error);
  }
}

/**
 * Removes an item from localStorage
 * @param key - Storage key
 */
export function removeStorageItem(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch (error) {
    console.error(`Error removing from localStorage: ${key}`, error);
  }
}

/**
 * Clears all app-related items from localStorage
 */
export function clearStorage(): void {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .forEach((key) => localStorage.removeItem(key));
  } catch (error) {
    console.error('Error clearing localStorage', error);
  }
}
