"use client";

import { useState, useEffect, useMemo } from "react";
import { store } from "@/lib/store";
import { realtimeBus } from "@/lib/realtimeSync";
import {
  firestoreEvents,
  firestoreNgos,
  firestoreApplications,
  firestoreAttendance,
  firestoreHours,
  firestoreCertificates,
  firestoreUsers,
  isFirestoreReady,
} from "@/lib/firestoreService";
import {
  VolunteerEvent,
  NGO,
  Application,
  AttendanceRecord,
  VolunteerHours,
  Certificate,
  User,
} from "@/types";

/**
 * 1. REAL-TIME CAMPAIGNS HOOK
 * Listens to Firestore onSnapshot and RealtimeBus for immediate updates
 * when campaigns are created, edited, or deleted.
 */
export function useRealtimeCampaigns(ngoId?: string) {
  const [events, setEvents] = useState<VolunteerEvent[]>(() => {
    return ngoId ? store.getNgoEvents(ngoId) : store.getEvents();
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const refreshLocal = () => {
      setEvents(ngoId ? store.getNgoEvents(ngoId) : store.getEvents());
    };

    refreshLocal();

    // 1. Subscribe to RealtimeBus
    const unsubBus = realtimeBus.subscribe("campaigns:changed", refreshLocal);

    // 2. Subscribe to Firestore onSnapshot
    let unsubFirestore: (() => void) | undefined;
    if (isFirestoreReady()) {
      if (ngoId) {
        unsubFirestore = firestoreEvents.subscribeByNgo(
          ngoId,
          (remoteEvents) => {
            if (remoteEvents) setEvents(remoteEvents);
          },
          (err) => setError(err.message)
        );
      } else {
        unsubFirestore = firestoreEvents.subscribeAll(
          (remoteEvents) => {
            if (remoteEvents) setEvents(remoteEvents);
          },
          (err) => setError(err.message)
        );
      }
    }

    return () => {
      unsubBus();
      if (unsubFirestore) unsubFirestore();
    };
  }, [ngoId]);

  return { events, loading, error };
}

/**
 * Single Campaign Real-Time Hook
 */
export function useRealtimeCampaign(id: string) {
  const [event, setEvent] = useState<VolunteerEvent | null>(() => store.getEvent(id) || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const refreshLocal = () => {
      const found = store.getEvent(id);
      if (found) setEvent(found);
    };

    refreshLocal();

    const unsubBus = realtimeBus.subscribe("campaigns:changed", refreshLocal);
    let unsubFirestore: (() => void) | undefined;
    if (isFirestoreReady()) {
      unsubFirestore = firestoreEvents.subscribe(
        id,
        (remoteEvent) => {
          if (remoteEvent) setEvent(remoteEvent);
        },
        (err) => setError(err.message)
      );
    }

    return () => {
      unsubBus();
      if (unsubFirestore) unsubFirestore();
    };
  }, [id]);

  return { event, loading, error };
}

/**
 * 2. REAL-TIME NGOS HOOK
 * Listens for NGO profile updates and admin status updates
 */
export function useRealtimeNgos() {
  const [ngos, setNgos] = useState<NGO[]>(() => store.getNgos());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const refreshLocal = () => {
      setNgos(store.getNgos());
    };

    refreshLocal();

    const unsubBus = realtimeBus.subscribe("ngos:changed", refreshLocal);
    let unsubFirestore: (() => void) | undefined;
    if (isFirestoreReady()) {
      unsubFirestore = firestoreNgos.subscribeAll(
        (remoteNgos) => {
          if (remoteNgos) setNgos(remoteNgos);
        },
        (err) => setError(err.message)
      );
    }

    return () => {
      unsubBus();
      if (unsubFirestore) unsubFirestore();
    };
  }, []);

  return { ngos, loading, error };
}

/**
 * Single NGO Real-Time Hook
 */
export function useRealtimeNgo(id?: string) {
  const [ngo, setNgo] = useState<NGO | null>(() => (id ? store.getNgo(id) || null : null));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const refreshLocal = () => {
      const found = store.getNgo(id);
      if (found) setNgo(found);
    };

    refreshLocal();

    const unsubBus = realtimeBus.subscribe("ngos:changed", refreshLocal);
    let unsubFirestore: (() => void) | undefined;
    if (isFirestoreReady()) {
      unsubFirestore = firestoreNgos.subscribe(
        id,
        (remoteNgo) => {
          if (remoteNgo) setNgo(remoteNgo);
        },
        (err) => setError(err.message)
      );
    }

    return () => {
      unsubBus();
      if (unsubFirestore) unsubFirestore();
    };
  }, [id]);

  return { ngo, loading, error };
}

/**
 * 3. REAL-TIME APPLICATIONS HOOK
 * Subscribes to applications for a volunteer or an NGO
 */
