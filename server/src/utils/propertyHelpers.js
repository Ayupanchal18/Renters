import mongoose from "mongoose";
import { Property } from "../../models/Property.js";
import { LISTING_TYPES } from "../../../shared/propertyTypes.js";

/**
 * Escape special regex characters in a string
 */
export function escapeRegex(str) {
    if (!str) return "";
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function slugify(text) {
    return String(text || "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");
}

export function randomSuffix(len = 4) {
    return Math.random().toString(36).substring(2, 2 + len).toUpperCase();
}

export async function makeUniqueSlug(base) {
    let s = base;
    let tries = 0;
    while (tries < 6) {
        const exists = await Property.findOne({ slug: s }).lean();
        if (!exists) return s;
        s = `${base}-${randomSuffix(3)}`;
        tries++;
    }
    return `${base}-${new mongoose.Types.ObjectId().toString().slice(-6)}`;
}

export function makeListingNumber() {
    const dt = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const stamp = `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}${pad(dt.getHours())}${pad(dt.getMinutes())}${pad(dt.getSeconds())}`;
    return `LIST-${stamp}-${randomSuffix(4)}`;
}

/**
 * Generate property URL path based on listing type
 * @param {Object} property - Property object with listingType and slug
 * @param {string} [defaultType] - Fallback listing type
 * @returns {string|null} URL path in format /rent/{slug} or /buy/{slug}
 */
export function generatePropertyUrlPath(property, defaultType = LISTING_TYPES.RENT) {
    if (!property || !property.slug) return null;
    const listingType = property.listingType || defaultType;
    return `/${listingType}/${property.slug}`;
}

/**
 * Add URL path to property object
 */
export function addUrlPathToProperty(property, defaultType = LISTING_TYPES.RENT) {
    if (!property) return property;
    return {
        ...property,
        urlPath: generatePropertyUrlPath(property, defaultType),
    };
}
