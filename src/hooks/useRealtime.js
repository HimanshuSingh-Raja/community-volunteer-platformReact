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
  firestoreEventRegistrations,
  firestoreCertificateApplications,
  firestoreAnnouncements,
  firestoreAuditLogs,
  firestorePlatformConfig,
  firestoreNotifications,
  DEFAULT_HOMEPAGE_CONFIG,
  DEFAULT_PLATFORM_SETTINGS,
  isFirestoreReady,
} from "@/lib/firestoreService";

/**
 * 1. REAL-TIME CAMPAIGNS HOOK
 */
export function useRealtimeCampaigns(ngoId) {
  const [events, setEvents] = useState(() => {
    if (isFirestoreReady()) return [];
    return ngoId ? store.getNgoEvents(ngoId) : store.getEvents();
  });
  const [loading, setLoading] = useState(() => isFirestoreReady());
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isFirestoreReady()) {
      const refreshLocal = () => {
        setEvents(ngoId ? store.getNgoEvents(ngoId) : store.getEvents());
      };
      refreshLocal();
      const unsubBus = realtimeBus.subscribe("campaigns:changed", refreshLocal);
      setLoading(false);
      return () => unsubBus();
    }

    setLoading(true);
    let unsubFirestore;
    if (ngoId) {
      unsubFirestore = firestoreEvents.subscribeByNgo(
        ngoId,
        (remoteEvents) => {
          setEvents(remoteEvents || []);
          setLoading(false);
        },
        (err) => {
          setError(err.message);
          setLoading(false);
        }
      );
    } else {
      unsubFirestore = firestoreEvents.subscribeAll(
        (remoteEvents) => {
          setEvents(remoteEvents || []);
          setLoading(false);
        },
        (err) => {
          setError(err.message);
          setLoading(false);
        }
      );
    }

    return () => {
      if (unsubFirestore) unsubFirestore();
    };
  }, [ngoId]);

  return { events, loading, error };
}

/**
 * Single Campaign Real-Time Hook
 */
export function useRealtimeCampaign(id) {
  const [event, setEvent] = useState(() => (isFirestoreReady() ? null : store.getEvent(id) || null));
  const [loading, setLoading] = useState(() => isFirestoreReady());
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!id) return;
    if (!isFirestoreReady()) {
      const refreshLocal = () => setEvent(store.getEvent(id) || null);
      refreshLocal();
      const unsubBus = realtimeBus.subscribe("campaigns:changed", refreshLocal);
      setLoading(false);
      return () => unsubBus();
    }

    setLoading(true);
    const unsubFirestore = firestoreEvents.subscribe(
      id,
      (remoteEvent) => {
        setEvent(remoteEvent || null);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    return () => {
      if (unsubFirestore) unsubFirestore();
    };
  }, [id]);

  return { event, loading, error };
}

/**
 * 2. REAL-TIME NGOS HOOK
 */
export function useRealtimeNgos() {
  const [ngos, setNgos] = useState(() => (isFirestoreReady() ? [] : store.getNgos()));
  const [loading, setLoading] = useState(() => isFirestoreReady());
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isFirestoreReady()) {
      const refreshLocal = () => setNgos(store.getNgos());
      refreshLocal();
      const unsubBus = realtimeBus.subscribe("ngos:changed", refreshLocal);
      setLoading(false);
      return () => unsubBus();
    }

    setLoading(true);
    const unsubFirestore = firestoreNgos.subscribeAll(
      (remoteNgos) => {
        setNgos(remoteNgos || []);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    return () => {
      if (unsubFirestore) unsubFirestore();
    };
  }, []);

  return { ngos, loading, error };
}

/**
 * Single NGO Real-Time Hook
 */
export function useRealtimeNgo(id) {
  const [ngo, setNgo] = useState(() => (id && !isFirestoreReady() ? store.getNgo(id) || null : null));
  const [loading, setLoading] = useState(() => Boolean(id && isFirestoreReady()));
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!id) return;
    if (!isFirestoreReady()) {
      const refreshLocal = () => setNgo(store.getNgo(id) || null);
      refreshLocal();
      const unsubBus = realtimeBus.subscribe("ngos:changed", refreshLocal);
      setLoading(false);
      return () => unsubBus();
    }

    setLoading(true);
    const unsubFirestore = firestoreNgos.subscribe(
      id,
      (remoteNgo) => {
        setNgo(remoteNgo || null);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    return () => {
      if (unsubFirestore) unsubFirestore();
    };
  }, [id]);

  return { ngo, loading, error };
}

/**
 * 3. REAL-TIME LEGACY APPLICATIONS HOOK
 */