export function useRealtimeApplications(filter?: { volunteerId?: string; ngoId?: string }) {
  const [applications, setApplications] = useState<Application[]>(() => {
    if (filter?.volunteerId) return store.getVolunteerApplications(filter.volunteerId);
    if (filter?.ngoId) return store.getNgoApplications(filter.ngoId);
    return store.getApplications();
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const refreshLocal = () => {
      if (filter?.volunteerId) {
        setApplications(store.getVolunteerApplications(filter.volunteerId));
      } else if (filter?.ngoId) {
        setApplications(store.getNgoApplications(filter.ngoId));
      } else {
        setApplications(store.getApplications());
      }
    };

    refreshLocal();

    const unsubBus = realtimeBus.subscribe("applications:changed", refreshLocal);
    let unsubFirestore: (() => void) | undefined;
    if (isFirestoreReady()) {
      if (filter?.ngoId) {
        unsubFirestore = firestoreApplications.subscribeByNgo(
          filter.ngoId,
          (apps) => setApplications(apps),
          (err) => setError(err.message)
        );
      } else if (filter?.volunteerId) {
        unsubFirestore = firestoreApplications.subscribeByVolunteer(
          filter.volunteerId,
          (apps) => setApplications(apps),
          (err) => setError(err.message)
        );
      } else {
        unsubFirestore = firestoreApplications.subscribeAll(
          (apps) => setApplications(apps),
          (err) => setError(err.message)
        );
      }
    }

    return () => {
      unsubBus();
      if (unsubFirestore) unsubFirestore();
    };
  }, [filter?.volunteerId, filter?.ngoId]);

  return { applications, loading, error };
}

/**
 * 4. REAL-TIME ATTENDANCE HOOK
 */
export function useRealtimeAttendance(ngoId?: string, volunteerId?: string) {
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(() => {
    const all = store.getAttendance();
    if (ngoId) return all.filter((a) => a.ngoId === ngoId);
    if (volunteerId) return all.filter((a) => a.volunteerId === volunteerId);
    return all;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const refreshLocal = () => {
      const all = store.getAttendance();
      if (ngoId) setAttendance(all.filter((a) => a.ngoId === ngoId));
      else if (volunteerId) setAttendance(all.filter((a) => a.volunteerId === volunteerId));
      else setAttendance(all);
    };

    refreshLocal();

    const unsubBus = realtimeBus.subscribe("attendance:changed", refreshLocal);
    let unsubFirestore: (() => void) | undefined;
    if (isFirestoreReady()) {
      if (ngoId) {
        unsubFirestore = firestoreAttendance.subscribeByNgo(
          ngoId,
          (records) => setAttendance(records),
          (err) => setError(err.message)
        );
      } else if (volunteerId) {
        unsubFirestore = firestoreAttendance.subscribeByVolunteer(
          volunteerId,
          (records) => setAttendance(records),
          (err) => setError(err.message)
        );
      } else {
        unsubFirestore = firestoreAttendance.subscribeAll(
          (records) => setAttendance(records),
          (err) => setError(err.message)
        );
      }
    }

    return () => {
      unsubBus();
      if (unsubFirestore) unsubFirestore();
    };
  }, [ngoId, volunteerId]);

  return { attendance, loading, error };
}

/**
 * 5. REAL-TIME VOLUNTEER HOURS & DYNAMIC MONTHLY ANALYTICS HOOK
 * Automatically computes monthly statistics from actual database records!
 */
export function useRealtimeVolunteerHours(volunteerId?: string) {
  const [hoursList, setHoursList] = useState<VolunteerHours[]>(() => {
    return volunteerId ? store.getVolunteerHours(volunteerId) : store.getHours();
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const refreshLocal = () => {
      setHoursList(volunteerId ? store.getVolunteerHours(volunteerId) : store.getHours());
    };

    refreshLocal();

    const unsubBus = realtimeBus.subscribe("hours:changed", refreshLocal);
    let unsubFirestore: (() => void) | undefined;
    if (isFirestoreReady()) {
      if (volunteerId) {
        unsubFirestore = firestoreHours.subscribeByVolunteer(
          volunteerId,
          (hours) => setHoursList(hours),
          (err) => setError(err.message)
        );
      } else {
        unsubFirestore = firestoreHours.subscribeAll(
          (hours) => setHoursList(hours),
          (err) => setError(err.message)
        );
      }
    }

    return () => {
      unsubBus();
      if (unsubFirestore) unsubFirestore();
    };
  }, [volunteerId]);

  // Dynamic calculations from actual records
  const totalVerifiedHours = useMemo(() => {
    return hoursList.reduce((acc, h) => acc + (h.isVerified ? Number(h.hours) || 0 : 0), 0);
  }, [hoursList]);

  // Compute monthly analytics dynamically from real timestamps
  const monthlyData = useMemo(() => {
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthTotals: Record<string, number> = {};

    // Initialize the last 4 calendar months
    const now = new Date();
    const activeMonths: string[] = [];
    for (let i = 3; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const m = monthNames[d.getMonth()];
      activeMonths.push(m);
      monthTotals[m] = 0;
    }

    // Accumulate actual verified hours by month
    hoursList.forEach((h) => {
      if (h.isVerified && (h.date || h.verifiedAt || h.createdAt)) {
        try {
          const dateStr = h.date || h.verifiedAt || h.createdAt || "";
          const d = new Date(dateStr);
          if (!isNaN(d.getTime())) {
            const m = monthNames[d.getMonth()];
            if (monthTotals[m] !== undefined) {
              monthTotals[m] += Number(h.hours) || 0;
            } else {
              monthTotals[m] = Number(h.hours) || 0;
              if (!activeMonths.includes(m)) activeMonths.push(m);
            }
          }
        } catch (e) {
          // ignore date parse errors
        }
      }
    });

    return activeMonths.map((m) => ({
      month: m,
      hours: monthTotals[m] || 0,
    }));
  }, [hoursList]);

  return { hoursList, totalVerifiedHours, monthlyData, loading, error };
}

