import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Clarity from "@microsoft/react-native-clarity";

const GA_MEASUREMENT_ID = process.env.EXPO_PUBLIC_GA_MEASUREMENT_ID || "";
const GA_API_SECRET = process.env.EXPO_PUBLIC_GA_API_SECRET || "";
const CLARITY_PROJECT_ID = process.env.EXPO_PUBLIC_CLARITY_PROJECT_ID || "";
const ANALYTICS_CLIENT_ID_KEY = "renters_analytics_client_id";

let isInitialized = false;
let cachedClientId: string | null = null;

async function getAnalyticsClientId(): Promise<string> {
  if (cachedClientId) return cachedClientId;
  try {
    const stored = await AsyncStorage.getItem(ANALYTICS_CLIENT_ID_KEY);
    if (stored) {
      cachedClientId = stored;
      return stored;
    }
    const generated = `${Date.now()}.${Math.random().toString(36).slice(2, 11)}`;
    await AsyncStorage.setItem(ANALYTICS_CLIENT_ID_KEY, generated);
    cachedClientId = generated;
    return generated;
  } catch {
    cachedClientId = `${Date.now()}.${Math.random().toString(36).slice(2, 11)}`;
    return cachedClientId;
  }
}

/**
 * Initialize Mobile Analytics (Google Analytics 4 & Microsoft Clarity)
 */
export function initMobileAnalytics() {
  if (isInitialized) return;

  try {
    if (CLARITY_PROJECT_ID) {
      Clarity.initialize(CLARITY_PROJECT_ID);
    }
  } catch (err) {
    console.warn("[Mobile Analytics] Error initializing Clarity:", err);
  }

  isInitialized = true;
}

/**
 * Track Mobile Screen Views across React Navigation transitions
 */
export async function trackMobileScreenView(screenName: string) {
  if (!screenName) return;

  if (GA_MEASUREMENT_ID && GA_API_SECRET) {
    try {
      const clientId = await getAnalyticsClientId();
      const payload = {
        client_id: clientId,
        events: [
          {
            name: "screen_view",
            params: {
              app_name: "Renters Mobile",
              screen_name: screenName,
            },
          },
        ],
      };

      await fetch(
        `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(GA_MEASUREMENT_ID)}&api_secret=${encodeURIComponent(GA_API_SECRET)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
    } catch (err) {
      console.warn("[Mobile Analytics] GA4 screen view tracking failed:", err);
    }
  }

  try {
    if (CLARITY_PROJECT_ID) {
      Clarity.setCurrentScreenName(screenName);
    }
  } catch {
    // Ignore if native clarity module is still initializing
  }
}