export function useRealtimeApplications(filter) {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!filter?.volunteerId && !filter?.ngoId && !filter?.all) {
      setApplications([]);
      return;
    }

    if (!isFirestoreReady()) {
      const refreshLocal = () => {
        if (filter?.volunteerId) setApplications(store.getVolunteerApplications(filter.volunteerId));
        else if (filter?.ngoId) setApplications(store.getNgoApplications(filter.ngoId));
        else setApplications(store.getApplications());
      };
      refreshLocal();
      const unsubBus = realtimeBus.subscribe("applications:changed", refreshLocal);
      return () => unsubBus();
    }

    setLoading(true);
    let unsubFirestore;
    if (filter?.ngoId) {
      unsubFirestore = firestoreApplications.subscribeByNgo(
        filter.ngoId,
        (apps) => {
          setApplications(apps);
          setLoading(false);
        },
        (err) => {
          setError(err.message);
          setLoading(false);
        }
      );
    } else if (filter?.volunteerId) {
      unsubFirestore = firestoreApplications.subscribeByVolunteer(
        filter.volunteerId,
        (apps) => {
          setApplications(apps);
          setLoading(false);
        },
        (err) => {
          setError(err.message);
          setLoading(false);
        }
      );
    } else {
      unsubFirestore = firestoreApplications.subscribeAll(
        (apps) => {
          setApplications(apps);
          setLoading(false);
        },
        (err) => {
          setError(err.message);
          setLoading(false);
        }
      );
    }

    return () => {
      if (unsubFirestore) unsubFirestore();
    };
  }, [filter?.volunteerId, filter?.ngoId, filter?.all]);

  return { applications, loading, error };
}

/**
 * 4. REAL-TIME ATTENDANCE HOOK (Role-scoped)
 */
export function useRealtimeAttendance(ngoId, volunteerId, all = false) {
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!ngoId && !volunteerId && !all) {
      setAttendance([]);
      return;
    }

    if (!isFirestoreReady()) {
      const refreshLocal = () => {
        const list = store.getAttendance();
        if (ngoId) setAttendance(list.filter((a) => a.ngoId === ngoId));
        else if (volunteerId) setAttendance(list.filter((a) => a.volunteerId === volunteerId));
        else setAttendance(list);
      };
      refreshLocal();
      const unsubBus = realtimeBus.subscribe("attendance:changed", refreshLocal);
      return () => unsubBus();
    }

    setLoading(true);
    let unsubFirestore;
    if (ngoId) {
      unsubFirestore = firestoreAttendance.subscribeByNgo(
        ngoId,
        (records) => {
          setAttendance(records);
          setLoading(false);
        },
        (err) => {
          setError(err.message);
          setLoading(false);
        }
      );
    } else if (volunteerId) {
      unsubFirestore = firestoreAttendance.subscribeByVolunteer(
        volunteerId,
        (records) => {
          setAttendance(records);
          setLoading(false);
        },
        (err) => {
          setError(err.message);
          setLoading(false);
        }
      );
    } else {
      unsubFirestore = firestoreAttendance.subscribeAll(
        (records) => {
          setAttendance(records);
          setLoading(false);
        },
        (err) => {
          setError(err.message);
          setLoading(false);
        }
      );
    }

    return () => {
      if (unsubFirestore) unsubFirestore();
    };
  }, [ngoId, volunteerId, all]);

  return { attendance, loading, error };
}

/**
 * 5. REAL-TIME VOLUNTEER HOURS & DYNAMIC MONTHLY ANALYTICS HOOK (Role-scoped)
 */