/**
 * 6. REAL-TIME CERTIFICATES HOOK
 */
export function useRealtimeCertificates(volunteerId?: string, ngoId?: string) {
  const [certificates, setCertificates] = useState<Certificate[]>(() => {
    const all = store.getCertificates();
    if (volunteerId) return all.filter((c) => c.volunteerId === volunteerId);
    if (ngoId) return all.filter((c) => c.ngoId === ngoId);
    return all;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const refreshLocal = () => {
      const all = store.getCertificates();
      if (volunteerId) setCertificates(all.filter((c) => c.volunteerId === volunteerId));
      else if (ngoId) setCertificates(all.filter((c) => c.ngoId === ngoId));
      else setCertificates(all);
    };

    refreshLocal();

    const unsubBus = realtimeBus.subscribe("certificates:changed", refreshLocal);
    let unsubFirestore: (() => void) | undefined;
    if (isFirestoreReady()) {
      if (volunteerId) {
        unsubFirestore = firestoreCertificates.subscribeByVolunteer(
          volunteerId,
          (certs) => setCertificates(certs),
          (err) => setError(err.message)
        );
      } else if (ngoId) {
        unsubFirestore = firestoreCertificates.subscribeByNgo(
          ngoId,
          (certs) => setCertificates(certs),
          (err) => setError(err.message)
        );
      } else {
        unsubFirestore = firestoreCertificates.subscribeAll(
          (certs) => setCertificates(certs),
          (err) => setError(err.message)
        );
      }
    }

    return () => {
      unsubBus();
      if (unsubFirestore) unsubFirestore();
    };
  }, [volunteerId, ngoId]);

  return { certificates, loading, error };
}

/**
 * Single Certificate Lookup Hook with Real-time & Firestore Lookup
 */
export function useRealtimeCertificate(id?: string) {
  const [certificate, setCertificate] = useState<Certificate | null>(() => {
    return id ? store.getCertificateById(id) || null : null;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let isMounted = true;

    const performLookup = async () => {
      setLoading(true);
      const local = store.getCertificateById(id);
      if (local && isMounted) {
        setCertificate(local);
      }

      if (isFirestoreReady()) {
        try {
          const remote = await firestoreCertificates.get(id);
          if (remote && isMounted) {
            setCertificate(remote);
          }
        } catch (e: any) {
          if (isMounted) setError(e.message);
        }
      }
      if (isMounted) setLoading(false);
    };

    performLookup();

    const unsubBus = realtimeBus.subscribe("certificates:changed", performLookup);
    let unsubFirestore: (() => void) | undefined;
    if (isFirestoreReady()) {
      unsubFirestore = firestoreCertificates.subscribe(
        id,
        (cert) => {
          if (cert && isMounted) setCertificate(cert);
        },
        (err) => setError(err.message)
      );
    }

    return () => {
      isMounted = false;
      unsubBus();
      if (unsubFirestore) unsubFirestore();
    };
  }, [id]);

  return { certificate, loading, error };
}

/**
 * 7. REAL-TIME USERS HOOK (For Administrative Monitoring)
 */
export function useRealtimeUsers() {
  const [users, setUsers] = useState<User[]>(() => store.getUsers());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const refreshLocal = () => {
      setUsers(store.getUsers());
    };

    refreshLocal();

    const unsubBus = realtimeBus.subscribe("users:changed", refreshLocal);
    let unsubFirestore: (() => void) | undefined;
    if (isFirestoreReady()) {
      unsubFirestore = firestoreUsers.subscribeAll(
        (remoteUsers) => {
          if (remoteUsers) setUsers(remoteUsers);
        },
        (err) => setError(err.message)
      );
    }

    return () => {
      unsubBus();
      if (unsubFirestore) unsubFirestore();
    };
  }, []);

  return { users, loading, error };
}
