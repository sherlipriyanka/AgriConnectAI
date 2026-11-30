import { io } from "socket.io-client";

const DEFAULT_API_BASE = import.meta.env?.VITE_BIDDING_API_BASE || "";
const DEFAULT_SOCKET_URL = import.meta.env?.VITE_BIDDING_SOCKET_URL || "";

export class ApiError extends Error {
  constructor(message, status, payload = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

function extractErrorMessage(payload, fallbackMessage) {
  if (!payload) return fallbackMessage;
  if (typeof payload.detail === "string" && payload.detail.trim()) {
    return payload.detail;
  }
  if (Array.isArray(payload.detail) && payload.detail.length > 0) {
    return payload.detail
      .map((item) => {
        const field = Array.isArray(item.loc)
          ? item.loc.filter((part) => part !== "body").join(".")
          : "";
        return field ? `${field}: ${item.msg}` : item.msg;
      })
      .join(" | ");
  }
  if (typeof payload.message === "string" && payload.message.trim()) {
    return payload.message;
  }
  return fallbackMessage;
}

async function requestJson(url, options = {}) {
  let response;
  try {
    response = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch (_networkErr) {
    throw new ApiError(
      "Unable to reach the bidding server. Check that the FastAPI backend is running.",
      0
    );
  }

  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const data = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const message = extractErrorMessage(
      data,
      `Request failed with status ${response.status}.`
    );
    throw new ApiError(message, response.status, data);
  }

  return data;
}

export function fetchListings({ apiBaseUrl = DEFAULT_API_BASE, status } = {}) {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return requestJson(`${apiBaseUrl}/api/bidding/listings${query}`);
}

export function fetchListingDetail(listingId, { apiBaseUrl = DEFAULT_API_BASE } = {}) {
  return requestJson(`${apiBaseUrl}/api/bidding/listings/${listingId}`);
}

export function createListing(payload, { apiBaseUrl = DEFAULT_API_BASE } = {}) {
  return requestJson(`${apiBaseUrl}/api/bidding/listings`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function placeBid(listingId, payload, { apiBaseUrl = DEFAULT_API_BASE } = {}) {
  return requestJson(`${apiBaseUrl}/api/bidding/listings/${listingId}/bids`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function acceptBid(listingId, payload, { apiBaseUrl = DEFAULT_API_BASE } = {}) {
  return requestJson(`${apiBaseUrl}/api/bidding/listings/${listingId}/accept`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function createBiddingSocket(socketUrl = DEFAULT_SOCKET_URL) {
  return io(socketUrl || undefined, {
    path: "/socket.io/",
    transports: ["websocket", "polling"],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 8000,
  });
}