export function useRealtimeVolunteerHours(volunteerId, { ngoId, all = false } = {}) {
  const [hoursList, setHoursList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!volunteerId && !ngoId && !all) {
      setHoursList([]);
      return;
    }

    if (!isFirestoreReady()) {
      const refreshLocal = () => {
        const list = store.getHours();
        if (volunteerId) setHoursList(list.filter((h) => h.volunteerId === volunteerId));
        else if (ngoId) setHoursList(list.filter((h) => h.ngoId === ngoId));
        else setHoursList(list);
      };
      refreshLocal();
      const unsubBus = realtimeBus.subscribe("hours:changed", refreshLocal);
      return () => unsubBus();
    }

    setLoading(true);
    let unsubFirestore;
    if (volunteerId) {
      unsubFirestore = firestoreHours.subscribeByVolunteer(
        volunteerId,
        (hours) => {
          setHoursList(hours);
          setLoading(false);
        },
        (err) => {
          setError(err.message);
          setLoading(false);
        }
      );
    } else if (ngoId) {
      unsubFirestore = firestoreHours.subscribeByNgo(
        ngoId,
        (hours) => {
          setHoursList(hours);
          setLoading(false);
        },
        (err) => {
          setError(err.message);
          setLoading(false);
        }
      );
    } else {
      unsubFirestore = firestoreHours.subscribeAll(
        (hours) => {
          setHoursList(hours);
          setLoading(false);
        },
        (err) => {
          setError(err.message);
          setLoading(false);
        }
      );
    }

    return () => {
      if (unsubFirestore) unsubFirestore();
    };
  }, [volunteerId, ngoId, all]);

  const totalVerifiedHours = useMemo(() => {
    return hoursList.reduce((acc, h) => acc + (h.isVerified ? Number(h.hours) || 0 : 0), 0);
  }, [hoursList]);

  const monthlyData = useMemo(() => {
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthTotals = {};
    const now = new Date();
    const activeMonths = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const m = monthNames[d.getMonth()];
      activeMonths.push(m);
      monthTotals[m] = 0;
    }

    hoursList.forEach((h) => {
      if (h.isVerified && (h.date || h.verifiedAt || h.createdAt)) {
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
 * 6. REAL-TIME CERTIFICATES HOOK (Role-scoped)
 */
export function useRealtimeCertificates(volunteerId, ngoId, all = false) {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!volunteerId && !ngoId && !all) {
      setCertificates([]);
      return;
    }

    if (!isFirestoreReady()) {
      const refreshLocal = () => {
        const list = store.getCertificates();
        if (volunteerId) setCertificates(list.filter((c) => c.volunteerId === volunteerId));
        else if (ngoId) setCertificates(list.filter((c) => c.ngoId === ngoId));
        else setCertificates(list);
      };
      refreshLocal();
      const unsubBus = realtimeBus.subscribe("certificates:changed", refreshLocal);
      return () => unsubBus();
    }

    setLoading(true);
    let unsubFirestore;
    if (volunteerId) {
      unsubFirestore = firestoreCertificates.subscribeByVolunteer(
        volunteerId,
        (certs) => {
          setCertificates(certs);
          setLoading(false);
        },
        (err) => {
          setError(err.message);
          setLoading(false);
        }
      );
    } else if (ngoId) {
      unsubFirestore = firestoreCertificates.subscribeByNgo(
        ngoId,
        (certs) => {
          setCertificates(certs);
          setLoading(false);
        },
        (err) => {
          setError(err.message);
          setLoading(false);
        }
      );
    } else {
      unsubFirestore = firestoreCertificates.subscribeAll(
        (certs) => {
          setCertificates(certs);
          setLoading(false);
        },
        (err) => {
          setError(err.message);
          setLoading(false);
        }
      );
    }

    return () => {
      if (unsubFirestore) unsubFirestore();
    };
  }, [volunteerId, ngoId, all]);

  return { certificates, loading, error };
}

/**
 * Single Certificate Lookup Hook
 */
export function useRealtimeCertificate(id) {
  const [certificate, setCertificate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!id) return;
    let isMounted = true;

    const performLookup = async () => {
      setLoading(true);
      if (!isFirestoreReady()) {
        const local = store.getCertificateById(id);
        if (isMounted) setCertificate(local || null);
        if (isMounted) setLoading(false);
        return;
      }

      try {
        const remote = await firestoreCertificates.get(id);
        if (isMounted) setCertificate(remote || null);
      } catch (e) {
        if (isMounted) setError(e.message);
      }
      if (isMounted) setLoading(false);
    };

    performLookup();

    let unsubFirestore;
    if (isFirestoreReady()) {
      unsubFirestore = firestoreCertificates.subscribe(
        id,
        (cert) => {
          if (isMounted) setCertificate(cert || null);
        },
        (err) => setError(err.message)
      );
    }

    return () => {
      isMounted = false;
      if (unsubFirestore) unsubFirestore();
    };
  }, [id]);

  return { certificate, loading, error };
}

/**
 * 7. REAL-TIME USERS HOOK (Admin-only!)
 */
export function useRealtimeUsers({ enabled = true } = {}) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!enabled) {
      setUsers([]);
      return;
    }

    if (!isFirestoreReady()) {
      const refreshLocal = () => setUsers(store.getUsers());
      refreshLocal();
      const unsubBus = realtimeBus.subscribe("users:changed", refreshLocal);
      return () => unsubBus();
    }

    setLoading(true);
    const unsubFirestore = firestoreUsers.subscribeAll(
      (remoteUsers) => {
        setUsers(remoteUsers || []);
        setLoading(false);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );

    return () => {
      if (unsubFirestore) unsubFirestore();
    };
  }, [enabled]);

  return { users, loading, error };
}

/**
 * 8. REAL-TIME EVENT REGISTRATIONS HOOK (Role-scoped: Admin, NGO, or Volunteer)
 */
