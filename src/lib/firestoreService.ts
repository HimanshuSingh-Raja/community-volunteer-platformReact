import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  Unsubscribe,
  Firestore,
} from "firebase/firestore";
import { db, isRealFirebaseConfigured } from "./firebase";
import {
  User,
  NGO,
  VolunteerEvent,
  Campaign,
  Application,
  AttendanceRecord,
  VolunteerHours,
  Certificate,
  Notification,
} from "@/types";
import {
  INITIAL_USERS,
  INITIAL_NGOS,
  INITIAL_EVENTS,
  INITIAL_APPLICATIONS,
  INITIAL_ATTENDANCE,
  INITIAL_HOURS,
  INITIAL_CERTIFICATES,
  INITIAL_NOTIFICATIONS,
} from "./mockData";

/**
 * Official Firestore Collection Names
 */
export const COLLECTIONS = {
  USERS: "users",
  NGOS: "ngos",
  CAMPAIGNS: "campaigns",
  EVENTS: "campaigns",
  APPLICATIONS: "applications",
  ATTENDANCE: "attendance",
  VOLUNTEER_HOURS: "volunteerHours",
  HOURS: "volunteerHours",
  CERTIFICATES: "certificates",
  NOTIFICATIONS: "notifications",
} as const;

export const isFirestoreReady = (): boolean => {
  return Boolean(isRealFirebaseConfigured && db);
};

// ==========================================
// DOCUMENT MAPPING HELPERS
// ==========================================
export function mapUserDoc(d: any): User {
  const data = typeof d.data === "function" ? d.data() : d;
  return {
    ...data,
    uid: d.id || data.uid,
    displayName: data.fullName || data.displayName || "",
    phoneNumber: data.phone || data.phoneNumber || "",
    photoURL: data.profileImage || data.photoURL || "",
    status: data.isActive === false ? "suspended" : data.status || "active",
  } as User;
}

export function mapNgoDoc(d: any): NGO {
  const data = typeof d.data === "function" ? d.data() : d;
  return {
    ...data,
    id: d.id || data.id,
    name: data.organizationName || data.name || "",
    location: data.address || data.location || "",
    status: data.verificationStatus || data.status || "pending",
  } as NGO;
}

export function mapCampaignDoc(d: any): VolunteerEvent {
  const data = typeof d.data === "function" ? d.data() : d;
  return {
    ...data,
    id: d.id || data.id || data.campaignId,
    campaignId: d.id || data.id || data.campaignId,
    skillsRequired: data.requiredSkills || data.skillsRequired || [],
    requiredVolunteers: data.volunteersRequired ?? data.requiredVolunteers ?? 10,
    registeredCount: data.volunteersRegistered ?? data.registeredCount ?? 0,
    date: data.startDate || data.date || "",
  } as VolunteerEvent;
}

export function mapApplicationDoc(d: any): Application {
  const data = typeof d.data === "function" ? d.data() : d;
  return {
    ...data,
    id: d.id || data.id || data.applicationId,
    eventId: data.campaignId || data.eventId,
    status: data.applicationStatus || data.status || "pending",
  } as Application;
}

export function mapAttendanceDoc(d: any): AttendanceRecord {
  const data = typeof d.data === "function" ? d.data() : d;
  return {
    ...data,
    id: d.id || data.id || data.attendanceId,
    eventId: data.campaignId || data.eventId,
    status: data.attendanceStatus || data.status || "pending",
    verifiedHours: data.hoursWorked ?? data.verifiedHours ?? 0,
  } as AttendanceRecord;
}

export function mapHoursDoc(d: any): VolunteerHours {
  const data = typeof d.data === "function" ? d.data() : d;
  return {
    ...data,
    id: d.id || data.id,
    eventId: data.campaignId || data.eventId,
    isVerified: data.verificationStatus === "verified" || data.isVerified === true,
  } as VolunteerHours;
}

export function mapCertificateDoc(d: any): Certificate {
  const data = typeof d.data === "function" ? d.data() : d;
  return {
    ...data,
    id: d.id || data.id || data.certificateId,
    eventId: data.campaignId || data.eventId,
    totalVerifiedHours: data.totalHours ?? data.totalVerifiedHours ?? 0,
  } as Certificate;
}

export function mapNotificationDoc(d: any): Notification {
  const data = typeof d.data === "function" ? d.data() : d;
  return {
    ...data,
    id: d.id || data.id || data.notificationId,
    read: data.isRead !== undefined ? data.isRead : Boolean(data.read),
  } as Notification;
}

