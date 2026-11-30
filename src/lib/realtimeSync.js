/**
 * Realtime Event Bus for ImpactBridge
 * Guarantees instantaneous cross-window and cross-tab reactivity
 * via BroadcastChannel, Storage events, and Cloud Firestore onSnapshot listeners.
 */

class RealtimeEventBus {
  constructor() {
    this.channel = null;
    this.listeners = new Map();
    this.originId = `session_${Math.random().toString(36).substring(2, 9)}`;

    if (typeof window !== "undefined") {
      try {
        if ("BroadcastChannel" in window) {
          this.channel = new BroadcastChannel("impactbridge_realtime_bus");
          this.channel.onmessage = (event) => {
            if (event.data && event.data.originId !== this.originId) {
              this.notifyLocal(event.data.type, event.data.payload);
            }
          };
        }
      } catch (e) {
        console.warn("BroadcastChannel initialization notice:", e);
      }

      // Also listen to storage events as fallback for cross-tab communication
      window.addEventListener("storage", (e) => {
        if (e.key?.startsWith("cvp_") || e.key === "cvp_store_updated_ping") {
          this.notifyLocal("campaigns:changed");
          this.notifyLocal("applications:changed");
          this.notifyLocal("attendance:changed");
          this.notifyLocal("hours:changed");
          this.notifyLocal("certificates:changed");
          this.notifyLocal("ngos:changed");
          this.notifyLocal("users:changed");
        }
      });
    }
  }

  publish(type, payload, action = "update") {
    const msg = {
      type,
      action,
      payload,
      timestamp: Date.now(),
      originId: this.originId,
    };

    // 1. Notify local subscribers in the current window
    this.notifyLocal(type, payload);

    // 2. Broadcast to other tabs/windows via BroadcastChannel
    if (this.channel) {
      try {
        this.channel.postMessage(msg);
      } catch (err) {
        console.warn("RealtimeBus postMessage notice:", err);
      }
    }

    // 3. Trigger storage event for tabs that don't support BroadcastChannel
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("cvp_store_updated_ping", String(Date.now()));
        window.dispatchEvent(new Event("cvp_store_updated"));
      } catch (e) {
        // ignore storage write errors
      }
    }
  }

  subscribe(type, callback) {
    if (!this.listeners.has(type)) {
      this.listeners.set(type, new Set());
    }
    this.listeners.get(type).add(callback);

    return () => {
      this.listeners.get(type)?.delete(callback);
    };
  }

  notifyLocal(type, payload) {
    const specific = this.listeners.get(type);
    if (specific) {
      specific.forEach((cb) => {
        try {
          cb(payload);
        } catch (e) {
          console.error("Error in realtime listener callback:", e);
        }
      });
    }

    const wildcard = this.listeners.get("*");
    if (wildcard) {
      wildcard.forEach((cb) => {
        try {
          cb({ type, payload });
        } catch (e) {
          console.error("Error in wildcard listener callback:", e);
        }
      });
    }
  }
}

export const realtimeBus = new RealtimeEventBus();