export function useRealtimeEventRegistrations({ volunteerId, ngoId, all = false } = {}) {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isFirestoreReady()) {
      setLoading(false);
      return;
    }

    if (!all && !volunteerId && !ngoId) {
      setRegistrations([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const unsub = all
      ? firestoreEventRegistrations.subscribeAll(
          (items) => {
            setRegistrations(items);
            setLoading(false);
          },
          (err) => {
            setError(err?.message || "Failed to load registrations.");
            setLoading(false);
          }
        )
      : ngoId
      ? firestoreEventRegistrations.subscribeByNgo(
          ngoId,
          (items) => {
            setRegistrations(items);
            setLoading(false);
          },
          (err) => {
            setError(err?.message || "Failed to load NGO registrations.");
            setLoading(false);
          }
        )
      : firestoreEventRegistrations.subscribeByVolunteer(
          volunteerId,
          (items) => {
            setRegistrations(items);
            setLoading(false);
          },
          (err) => {
            setError(err?.message || "Failed to load your registrations.");
            setLoading(false);
          }
        );

    return () => {
      if (unsub) unsub();
    };
  }, [volunteerId, ngoId, all]);

  return { registrations, loading, error };
}

/**
 * 9. REAL-TIME CERTIFICATE APPLICATIONS HOOK
 */
export function useRealtimeCertificateApplications({ volunteerId, all = false } = {}) {
  const [certificateApplications, setCertificateApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!isFirestoreReady()) {
      setLoading(false);
      return;
    }

    if (!all && !volunteerId) {
      setCertificateApplications([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const unsub = all
      ? firestoreCertificateApplications.subscribeAll(
          (items) => {
            setCertificateApplications(items);
            setLoading(false);
          },
          (err) => {
            setError(err?.message || "Failed to load certificate applications.");
            setLoading(false);
          }
        )
      : firestoreCertificateApplications.subscribeByVolunteer(
          volunteerId,
          (items) => {
            setCertificateApplications(items);
            setLoading(false);
          },
          (err) => {
            setError(err?.message || "Failed to load your certificate applications.");
            setLoading(false);
          }
        );

    return () => {
      if (unsub) unsub();
    };
  }, [volunteerId, all]);

  return { certificateApplications, loading, error };
}

/**
 * 10. REAL-TIME ANNOUNCEMENTS HOOK
 */
export function useRealtimeAnnouncements() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(() => isFirestoreReady());

  useEffect(() => {
    if (!isFirestoreReady()) {
      setLoading(false);
      return;
    }
    const unsub = firestoreAnnouncements.subscribeAll(
      (list) => {
        setAnnouncements(list);
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => {
      if (unsub) unsub();
    };
  }, []);

  return { announcements, loading };
}

/**
 * 11. REAL-TIME AUDIT LOGS HOOK (Admin-only)
 */
export function useRealtimeAuditLogs({ enabled = false } = {}) {
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!enabled || !isFirestoreReady()) {
      setAuditLogs([]);
      return;
    }
    setLoading(true);
    const unsub = firestoreAuditLogs.subscribeAll(
      (logs) => {
        setAuditLogs(logs);
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => {
      if (unsub) unsub();
    };
  }, [enabled]);

  return { auditLogs, loading };
}

/**
 * 12. REAL-TIME PLATFORM CONFIG HOOK
 */
export function useRealtimePlatformConfig() {
  const [homepageConfig, setHomepageConfig] = useState(DEFAULT_HOMEPAGE_CONFIG);
  const [platformSettings, setPlatformSettings] = useState(DEFAULT_PLATFORM_SETTINGS);

  useEffect(() => {
    const unsubHome = firestorePlatformConfig.subscribeDoc(
      "homepage",
      DEFAULT_HOMEPAGE_CONFIG,
      setHomepageConfig
    );
    const unsubGen = firestorePlatformConfig.subscribeDoc(
      "general",
      DEFAULT_PLATFORM_SETTINGS,
      setPlatformSettings
    );
    return () => {
      if (unsubHome) unsubHome();
      if (unsubGen) unsubGen();
    };
  }, []);

  return { homepageConfig, platformSettings };
}

/**
 * 13. REAL-TIME NOTIFICATIONS HOOK (User-scoped)
 */
export function useRealtimeNotifications(userId) {
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!userId) {
      setNotifications([]);
      return;
    }

    if (!isFirestoreReady()) {
      setNotifications(store.getNotifications(userId));
      return;
    }

    const unsub = firestoreNotifications.subscribeByUser(userId, (items) => {
      const sorted = [...items].sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      );
      setNotifications(sorted);
    });
    return () => {
      if (unsub) unsub();
    };
  }, [userId]);

  return { notifications };
}