// ==========================================
// 1. USERS SERVICE (Collection: users)
// ==========================================
export const firestoreUsers = {
  async get(uid: string): Promise<User | null> {
    if (!isFirestoreReady()) return null;
    try {
      const snap = await getDoc(doc(db as Firestore, COLLECTIONS.USERS, uid));
      if (!snap.exists()) return null;
      return mapUserDoc(snap);
    } catch (err) {
      console.warn("Firestore: Error fetching user", err);
      return null;
    }
  },

  async getAll(): Promise<User[]> {
    if (!isFirestoreReady()) return [];
    try {
      const snap = await getDocs(collection(db as Firestore, COLLECTIONS.USERS));
      return snap.docs.map(mapUserDoc);
    } catch (err) {
      console.warn("Firestore: Error fetching users", err);
      return [];
    }
  },

  subscribeAll(
    callback: (users: User[]) => void,
    onError?: (err: any) => void
  ): () => void {
    if (!isFirestoreReady()) return () => {};
    try {
      return onSnapshot(
        collection(db as Firestore, COLLECTIONS.USERS),
        (snap) => {
          callback(snap.docs.map(mapUserDoc));
        },
        (err) => {
          console.warn("Firestore: Users real-time subscription notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: Users listener setup notice:", err);
      return () => {};
    }
  },

  subscribe(
    uid: string,
    callback: (user: User | null) => void,
    onError?: (err: any) => void
  ): () => void {
    if (!isFirestoreReady() || !uid) return () => {};
    try {
      return onSnapshot(
        doc(db as Firestore, COLLECTIONS.USERS, uid),
        (snap) => {
          callback(snap.exists() ? mapUserDoc(snap) : null);
        },
        (err) => {
          console.warn("Firestore: User doc real-time subscription notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: User doc listener setup notice:", err);
      return () => {};
    }
  },

  async set(user: User): Promise<boolean> {
    if (!isFirestoreReady()) return false;
    try {
      const firestorePayload = {
        uid: user.uid,
        fullName: user.displayName || user.fullName || "",
        displayName: user.displayName || "",
        email: user.email,
        phone: user.phoneNumber || user.phone || "",
        phoneNumber: user.phoneNumber || user.phone || "",
        role: user.role,
        createdAt: user.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        profileImage: user.photoURL || user.profileImage || "",
        photoURL: user.photoURL || user.profileImage || "",
        isActive: user.status !== "suspended",
        status: user.status || "active",
        skills: user.skills || [],
        interests: user.interests || [],
        totalHours: user.totalHours || 0,
        completedActivitiesCount: user.completedActivitiesCount || 0,
        ngoId: user.ngoId || null,
        location: user.location || "",
        bio: user.bio || "",
      };
      await setDoc(doc(db as Firestore, COLLECTIONS.USERS, user.uid), firestorePayload, { merge: true });
      return true;
    } catch (err) {
      console.error("Firestore: Error saving user", err);
      return false;
    }
  },

  async updateStatus(uid: string, status: "active" | "suspended"): Promise<boolean> {
    if (!isFirestoreReady()) return false;
    try {
      await updateDoc(doc(db as Firestore, COLLECTIONS.USERS, uid), {
        status,
        isActive: status === "active",
        updatedAt: new Date().toISOString(),
      });
      return true;
    } catch (err) {
      console.error("Firestore: Error updating user status", err);
      return false;
    }
  },
};

// ==========================================
// 2. NGOS SERVICE (Collection: ngos)
// ==========================================
export const firestoreNgos = {
  async get(id: string): Promise<NGO | null> {
    if (!isFirestoreReady()) return null;
    try {
      const snap = await getDoc(doc(db as Firestore, COLLECTIONS.NGOS, id));
      if (!snap.exists()) return null;
      return mapNgoDoc(snap);
    } catch (err) {
      console.warn("Firestore: Error fetching NGO", err);
      return null;
    }
  },

  async getAll(): Promise<NGO[]> {
    if (!isFirestoreReady()) return [];
    try {
      const snap = await getDocs(collection(db as Firestore, COLLECTIONS.NGOS));
      return snap.docs.map(mapNgoDoc);
    } catch (err) {
      console.warn("Firestore: Error fetching NGOs", err);
      return [];
    }
  },

  subscribeAll(
    callback: (ngos: NGO[]) => void,
    onError?: (err: any) => void
  ): () => void {
    if (!isFirestoreReady()) return () => {};
    try {
      return onSnapshot(
        collection(db as Firestore, COLLECTIONS.NGOS),
        (snap) => {
          callback(snap.docs.map(mapNgoDoc));
        },
        (err) => {
          console.warn("Firestore: NGOs real-time subscription notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: NGOs listener setup notice:", err);
      return () => {};
    }
  },

  subscribe(
    id: string,
    callback: (ngo: NGO | null) => void,
    onError?: (err: any) => void
  ): () => void {
    if (!isFirestoreReady() || !id) return () => {};
    try {
      return onSnapshot(
        doc(db as Firestore, COLLECTIONS.NGOS, id),
        (snap) => {
          callback(snap.exists() ? mapNgoDoc(snap) : null);
        },
        (err) => {
          console.warn("Firestore: NGO doc real-time subscription notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: NGO doc listener setup notice:", err);
      return () => {};
    }
  },

  async set(ngo: NGO): Promise<boolean> {
    if (!isFirestoreReady()) return false;
    try {
      const firestorePayload = {
        id: ngo.id,
        uid: ngo.userId || ngo.uid,
        userId: ngo.userId,
        organizationName: ngo.name || ngo.organizationName,
        name: ngo.name,
        description: ngo.description,
        address: ngo.location || ngo.address || "",
        location: ngo.location || ngo.address || "",
        city: ngo.city || "San Francisco",
        state: ngo.state || "CA",
        country: ngo.country || "USA",
        contactEmail: ngo.contactEmail,
        contactPhone: ngo.contactPhone,
        logo: ngo.logo,
        coverImage: ngo.coverImage || "",
        mission: ngo.mission || "",
        vision: ngo.vision || "",
        verificationStatus: ngo.status || ngo.verificationStatus || "pending",
        status: ngo.status || "pending",
        causes: ngo.causes || [],
        website: ngo.website || "",
        totalVolunteersEngaged: ngo.totalVolunteersEngaged || 0,
        totalEventsHosted: ngo.totalEventsHosted || 0,
        totalHoursDelivered: ngo.totalHoursDelivered || 0,
        createdAt: ngo.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await setDoc(doc(db as Firestore, COLLECTIONS.NGOS, ngo.id), firestorePayload, { merge: true });
      return true;
    } catch (err) {
      console.error("Firestore: Error saving NGO", err);
      return false;
    }
  },

  async updateStatus(id: string, status: "verified" | "rejected" | "pending"): Promise<boolean> {
    if (!isFirestoreReady()) return false;
    try {
      await updateDoc(doc(db as Firestore, COLLECTIONS.NGOS, id), {
        status,
        verificationStatus: status,
        updatedAt: new Date().toISOString(),
      });
      return true;
    } catch (err) {
      console.error("Firestore: Error updating NGO status", err);
      return false;
    }
  },
};

// ==========================================
// 3. CAMPAIGNS SERVICE (Collection: campaigns)
// ==========================================
export const firestoreEvents = {
  async get(id: string): Promise<VolunteerEvent | null> {
    if (!isFirestoreReady()) return null;
    try {
      const snap = await getDoc(doc(db as Firestore, COLLECTIONS.CAMPAIGNS, id));
      if (!snap.exists()) return null;
      return mapCampaignDoc(snap);
    } catch (err) {
      console.warn("Firestore: Error fetching campaign", err);
      return null;
    }
  },

  async getAll(): Promise<VolunteerEvent[]> {
    if (!isFirestoreReady()) return [];
    try {
      const snap = await getDocs(collection(db as Firestore, COLLECTIONS.CAMPAIGNS));
      return snap.docs.map(mapCampaignDoc);
    } catch (err) {
      console.warn("Firestore: Error fetching campaigns", err);
      return [];
    }
  },

  subscribeAll(
    callback: (events: VolunteerEvent[]) => void,
    onError?: (err: any) => void
  ): () => void {
    if (!isFirestoreReady()) return () => {};
    try {
      return onSnapshot(
        collection(db as Firestore, COLLECTIONS.CAMPAIGNS),
        (snap) => {
          callback(snap.docs.map(mapCampaignDoc));
        },
        (err) => {
          console.warn("Firestore: Campaigns real-time subscription notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: Campaigns listener setup notice:", err);
      return () => {};
    }
  },

  subscribeByNgo(
    ngoId: string,
    callback: (events: VolunteerEvent[]) => void,
    onError?: (err: any) => void
  ): () => void {
    if (!isFirestoreReady() || !ngoId) return () => {};
    try {
      const q = query(
        collection(db as Firestore, COLLECTIONS.CAMPAIGNS),
        where("ngoId", "==", ngoId)
      );
      return onSnapshot(
        q,
        (snap) => {
          callback(snap.docs.map(mapCampaignDoc));
        },
        (err) => {
          console.warn("Firestore: NGO campaigns real-time subscription notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: NGO campaigns listener setup notice:", err);
      return () => {};
    }
  },

  subscribe(
    id: string,
    callback: (event: VolunteerEvent | null) => void,
    onError?: (err: any) => void
  ): () => void {
    if (!isFirestoreReady() || !id) return () => {};
    try {
      return onSnapshot(
        doc(db as Firestore, COLLECTIONS.CAMPAIGNS, id),
        (snap) => {
          callback(snap.exists() ? mapCampaignDoc(snap) : null);
        },
        (err) => {
          console.warn("Firestore: Campaign doc real-time subscription notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: Campaign doc listener setup notice:", err);
      return () => {};
    }
  },

  async set(event: VolunteerEvent): Promise<boolean> {
    if (!isFirestoreReady()) return false;
    try {
      const firestorePayload = {
        id: event.id,
        campaignId: event.id,
        ngoId: event.ngoId,
        ngoName: event.ngoName,
        ngoLogo: event.ngoLogo || "",
        title: event.title,
        description: event.description,
        category: event.category,
        location: event.address ? `${event.address}, ${event.city}` : event.location || event.city,
        address: event.address || "",
        city: event.city || "",
        locationType: event.locationType || "on-site",
        requiredSkills: event.skillsRequired || event.requiredSkills || [],
        skillsRequired: event.skillsRequired || [],
        volunteersRequired: event.requiredVolunteers,
        requiredVolunteers: event.requiredVolunteers,
        volunteersRegistered: event.registeredCount,
        registeredCount: event.registeredCount,
        attendedCount: event.attendedCount || 0,
        startDate: event.date,
        date: event.date,
        endDate: event.endDate || event.date,
        startTime: event.startTime,
        endTime: event.endTime,
        durationHours: event.durationHours,
        applicationDeadline: event.applicationDeadline,
        status: event.status,
        bannerImage: event.bannerImage || "",
        prerequisites: event.prerequisites || "",
        perks: event.perks || [],
        contactEmail: event.contactEmail || "",
        contactPhone: event.contactPhone || "",
        createdAt: event.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await setDoc(doc(db as Firestore, COLLECTIONS.CAMPAIGNS, event.id), firestorePayload, { merge: true });
      return true;
    } catch (err) {
      console.error("Firestore: Error saving campaign", err);
      return false;
    }
  },

  async delete(id: string): Promise<boolean> {
    if (!isFirestoreReady()) return false;
    try {
      await deleteDoc(doc(db as Firestore, COLLECTIONS.CAMPAIGNS, id));
      return true;
    } catch (err) {
      console.error("Firestore: Error deleting campaign", err);
      return false;
    }
  },
};

// ==========================================
// 4. APPLICATIONS SERVICE (Collection: applications)
// ==========================================
export const firestoreApplications = {
  async getAll(): Promise<Application[]> {
    if (!isFirestoreReady()) return [];
    try {
      const snap = await getDocs(collection(db as Firestore, COLLECTIONS.APPLICATIONS));
      return snap.docs.map(mapApplicationDoc);
    } catch (err) {
      console.warn("Firestore: Error fetching applications", err);
      return [];
    }
  },

  subscribeAll(
    callback: (apps: Application[]) => void,
    onError?: (err: any) => void
  ): () => void {
    if (!isFirestoreReady()) return () => {};
    try {
      return onSnapshot(
        collection(db as Firestore, COLLECTIONS.APPLICATIONS),
        (snap) => {
          callback(snap.docs.map(mapApplicationDoc));
        },
        (err) => {
          console.warn("Firestore: Applications real-time subscription notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: Applications listener setup notice:", err);
      return () => {};
    }
  },

  subscribeByNgo(
    ngoId: string,
    callback: (apps: Application[]) => void,
    onError?: (err: any) => void
  ): () => void {
    if (!isFirestoreReady() || !ngoId) return () => {};
    try {
      const q = query(
        collection(db as Firestore, COLLECTIONS.APPLICATIONS),
        where("ngoId", "==", ngoId)
      );
      return onSnapshot(
        q,
        (snap) => {
          callback(snap.docs.map(mapApplicationDoc));
        },
        (err) => {
          console.warn("Firestore: NGO applications real-time subscription notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: NGO applications listener setup notice:", err);
      return () => {};
    }
  },

  subscribeByVolunteer(
    volunteerId: string,
    callback: (apps: Application[]) => void,
    onError?: (err: any) => void
  ): () => void {
    if (!isFirestoreReady() || !volunteerId) return () => {};
    try {
      const q = query(
        collection(db as Firestore, COLLECTIONS.APPLICATIONS),
        where("volunteerId", "==", volunteerId)
      );
      return onSnapshot(
        q,
        (snap) => {
          callback(snap.docs.map(mapApplicationDoc));
        },
        (err) => {
          console.warn("Firestore: Volunteer applications real-time subscription notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: Volunteer applications listener setup notice:", err);
      return () => {};
    }
  },

  async set(app: Application): Promise<boolean> {
    if (!isFirestoreReady()) return false;
    try {
      const firestorePayload = {
        id: app.id,
        applicationId: app.id,
        campaignId: app.eventId,
        eventId: app.eventId,
        eventTitle: app.eventTitle,
        eventDate: app.eventDate,
        ngoId: app.ngoId,
        ngoName: app.ngoName,
        volunteerId: app.volunteerId,
        volunteerName: app.volunteerName,
        volunteerEmail: app.volunteerEmail,
        volunteerPhone: app.volunteerPhone || "",
        skills: app.skills || [],
        motivationStatement: app.motivationStatement,
        applicationStatus: app.status,
        status: app.status,
        appliedAt: app.appliedAt || new Date().toISOString(),
        reviewedAt: app.reviewedAt || null,
        reviewRemarks: app.reviewRemarks || null,
        attendanceStatus: app.attendanceStatus || "pending",
        verifiedHours: app.verifiedHours || 0,
        certificateIssued: app.certificateIssued || false,
        certificateId: app.certificateId || null,
      };
      await setDoc(doc(db as Firestore, COLLECTIONS.APPLICATIONS, app.id), firestorePayload, { merge: true });
      return true;
    } catch (err) {
      console.error("Firestore: Error saving application", err);
      return false;
    }
  },

  async updateStatus(
    appId: string,
    status: Application["status"],
    remarks?: string
  ): Promise<boolean> {
    if (!isFirestoreReady()) return false;
    try {
      const updates: any = {
        status,
        applicationStatus: status,
        reviewedAt: new Date().toISOString(),
      };
      if (remarks !== undefined) updates.reviewRemarks = remarks;
      await updateDoc(doc(db as Firestore, COLLECTIONS.APPLICATIONS, appId), updates);
      return true;
    } catch (err) {
      console.error("Firestore: Error updating application status", err);
      return false;
    }
  },
};

// ==========================================
// 5. ATTENDANCE SERVICE (Collection: attendance)
// ==========================================
export const firestoreAttendance = {
  async getAll(): Promise<AttendanceRecord[]> {
    if (!isFirestoreReady()) return [];
    try {
      const snap = await getDocs(collection(db as Firestore, COLLECTIONS.ATTENDANCE));
      return snap.docs.map(mapAttendanceDoc);
    } catch (err) {
      console.warn("Firestore: Error fetching attendance", err);
      return [];
    }
  },

  subscribeAll(
    callback: (records: AttendanceRecord[]) => void,
    onError?: (err: any) => void
  ): () => void {
    if (!isFirestoreReady()) return () => {};
    try {
      return onSnapshot(
        collection(db as Firestore, COLLECTIONS.ATTENDANCE),
        (snap) => {
          callback(snap.docs.map(mapAttendanceDoc));
        },
        (err) => {
          console.warn("Firestore: Attendance real-time subscription notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: Attendance listener setup notice:", err);
      return () => {};
    }
  },

  subscribeByNgo(
    ngoId: string,
    callback: (records: AttendanceRecord[]) => void,
    onError?: (err: any) => void
  ): () => void {
    if (!isFirestoreReady() || !ngoId) return () => {};
    try {
      const q = query(
        collection(db as Firestore, COLLECTIONS.ATTENDANCE),
        where("ngoId", "==", ngoId)
      );
      return onSnapshot(
        q,
        (snap) => {
          callback(snap.docs.map(mapAttendanceDoc));
        },
        (err) => {
          console.warn("Firestore: NGO attendance real-time subscription notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: NGO attendance listener setup notice:", err);
      return () => {};
    }
  },

  subscribeByVolunteer(
    volunteerId: string,
    callback: (records: AttendanceRecord[]) => void,
    onError?: (err: any) => void
  ): () => void {
    if (!isFirestoreReady() || !volunteerId) return () => {};
    try {
      const q = query(
        collection(db as Firestore, COLLECTIONS.ATTENDANCE),
        where("volunteerId", "==", volunteerId)
      );
      return onSnapshot(
        q,
        (snap) => {
          callback(snap.docs.map(mapAttendanceDoc));
        },
        (err) => {
          console.warn("Firestore: Volunteer attendance real-time subscription notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: Volunteer attendance listener setup notice:", err);
      return () => {};
    }
  },

  async set(record: AttendanceRecord): Promise<boolean> {
    if (!isFirestoreReady()) return false;
    try {
      const firestorePayload = {
        id: record.id,
        attendanceId: record.id,
        campaignId: record.eventId,
        eventId: record.eventId,
        eventTitle: record.eventTitle,
        volunteerId: record.volunteerId,
        volunteerName: record.volunteerName,
        volunteerEmail: record.volunteerEmail,
        ngoId: record.ngoId,
        attendanceStatus: record.status,
        status: record.status,
        scheduledHours: record.scheduledHours || 4,
        hoursWorked: record.verifiedHours,
        verifiedHours: record.verifiedHours,
        verifiedBy: record.verifiedBy || "NGO Admin",
        verifiedByNgo: record.verifiedByNgo,
        verifiedAt: record.verifiedAt || new Date().toISOString(),
        notes: record.notes || "",
      };
      await setDoc(doc(db as Firestore, COLLECTIONS.ATTENDANCE, record.id), firestorePayload, {
        merge: true,
      });
      return true;
    } catch (err) {
      console.error("Firestore: Error saving attendance record", err);
      return false;
    }
  },
};

// ==========================================
// 6. VOLUNTEER HOURS SERVICE (Collection: volunteerHours)
// ==========================================
export const firestoreHours = {
  async getAll(): Promise<VolunteerHours[]> {
    if (!isFirestoreReady()) return [];
    try {
      const snap = await getDocs(collection(db as Firestore, COLLECTIONS.VOLUNTEER_HOURS));
      return snap.docs.map(mapHoursDoc);
    } catch (err) {
      console.warn("Firestore: Error fetching volunteer hours", err);
      return [];
    }
  },

  subscribeAll(
    callback: (records: VolunteerHours[]) => void,
    onError?: (err: any) => void
  ): () => void {
    if (!isFirestoreReady()) return () => {};
    try {
      return onSnapshot(
        collection(db as Firestore, COLLECTIONS.VOLUNTEER_HOURS),
        (snap) => {
          callback(snap.docs.map(mapHoursDoc));
        },
        (err) => {
          console.warn("Firestore: Hours real-time subscription notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: Hours listener setup notice:", err);
      return () => {};
    }
  },

  subscribeByVolunteer(
    volunteerId: string,
    callback: (records: VolunteerHours[]) => void,
    onError?: (err: any) => void
  ): () => void {
    if (!isFirestoreReady() || !volunteerId) return () => {};
    try {
      const q = query(
        collection(db as Firestore, COLLECTIONS.VOLUNTEER_HOURS),
        where("volunteerId", "==", volunteerId)
      );
      return onSnapshot(
        q,
        (snap) => {
          callback(snap.docs.map(mapHoursDoc));
        },
        (err) => {
          console.warn("Firestore: Volunteer hours real-time subscription notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: Volunteer hours listener setup notice:", err);
      return () => {};
    }
  },

  async add(record: VolunteerHours): Promise<boolean> {
    if (!isFirestoreReady()) return false;
    try {
      const firestorePayload = {
        id: record.id,
        volunteerId: record.volunteerId,
        volunteerName: record.volunteerName,
        campaignId: record.eventId,
        eventId: record.eventId,
        eventTitle: record.eventTitle,
        ngoId: record.ngoId,
        ngoName: record.ngoName,
        hours: record.hours,
        category: record.category,
        verificationStatus: record.isVerified ? "verified" : "pending",
        isVerified: record.isVerified,
        createdAt: record.verifiedAt || record.date || new Date().toISOString(),
        date: record.date,
        verifiedAt: record.verifiedAt || new Date().toISOString(),
        verifiedBy: record.verifiedBy,
      };
      await setDoc(doc(db as Firestore, COLLECTIONS.VOLUNTEER_HOURS, record.id), firestorePayload, {
        merge: true,
      });
      return true;
    } catch (err) {
      console.error("Firestore: Error logging volunteer hours", err);
      return false;
    }
  },
};

// ==========================================
// 7. CERTIFICATES SERVICE (Collection: certificates)
// ==========================================
export const firestoreCertificates = {
  async getAll(): Promise<Certificate[]> {
    if (!isFirestoreReady()) return [];
    try {
      const snap = await getDocs(collection(db as Firestore, COLLECTIONS.CERTIFICATES));
      return snap.docs.map(mapCertificateDoc);
    } catch (err) {
      console.warn("Firestore: Error fetching certificates", err);
      return [];
    }
  },

  async get(id: string): Promise<Certificate | null> {
    if (!isFirestoreReady()) return null;
    try {
      const snap = await getDoc(doc(db as Firestore, COLLECTIONS.CERTIFICATES, id));
      if (!snap.exists()) return null;
      return mapCertificateDoc(snap);
    } catch (err) {
      console.warn("Firestore: Error fetching certificate by id", err);
      return null;
    }
  },

  subscribeAll(
    callback: (certs: Certificate[]) => void,
    onError?: (err: any) => void
  ): () => void {
    if (!isFirestoreReady()) return () => {};
    try {
      return onSnapshot(
        collection(db as Firestore, COLLECTIONS.CERTIFICATES),
        (snap) => {
          callback(snap.docs.map(mapCertificateDoc));
        },
        (err) => {
          console.warn("Firestore: Certificates real-time subscription notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: Certificates listener setup notice:", err);
      return () => {};
    }
  },

  subscribeByVolunteer(
    volunteerId: string,
    callback: (certs: Certificate[]) => void,
    onError?: (err: any) => void
  ): () => void {
    if (!isFirestoreReady() || !volunteerId) return () => {};
    try {
      const q = query(
        collection(db as Firestore, COLLECTIONS.CERTIFICATES),
        where("volunteerId", "==", volunteerId)
      );
      return onSnapshot(
        q,
        (snap) => {
          callback(snap.docs.map(mapCertificateDoc));
        },
        (err) => {
          console.warn("Firestore: Volunteer certificates real-time subscription notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: Volunteer certificates listener setup notice:", err);
      return () => {};
    }
  },

  subscribeByNgo(
    ngoId: string,
    callback: (certs: Certificate[]) => void,
    onError?: (err: any) => void
  ): () => void {
    if (!isFirestoreReady() || !ngoId) return () => {};
    try {
      const q = query(
        collection(db as Firestore, COLLECTIONS.CERTIFICATES),
        where("ngoId", "==", ngoId)
      );
      return onSnapshot(
        q,
        (snap) => {
          callback(snap.docs.map(mapCertificateDoc));
        },
        (err) => {
          console.warn("Firestore: NGO certificates real-time subscription notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: NGO certificates listener setup notice:", err);
      return () => {};
    }
  },

  subscribe(
    id: string,
    callback: (cert: Certificate | null) => void,
    onError?: (err: any) => void
  ): () => void {
    if (!isFirestoreReady() || !id) return () => {};
    try {
      return onSnapshot(
        doc(db as Firestore, COLLECTIONS.CERTIFICATES, id),
        (snap) => {
          callback(snap.exists() ? mapCertificateDoc(snap) : null);
        },
        (err) => {
          console.warn("Firestore: Certificate doc real-time subscription notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: Certificate doc listener setup notice:", err);
      return () => {};
    }
  },

  async add(certificate: Certificate): Promise<boolean> {
    if (!isFirestoreReady()) return false;
    try {
      const firestorePayload = {
        id: certificate.id,
        certificateId: certificate.id,
        volunteerId: certificate.volunteerId,
        volunteerName: certificate.volunteerName,
        volunteerEmail: certificate.volunteerEmail,
        campaignId: certificate.eventId,
        eventId: certificate.eventId,
        activityName: certificate.activityName,
        category: certificate.category,
        ngoId: certificate.ngoId,
        ngoName: certificate.ngoName,
        ngoSignatoryName: certificate.ngoSignatoryName || "",
        ngoSignatoryTitle: certificate.ngoSignatoryTitle || "",
        totalHours: certificate.totalVerifiedHours,
        totalVerifiedHours: certificate.totalVerifiedHours,
        completionDate: certificate.completionDate,
        issuedAt: certificate.issuedAt,
        certificateUrl: certificate.certificateUrl || "",
        verificationCode: certificate.verificationCode,
        skillsDemonstrated: certificate.skillsDemonstrated || [],
      };
      await setDoc(doc(db as Firestore, COLLECTIONS.CERTIFICATES, certificate.id), firestorePayload, {
        merge: true,
      });
      return true;
    } catch (err) {
      console.error("Firestore: Error adding certificate", err);
      return false;
    }
  },
};

// ==========================================
// 8. NOTIFICATIONS SERVICE (Collection: notifications)
// ==========================================
export const firestoreNotifications = {
  async getAll(): Promise<Notification[]> {
    if (!isFirestoreReady()) return [];
    try {
      const snap = await getDocs(collection(db as Firestore, COLLECTIONS.NOTIFICATIONS));
      return snap.docs.map(mapNotificationDoc);
    } catch (err) {
      console.warn("Firestore: Error fetching notifications", err);
      return [];
    }
  },

  subscribeByUser(
    userId: string,
    callback: (notifs: Notification[]) => void,
    onError?: (err: any) => void
  ): () => void {
    if (!isFirestoreReady() || !userId) return () => {};
    try {
      const q = query(
        collection(db as Firestore, COLLECTIONS.NOTIFICATIONS),
        where("userId", "==", userId)
      );
      return onSnapshot(
        q,
        (snap) => {
          callback(snap.docs.map(mapNotificationDoc));
        },
        (err) => {
          console.warn("Firestore: Notifications real-time subscription notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: Notifications listener setup notice:", err);
      return () => {};
    }
  },

  async add(notif: Notification): Promise<boolean> {
    if (!isFirestoreReady()) return false;
    try {
      const firestorePayload = {
        id: notif.id,
        notificationId: notif.id,
        userId: notif.userId,
        title: notif.title,
        message: notif.message,
        type: notif.type,
        isRead: notif.read,
        read: notif.read,
        link: notif.link || "",
        createdAt: notif.createdAt || new Date().toISOString(),
      };
      await setDoc(doc(db as Firestore, COLLECTIONS.NOTIFICATIONS, notif.id), firestorePayload, {
        merge: true,
      });
      return true;
    } catch (err) {
      console.error("Firestore: Error creating notification", err);
      return false;
    }
  },

  async markRead(id: string): Promise<boolean> {
    if (!isFirestoreReady()) return false;
    try {
      await updateDoc(doc(db as Firestore, COLLECTIONS.NOTIFICATIONS, id), {
        read: true,
        isRead: true,
      });
      return true;
    } catch (err) {
      console.error("Firestore: Error marking notification read", err);
      return false;
    }
  },
};

// ==========================================
// ONE-CLICK CLOUD FIRESTORE SEEDER
// ==========================================
export async function seedFirestoreDatabase(): Promise<{
  success: boolean;
  message: string;
  details?: Record<string, number>;
}> {
  if (!isFirestoreReady()) {
    return {
      success: false,
      message:
        "Firebase credentials not detected in .env.local. Please add your Firebase configuration to connect to Cloud Firestore.",
    };
  }

  try {
    let counts = {
      users: 0,
      ngos: 0,
      campaigns: 0,
      applications: 0,
      attendance: 0,
      volunteerHours: 0,
      certificates: 0,
      notifications: 0,
    };

    for (const u of INITIAL_USERS) {
      await firestoreUsers.set(u);
      counts.users++;
    }

    for (const n of INITIAL_NGOS) {
      await firestoreNgos.set(n);
      counts.ngos++;
    }

    for (const e of INITIAL_EVENTS) {
      await firestoreEvents.set(e);
      counts.campaigns++;
    }

    for (const a of INITIAL_APPLICATIONS) {
      await firestoreApplications.set(a);
      counts.applications++;
    }

    for (const att of INITIAL_ATTENDANCE) {
      await firestoreAttendance.set(att);
      counts.attendance++;
    }

    for (const h of INITIAL_HOURS) {
      await firestoreHours.add(h);
      counts.volunteerHours++;
    }

    for (const c of INITIAL_CERTIFICATES) {
      await firestoreCertificates.add(c);
      counts.certificates++;
    }

    for (const notif of INITIAL_NOTIFICATIONS) {
      await firestoreNotifications.add(notif);
      counts.notifications++;
    }

    return {
      success: true,
      message: "Cloud Firestore populated with complete Academic Schema dataset!",
      details: counts,
    };
  } catch (err: any) {
    console.error("Firestore seed error:", err);
    return {
      success: false,
      message: err.message || "Failed to seed Cloud Firestore collections.",
    };
  }
}
