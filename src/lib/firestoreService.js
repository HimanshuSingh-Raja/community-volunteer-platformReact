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
  increment,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { auth, db, storage, isRealFirebaseConfigured } from "./firebase";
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
  EVENT_REGISTRATIONS: "eventRegistrations",
  CERTIFICATE_APPLICATIONS: "certificateApplications",
  ATTENDANCE: "attendance",
  VOLUNTEER_HOURS: "volunteerHours",
  HOURS: "volunteerHours",
  CERTIFICATES: "certificates",
  NOTIFICATIONS: "notifications",
  ANNOUNCEMENTS: "announcements",
  AUDIT_LOGS: "audit_logs",
  PLATFORM_CONFIG: "platform_config",
};

export const isFirestoreReady = () => {
  return Boolean(isRealFirebaseConfigured && db);
};

// ==========================================
// DOCUMENT MAPPING HELPERS
// ==========================================
export function mapUserDoc(d) {
  const data = typeof d.data === "function" ? d.data() : d;
  return {
    ...data,
    uid: d.id || data.uid,
    displayName: data.fullName || data.displayName || "",
    phoneNumber: data.phone || data.phoneNumber || "",
    photoURL: data.profileImage || data.photoURL || "",
    status: data.isActive === false ? "suspended" : data.status || "active",
  };
}

export function mapNgoDoc(d) {
  const data = typeof d.data === "function" ? d.data() : d;
  return {
    ...data,
    id: d.id || data.id,
    name: data.organizationName || data.name || "",
    location: data.address || data.location || "",
    status: data.verificationStatus || data.status || "pending",
  };
}

export function mapCampaignDoc(d) {
  const data = typeof d.data === "function" ? d.data() : d;
  return {
    ...data,
    id: d.id || data.id || data.campaignId,
    campaignId: d.id || data.id || data.campaignId,
    skillsRequired: data.requiredSkills || data.skillsRequired || [],
    requiredVolunteers: data.volunteersRequired ?? data.requiredVolunteers ?? 10,
    registeredCount: data.volunteersRegistered ?? data.registeredCount ?? 0,
    date: data.startDate || data.date || "",
    approvalStatus: data.approvalStatus || "approved",
  };
}

export function mapApplicationDoc(d) {
  const data = typeof d.data === "function" ? d.data() : d;
  return {
    ...data,
    id: d.id || data.id || data.applicationId,
    eventId: data.campaignId || data.eventId,
    status: data.applicationStatus || data.status || "pending",
  };
}

export function mapAttendanceDoc(d) {
  const data = typeof d.data === "function" ? d.data() : d;
  return {
    ...data,
    id: d.id || data.id || data.attendanceId,
    eventId: data.campaignId || data.eventId,
    status: data.attendanceStatus || data.status || "pending",
    verifiedHours: data.hoursWorked ?? data.verifiedHours ?? 0,
  };
}

export function mapHoursDoc(d) {
  const data = typeof d.data === "function" ? d.data() : d;
  return {
    ...data,
    id: d.id || data.id,
    eventId: data.campaignId || data.eventId,
    isVerified: data.verificationStatus === "verified" || data.isVerified === true,
  };
}

export function mapCertificateDoc(d) {
  const data = typeof d.data === "function" ? d.data() : d;
  return {
    ...data,
    id: d.id || data.id || data.certificateId,
    certificateId: d.id || data.certificateId || data.id,
    eventId: data.campaignId || data.eventId,
    eventName: data.eventName || data.activityName || "",
    activityName: data.activityName || data.eventName || "",
    certificateName: data.certificateName || data.activityName || data.eventName || "Certificate of Participation",
    email: data.email || data.volunteerEmail || "",
    volunteerEmail: data.volunteerEmail || data.email || "",
    fileUrl: data.fileUrl || data.certificateUrl || "",
    certificateUrl: data.certificateUrl || data.fileUrl || "",
    issueDate: data.issueDate || data.issuedAt || "",
    issuedAt: data.issuedAt || data.issueDate || "",
    status: data.status || "Issued",
    totalVerifiedHours: data.totalHours ?? data.totalVerifiedHours ?? 0,
  };
}

export function mapEventRegistrationDoc(d) {
  const data = typeof d.data === "function" ? d.data() : d;
  const rawStatus = data.status || "Pending";
  const normalizedStatus =
    rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1).toLowerCase();
  return {
    ...data,
    id: d.id || data.registrationId || data.id,
    registrationId: data.registrationId || d.id || data.id,
    volunteerId: data.volunteerId || "",
    volunteerName: data.volunteerName || "",
    email: data.email || data.volunteerEmail || "",
    phone: data.phone || data.volunteerPhone || "",
    eventId: data.eventId || "",
    eventName: data.eventName || data.eventTitle || "",
    registrationDate: data.registrationDate || data.appliedAt || "",
    status: normalizedStatus,
  };
}

export function mapCertificateApplicationDoc(d) {
  const data = typeof d.data === "function" ? d.data() : d;
  const rawStatus = data.status || "Pending";
  const normalizedStatus =
    rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1).toLowerCase();
  return {
    ...data,
    id: d.id || data.applicationId || data.id,
    applicationId: data.applicationId || d.id || data.id,
    registrationId: data.registrationId || "",
    volunteerId: data.volunteerId || "",
    volunteerName: data.volunteerName || "",
    email: data.email || "",
    eventId: data.eventId || "",
    eventName: data.eventName || "",
    applicationDate: data.applicationDate || "",
    status: normalizedStatus,
  };
}

export function mapNotificationDoc(d) {
  const data = typeof d.data === "function" ? d.data() : d;
  return {
    ...data,
    id: d.id || data.id || data.notificationId,
    read: data.isRead !== undefined ? data.isRead : Boolean(data.read),
  };
}

// ==========================================
// 1. USERS SERVICE (Collection: users)
// ==========================================
export const firestoreUsers = {
  async get(uid) {
    if (!isFirestoreReady()) return null;
    try {
      const snap = await getDoc(doc(db, COLLECTIONS.USERS, uid));
      if (!snap.exists()) return null;
      return mapUserDoc(snap);
    } catch (err) {
      console.warn("Firestore: Error fetching user", err);
      return null;
    }
  },

  async getAll() {
    if (!isFirestoreReady()) return [];
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.USERS));
      return snap.docs.map(mapUserDoc);
    } catch (err) {
      console.warn("Firestore: Error fetching users", err);
      return [];
    }
  },

  subscribeAll(callback, onError) {
    if (!isFirestoreReady()) return () => {};
    try {
      return onSnapshot(
        collection(db, COLLECTIONS.USERS),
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

  subscribe(uid, callback, onError) {
    if (!isFirestoreReady() || !uid) return () => {};
    try {
      return onSnapshot(
        doc(db, COLLECTIONS.USERS, uid),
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

  async set(user) {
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
      await setDoc(doc(db, COLLECTIONS.USERS, user.uid), firestorePayload, { merge: true });
      return true;
    } catch (err) {
      console.error("Firestore: Error saving user", err);
      return false;
    }
  },

  async updateStatus(uid, status) {
    if (!isFirestoreReady()) return false;
    try {
      await updateDoc(doc(db, COLLECTIONS.USERS, uid), {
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

  async updateRole(uid, role) {
    if (!isFirestoreReady()) return false;
    if (!["volunteer", "ngo", "admin"].includes(role)) return false;
    try {
      await updateDoc(doc(db, COLLECTIONS.USERS, uid), {
        role,
        updatedAt: new Date().toISOString(),
      });
      return true;
    } catch (err) {
      console.error("Firestore: Error updating user role", err);
      return false;
    }
  },
};

// ==========================================
// 2. NGOS SERVICE (Collection: ngos)
// ==========================================
export const firestoreNgos = {
  async get(id) {
    if (!isFirestoreReady()) return null;
    try {
      const snap = await getDoc(doc(db, COLLECTIONS.NGOS, id));
      if (!snap.exists()) return null;
      return mapNgoDoc(snap);
    } catch (err) {
      console.warn("Firestore: Error fetching NGO", err);
      return null;
    }
  },

  async getByUserId(userId) {
    if (!isFirestoreReady() || !userId) return null;
    try {
      const q = query(collection(db, COLLECTIONS.NGOS), where("userId", "==", userId));
      const snap = await getDocs(q);
      if (snap.empty) return null;
      return mapNgoDoc(snap.docs[0]);
    } catch (err) {
      console.warn("Firestore: Error fetching NGO by userId", err);
      return null;
    }
  },

  async getAll() {
    if (!isFirestoreReady()) return [];
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.NGOS));
      return snap.docs.map(mapNgoDoc);
    } catch (err) {
      console.warn("Firestore: Error fetching NGOs", err);
      return [];
    }
  },

  subscribeAll(callback, onError) {
    if (!isFirestoreReady()) return () => {};
    try {
      return onSnapshot(
        collection(db, COLLECTIONS.NGOS),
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

  subscribe(id, callback, onError) {
    if (!isFirestoreReady() || !id) return () => {};
    try {
      return onSnapshot(
        doc(db, COLLECTIONS.NGOS, id),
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

  async set(ngo) {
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
      await setDoc(doc(db, COLLECTIONS.NGOS, ngo.id), firestorePayload, { merge: true });
      return true;
    } catch (err) {
      console.error("Firestore: Error saving NGO", err);
      return false;
    }
  },

  async updateStatus(id, status) {
    if (!isFirestoreReady()) return false;
    try {
      await updateDoc(doc(db, COLLECTIONS.NGOS, id), {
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
  async get(id) {
    if (!isFirestoreReady()) return null;
    try {
      const snap = await getDoc(doc(db, COLLECTIONS.CAMPAIGNS, id));
      if (!snap.exists()) return null;
      return mapCampaignDoc(snap);
    } catch (err) {
      console.warn("Firestore: Error fetching campaign", err);
      return null;
    }
  },

  async getAll() {
    if (!isFirestoreReady()) return [];
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.CAMPAIGNS));
      return snap.docs.map(mapCampaignDoc);
    } catch (err) {
      console.warn("Firestore: Error fetching campaigns", err);
      return [];
    }
  },

  subscribeAll(callback, onError) {
    if (!isFirestoreReady()) return () => {};
    try {
      return onSnapshot(
        collection(db, COLLECTIONS.CAMPAIGNS),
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

  subscribeByNgo(ngoId, callback, onError) {
    if (!isFirestoreReady() || !ngoId) return () => {};
    try {
      const q = query(
        collection(db, COLLECTIONS.CAMPAIGNS),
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

  subscribe(id, callback, onError) {
    if (!isFirestoreReady() || !id) return () => {};
    try {
      return onSnapshot(
        doc(db, COLLECTIONS.CAMPAIGNS, id),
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

  async set(event) {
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
        status: event.status || "upcoming",
        approvalStatus: event.approvalStatus || "approved",
        bannerImage: event.bannerImage || "",
        prerequisites: event.prerequisites || "",
        perks: event.perks || [],
        contactEmail: event.contactEmail || "",
        contactPhone: event.contactPhone || "",
        createdAt: event.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await setDoc(doc(db, COLLECTIONS.CAMPAIGNS, event.id), firestorePayload, { merge: true });
      return true;
    } catch (err) {
      console.error("Firestore: Error saving campaign", err);
      return false;
    }
  },

  async updateApprovalAndStatus(id, { status, approvalStatus, adminNotes } = {}) {
    if (!isFirestoreReady()) return false;
    try {
      const updates = { updatedAt: new Date().toISOString() };
      if (status !== undefined) updates.status = status;
      if (approvalStatus !== undefined) updates.approvalStatus = approvalStatus;
      if (adminNotes !== undefined) updates.adminNotes = adminNotes;
      await updateDoc(doc(db, COLLECTIONS.CAMPAIGNS, id), updates);
      return true;
    } catch (err) {
      console.error("Firestore: Error updating campaign status", err);
      return false;
    }
  },

  async delete(id) {
    if (!isFirestoreReady()) return false;
    try {
      await deleteDoc(doc(db, COLLECTIONS.CAMPAIGNS, id));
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
  async getAll() {
    if (!isFirestoreReady()) return [];
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.APPLICATIONS));
      return snap.docs.map(mapApplicationDoc);
    } catch (err) {
      console.warn("Firestore: Error fetching applications", err);
      return [];
    }
  },

  subscribeAll(callback, onError) {
    if (!isFirestoreReady()) return () => {};
    try {
      return onSnapshot(
        collection(db, COLLECTIONS.APPLICATIONS),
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

  subscribeByNgo(ngoId, callback, onError) {
    if (!isFirestoreReady() || !ngoId) return () => {};
    try {
      const q = query(
        collection(db, COLLECTIONS.APPLICATIONS),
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

  subscribeByVolunteer(volunteerId, callback, onError) {
    if (!isFirestoreReady() || !volunteerId) return () => {};
    try {
      const q = query(
        collection(db, COLLECTIONS.APPLICATIONS),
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

  async set(app) {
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
      await setDoc(doc(db, COLLECTIONS.APPLICATIONS, app.id), firestorePayload, { merge: true });
      return true;
    } catch (err) {
      console.error("Firestore: Error saving application", err);
      return false;
    }
  },

  async updateStatus(appId, status, remarks) {
    if (!isFirestoreReady()) return false;
    try {
      const updates = {
        status,
        applicationStatus: status,
        reviewedAt: new Date().toISOString(),
      };
      if (remarks !== undefined) updates.reviewRemarks = remarks;
      await updateDoc(doc(db, COLLECTIONS.APPLICATIONS, appId), updates);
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
  async getAll() {
    if (!isFirestoreReady()) return [];
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.ATTENDANCE));
      return snap.docs.map(mapAttendanceDoc);
    } catch (err) {
      console.warn("Firestore: Error fetching attendance", err);
      return [];
    }
  },

  subscribeAll(callback, onError) {
    if (!isFirestoreReady()) return () => {};
    try {
      return onSnapshot(
        collection(db, COLLECTIONS.ATTENDANCE),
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

  subscribeByNgo(ngoId, callback, onError) {
    if (!isFirestoreReady() || !ngoId) return () => {};
    try {
      const q = query(
        collection(db, COLLECTIONS.ATTENDANCE),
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

  subscribeByVolunteer(volunteerId, callback, onError) {
    if (!isFirestoreReady() || !volunteerId) return () => {};
    try {
      const q = query(
        collection(db, COLLECTIONS.ATTENDANCE),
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

  async set(record) {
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
        verifiedByNgo: Boolean(record.verifiedByNgo),
        verifiedAt: record.verifiedAt || null,
        checkInTime: record.checkInTime || "",
        checkOutTime: record.checkOutTime || "",
        serviceDate: record.serviceDate || "",
        timeHistory: record.timeHistory || [],
        notes: record.notes || "",
        updatedAt: new Date().toISOString(),
      };
      await setDoc(doc(db, COLLECTIONS.ATTENDANCE, record.id), firestorePayload, {
        merge: true,
      });
      return true;
    } catch (err) {
      console.error("Firestore: Error saving attendance record", err);
      return false;
    }
  },

  buildDocId(eventId, volunteerId) {
    return `${eventId}__${volunteerId}`;
  },

  async ensureSlot(reg) {
    if (!isFirestoreReady()) return false;
    const docId = this.buildDocId(reg.eventId, reg.volunteerId);
    const attRef = doc(db, COLLECTIONS.ATTENDANCE, docId);
    try {
      const snap = await getDoc(attRef);
      if (snap.exists()) return true;

      let scheduledHours = 4;
      let serviceDate = reg.eventDate || new Date().toISOString().split("T")[0];
      if (reg.eventId) {
        const evSnap = await getDoc(doc(db, COLLECTIONS.CAMPAIGNS, reg.eventId));
        if (evSnap.exists()) {
          scheduledHours = Number(evSnap.data().durationHours) || 4;
          serviceDate = evSnap.data().date || evSnap.data().startDate || serviceDate;
        }
      }

      const now = new Date().toISOString();
      await setDoc(attRef, {
        id: docId,
        attendanceId: docId,
        campaignId: reg.eventId,
        eventId: reg.eventId,
        eventTitle: reg.eventName || reg.eventTitle || "",
        volunteerId: reg.volunteerId,
        volunteerName: reg.volunteerName || "",
        volunteerEmail: reg.email || reg.volunteerEmail || "",
        ngoId: reg.ngoId || "",
        ngoName: reg.ngoName || "",
        attendanceStatus: "pending",
        status: "pending",
        scheduledHours,
        hoursWorked: 0,
        verifiedHours: 0,
        verifiedByNgo: false,
        checkInTime: "",
        checkOutTime: "",
        serviceDate,
        notes: "",
        timeHistory: [
          {
            action: "Slot Created",
            timestamp: now,
            actor: reg.ngoName || "NGO",
            hours: 0,
            notes: "Volunteer approved for event attendance.",
          },
        ],
        createdAt: now,
        updatedAt: now,
      });
      return true;
    } catch (err) {
      console.error("Firestore: Error ensuring attendance slot", err);
      return false;
    }
  },

  async recordCheckInOut({
    attendanceId,
    checkInTime,
    checkOutTime,
    hoursWorked,
    serviceDate,
    notes,
    actorName = "NGO Coordinator",
  }) {
    if (!isFirestoreReady()) return { success: false, message: "Firestore is not configured." };
    try {
      const attRef = doc(db, COLLECTIONS.ATTENDANCE, attendanceId);
      const snap = await getDoc(attRef);
      if (!snap.exists()) {
        return { success: false, message: "Attendance record not found." };
      }
      const existing = snap.data();
      if (existing.verifiedByNgo === true) {
        return {
          success: false,
          message: "This attendance record is already verified and locked against non-admin edits.",
        };
      }

      const now = new Date().toISOString();
      const history = Array.isArray(existing.timeHistory) ? [...existing.timeHistory] : [];
      history.push({
        action: checkOutTime ? "Check-out & Hours Logged" : "Check-in Recorded",
        timestamp: now,
        actor: actorName,
        checkInTime: checkInTime ?? existing.checkInTime ?? "",
        checkOutTime: checkOutTime ?? existing.checkOutTime ?? "",
        hours: hoursWorked ?? existing.hoursWorked ?? 0,
        notes: notes || "",
      });

      const nextStatus = checkOutTime ? "logged" : checkInTime ? "checked_in" : existing.status;

      await updateDoc(attRef, {
        checkInTime: checkInTime ?? existing.checkInTime ?? "",
        checkOutTime: checkOutTime ?? existing.checkOutTime ?? "",
        serviceDate: serviceDate ?? existing.serviceDate ?? "",
        hoursWorked: hoursWorked ?? existing.hoursWorked ?? 0,
        verifiedHours: hoursWorked ?? existing.verifiedHours ?? 0,
        notes: notes !== undefined ? notes : existing.notes || "",
        status: nextStatus,
        attendanceStatus: nextStatus,
        timeHistory: history,
        updatedAt: now,
      });

      return { success: true, message: "Time log saved successfully." };
    } catch (err) {
      console.error("Firestore: Error recording check-in/out", err);
      return { success: false, message: err?.message || "Failed to save time entry." };
    }
  },

  async verifyAttendanceRecord({
    attendanceId,
    hoursWorked,
    checkInTime,
    checkOutTime,
    serviceDate,
    notes,
    ngoName,
    verifiedBy,
    isAdminOverride = false,
  }) {
    if (!isFirestoreReady()) return { success: false, message: "Firestore is not configured." };
    try {
      const attRef = doc(db, COLLECTIONS.ATTENDANCE, attendanceId);
      const snap = await getDoc(attRef);
      if (!snap.exists()) {
        return { success: false, message: "Attendance record not found." };
      }
      const existing = snap.data();
      if (existing.verifiedByNgo === true && !isAdminOverride) {
        return {
          success: false,
          message: "Verified attendance records are locked. Only an Administrator can modify verified hours.",
        };
      }

      const numericHours = Number(hoursWorked) || 0;
      if (numericHours < 0 || numericHours > 24) {
        return { success: false, message: "Hours must be between 0 and 24 per event session." };
      }

      const now = new Date().toISOString();
      const status = numericHours > 0 ? "present" : "absent";
      const history = Array.isArray(existing.timeHistory) ? [...existing.timeHistory] : [];
      history.push({
        action: existing.verifiedByNgo ? "Admin Verified Hours Adjustment" : "Attendance Verified",
        timestamp: now,
        actor: verifiedBy || ngoName || "NGO Coordinator",
        checkInTime: checkInTime ?? existing.checkInTime ?? "",
        checkOutTime: checkOutTime ?? existing.checkOutTime ?? "",
        hours: numericHours,
        notes: notes || "",
      });

      await updateDoc(attRef, {
        hoursWorked: numericHours,
        verifiedHours: numericHours,
        checkInTime: checkInTime ?? existing.checkInTime ?? "",
        checkOutTime: checkOutTime ?? existing.checkOutTime ?? "",
        serviceDate: serviceDate ?? existing.serviceDate ?? now.split("T")[0],
        notes: notes !== undefined ? notes : existing.notes || "",
        status,
        attendanceStatus: status,
        verifiedByNgo: true,
        verifiedAt: now,
        verifiedBy: verifiedBy || ngoName || "NGO Coordinator",
        timeHistory: history,
        updatedAt: now,
      });

      // Record in immutable volunteerHours ledger (deterministic ID prevents duplicates)
      const hourDocId = `${existing.eventId}__${existing.volunteerId}`;
      if (numericHours > 0) {
        let category = "Community Development";
        try {
          const evSnap = await getDoc(doc(db, COLLECTIONS.CAMPAIGNS, existing.eventId));
          if (evSnap.exists()) {
            category = evSnap.data().category || category;
          }
        } catch {
          // ignore category fetch failure
        }

        await setDoc(
          doc(db, COLLECTIONS.VOLUNTEER_HOURS, hourDocId),
          {
            id: hourDocId,
            volunteerId: existing.volunteerId,
            volunteerName: existing.volunteerName,
            campaignId: existing.eventId,
            eventId: existing.eventId,
            eventTitle: existing.eventTitle,
            ngoId: existing.ngoId,
            ngoName: ngoName || existing.ngoName || "Partner NGO",
            hours: numericHours,
            category,
            verificationStatus: "verified",
            isVerified: true,
            date: serviceDate || existing.serviceDate || now.split("T")[0],
            checkInTime: checkInTime ?? existing.checkInTime ?? "",
            checkOutTime: checkOutTime ?? existing.checkOutTime ?? "",
            notes: notes || "",
            verifiedAt: now,
            verifiedBy: verifiedBy || ngoName || "NGO Coordinator",
            createdAt: now,
            updatedAt: now,
          },
          { merge: true }
        );
      }

      // Sync registration status to Completed if verified present
      const regDocId = `${existing.eventId}__${existing.volunteerId}`;
      try {
        const regRef = doc(db, COLLECTIONS.EVENT_REGISTRATIONS, regDocId);
        const regSnap = await getDoc(regRef);
        if (regSnap.exists()) {
          await updateDoc(regRef, {
            attendanceStatus: status,
            verifiedHours: numericHours,
            status: numericHours > 0 ? "Completed" : regSnap.data().status,
            updatedAt: now,
          });
        }
      } catch (regErr) {
        console.warn("Could not sync registration completion:", regErr?.message);
      }

      // Notify volunteer
      if (existing.volunteerId) {
        const notifId = `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        await firestoreNotifications.add({
          id: notifId,
          userId: existing.volunteerId,
          title: "Volunteering Hours Verified",
          message: `${ngoName || "Your host NGO"} verified ${numericHours} hours for "${existing.eventTitle}".`,
          type: "success",
          link: "/dashboard/volunteer/history",
          read: false,
          createdAt: now,
        });
      }

      return {
        success: true,
        message: `Attendance verified (${numericHours} hours) for ${existing.volunteerName}.`,
      };
    } catch (err) {
      console.error("Firestore: Error verifying attendance", err);
      return { success: false, message: err?.message || "Failed to verify attendance." };
    }
  },
};

// ==========================================
// 6. VOLUNTEER HOURS SERVICE (Collection: volunteerHours)
// ==========================================
export const firestoreHours = {
  async getAll() {
    if (!isFirestoreReady()) return [];
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.VOLUNTEER_HOURS));
      return snap.docs.map(mapHoursDoc);
    } catch (err) {
      console.warn("Firestore: Error fetching volunteer hours", err);
      return [];
    }
  },

  subscribeAll(callback, onError) {
    if (!isFirestoreReady()) return () => {};
    try {
      return onSnapshot(
        collection(db, COLLECTIONS.VOLUNTEER_HOURS),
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

  subscribeByVolunteer(volunteerId, callback, onError) {
    if (!isFirestoreReady() || !volunteerId) return () => {};
    try {
      const q = query(
        collection(db, COLLECTIONS.VOLUNTEER_HOURS),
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

  subscribeByNgo(ngoId, callback, onError) {
    if (!isFirestoreReady() || !ngoId) return () => {};
    try {
      const q = query(
        collection(db, COLLECTIONS.VOLUNTEER_HOURS),
        where("ngoId", "==", ngoId)
      );
      return onSnapshot(
        q,
        (snap) => {
          callback(snap.docs.map(mapHoursDoc));
        },
        (err) => {
          console.warn("Firestore: NGO hours real-time subscription notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: NGO hours listener setup notice:", err);
      return () => {};
    }
  },

  async add(record) {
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
      await setDoc(doc(db, COLLECTIONS.VOLUNTEER_HOURS, record.id), firestorePayload, {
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
  async getAll() {
    if (!isFirestoreReady()) return [];
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.CERTIFICATES));
      return snap.docs.map(mapCertificateDoc);
    } catch (err) {
      console.warn("Firestore: Error fetching certificates", err);
      return [];
    }
  },

  async get(id) {
    if (!isFirestoreReady()) return null;
    try {
      const snap = await getDoc(doc(db, COLLECTIONS.CERTIFICATES, id));
      if (!snap.exists()) return null;
      return mapCertificateDoc(snap);
    } catch (err) {
      console.warn("Firestore: Error fetching certificate by id", err);
      return null;
    }
  },

  subscribeAll(callback, onError) {
    if (!isFirestoreReady()) return () => {};
    try {
      return onSnapshot(
        collection(db, COLLECTIONS.CERTIFICATES),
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

  subscribeByVolunteer(volunteerId, callback, onError) {
    if (!isFirestoreReady() || !volunteerId) return () => {};
    try {
      const q = query(
        collection(db, COLLECTIONS.CERTIFICATES),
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

  subscribeByNgo(ngoId, callback, onError) {
    if (!isFirestoreReady() || !ngoId) return () => {};
    try {
      const q = query(
        collection(db, COLLECTIONS.CERTIFICATES),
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

  subscribe(id, callback, onError) {
    if (!isFirestoreReady() || !id) return () => {};
    try {
      return onSnapshot(
        doc(db, COLLECTIONS.CERTIFICATES, id),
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

  async add(certificate) {
    if (!isFirestoreReady()) return false;
    try {
      const issuedTimestamp = certificate.issuedAt || certificate.issueDate || new Date().toISOString();
      const firestorePayload = {
        id: certificate.id,
        certificateId: certificate.id,
        certificateName: certificate.certificateName || certificate.activityName || certificate.eventName || "Certificate of Completion",
        volunteerId: certificate.volunteerId,
        volunteerName: certificate.volunteerName,
        volunteerEmail: certificate.volunteerEmail || certificate.email || "",
        email: certificate.email || certificate.volunteerEmail || "",
        campaignId: certificate.eventId,
        eventId: certificate.eventId,
        eventName: certificate.eventName || certificate.activityName || "",
        activityName: certificate.activityName || certificate.eventName || "",
        category: certificate.category || "Community Service",
        ngoId: certificate.ngoId || "",
        ngoName: certificate.ngoName || "ImpactBridge Partner NGO",
        ngoSignatoryName: certificate.ngoSignatoryName || "",
        ngoSignatoryTitle: certificate.ngoSignatoryTitle || "",
        totalHours: certificate.totalVerifiedHours ?? 0,
        totalVerifiedHours: certificate.totalVerifiedHours ?? 0,
        completionDate: certificate.completionDate || issuedTimestamp.split("T")[0],
        issuedAt: issuedTimestamp,
        issueDate: issuedTimestamp,
        fileUrl: certificate.fileUrl || certificate.certificateUrl || "",
        certificateUrl: certificate.fileUrl || certificate.certificateUrl || "",
        fileName: certificate.fileName || "",
        fileType: certificate.fileType || "",
        status: certificate.status || "Issued",
        applicationId: certificate.applicationId || "",
        registrationId: certificate.registrationId || "",
        issuedBy: certificate.issuedBy || "Platform Admin",
        remarks: certificate.remarks || "",
        verificationCode: certificate.verificationCode || `V-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
        skillsDemonstrated: certificate.skillsDemonstrated || [],
        history: certificate.history || [
          {
            action: "Issued",
            timestamp: issuedTimestamp,
            actor: certificate.issuedBy || "Platform Admin",
            notes: certificate.remarks || "Certificate generated and issued.",
          },
        ],
      };
      await setDoc(doc(db, COLLECTIONS.CERTIFICATES, certificate.id), firestorePayload, {
        merge: true,
      });
      return true;
    } catch (err) {
      console.error("Firestore: Error adding certificate", err);
      return false;
    }
  },

  async revoke(certId, reason, revokedBy = "Platform Admin") {
    if (!isFirestoreReady()) return { success: false, message: "Firestore is not configured." };
    try {
      const certRef = doc(db, COLLECTIONS.CERTIFICATES, certId);
      const snap = await getDoc(certRef);
      if (!snap.exists()) {
        return { success: false, message: "Certificate not found." };
      }
      const existing = snap.data();
      const now = new Date().toISOString();
      const history = Array.isArray(existing.history) ? [...existing.history] : [];
      history.push({
        action: "Revoked",
        timestamp: now,
        actor: revokedBy,
        notes: reason || "Certificate revoked by administrator.",
      });
      await updateDoc(certRef, {
        status: "Revoked",
        revokedAt: now,
        revokedBy,
        revocationReason: reason || "Revoked by administrator.",
        history,
        updatedAt: now,
      });
      return { success: true, message: `Certificate ${certId} has been revoked.` };
    } catch (err) {
      console.error("Firestore: Error revoking certificate", err);
      return { success: false, message: err?.message || "Failed to revoke certificate." };
    }
  },
};

// ==========================================
// 7B. EVENT REGISTRATIONS SERVICE (Collection: eventRegistrations)
// ==========================================
export const firestoreEventRegistrations = {
  buildDocId(eventId, volunteerId) {
    return `${eventId}__${volunteerId}`;
  },

  async getByVolunteer(volunteerId) {
    if (!isFirestoreReady() || !volunteerId) return [];
    try {
      const q = query(
        collection(db, COLLECTIONS.EVENT_REGISTRATIONS),
        where("volunteerId", "==", volunteerId)
      );
      const snap = await getDocs(q);
      return snap.docs
        .map(mapEventRegistrationDoc)
        .sort((a, b) => new Date(b.registrationDate) - new Date(a.registrationDate));
    } catch (err) {
      console.error("Firestore: Error fetching volunteer event registrations", err);
      throw err;
    }
  },

  async getAll() {
    if (!isFirestoreReady()) return [];
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.EVENT_REGISTRATIONS));
      return snap.docs
        .map(mapEventRegistrationDoc)
        .sort((a, b) => new Date(b.registrationDate) - new Date(a.registrationDate));
    } catch (err) {
      console.error("Firestore: Error fetching all event registrations", err);
      throw err;
    }
  },

  subscribeByVolunteer(volunteerId, callback, onError) {
    if (!isFirestoreReady() || !volunteerId) return () => {};
    try {
      const q = query(
        collection(db, COLLECTIONS.EVENT_REGISTRATIONS),
        where("volunteerId", "==", volunteerId)
      );
      return onSnapshot(
        q,
        (snap) => {
          const items = snap.docs
            .map(mapEventRegistrationDoc)
            .sort((a, b) => new Date(b.registrationDate) - new Date(a.registrationDate));
          callback(items);
        },
        (err) => {
          console.warn("Firestore: Volunteer eventRegistrations listener notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: Volunteer eventRegistrations setup notice:", err);
      return () => {};
    }
  },

  subscribeAll(callback, onError) {
    if (!isFirestoreReady()) return () => {};
    try {
      return onSnapshot(
        collection(db, COLLECTIONS.EVENT_REGISTRATIONS),
        (snap) => {
          const items = snap.docs
            .map(mapEventRegistrationDoc)
            .sort((a, b) => new Date(b.registrationDate) - new Date(a.registrationDate));
          callback(items);
        },
        (err) => {
          console.warn("Firestore: Admin eventRegistrations listener notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: Admin eventRegistrations setup notice:", err);
      return () => {};
    }
  },

  subscribeByNgo(ngoId, callback, onError) {
    if (!isFirestoreReady() || !ngoId) return () => {};
    try {
      const q = query(
        collection(db, COLLECTIONS.EVENT_REGISTRATIONS),
        where("ngoId", "==", ngoId)
      );
      return onSnapshot(
        q,
        (snap) => {
          const items = snap.docs
            .map(mapEventRegistrationDoc)
            .sort((a, b) => new Date(b.registrationDate) - new Date(a.registrationDate));
          callback(items);
        },
        (err) => {
          console.warn("Firestore: NGO eventRegistrations listener notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: NGO eventRegistrations setup notice:", err);
      return () => {};
    }
  },

  async register(payload) {
    if (!isFirestoreReady()) {
      return { success: false, message: "Firebase Firestore is not configured." };
    }
    const currentUid = auth?.currentUser?.uid;
    if (!currentUid || currentUid !== payload.volunteerId) {
      return {
        success: false,
        message: "Please sign in with your volunteer account to register for events.",
      };
    }

    const docId = this.buildDocId(payload.eventId, payload.volunteerId);
    const regRef = doc(db, COLLECTIONS.EVENT_REGISTRATIONS, docId);

    try {
      const existingSnap = await getDoc(regRef);
      if (existingSnap.exists()) {
        return {
          success: false,
          message: "You have already registered for this event.",
        };
      }

      const now = new Date().toISOString();
      const record = {
        id: docId,
        registrationId: docId,
        volunteerId: payload.volunteerId,
        volunteerName: payload.volunteerName,
        email: payload.email,
        volunteerEmail: payload.email,
        phone: payload.phone || "",
        volunteerPhone: payload.phone || "",
        eventId: payload.eventId,
        eventName: payload.eventName,
        eventDate: payload.eventDate || "",
        eventCategory: payload.eventCategory || "",
        ngoId: payload.ngoId || "",
        ngoName: payload.ngoName || "",
        skills: payload.skills || [],
        volunteerLocation: payload.location || "",
        volunteerBio: payload.bio || "",
        motivationStatement: payload.motivationStatement || "",
        registrationDate: now,
        status: "Pending",
        attendanceStatus: "pending",
        verifiedHours: 0,
        updatedAt: now,
      };

      await setDoc(regRef, record);

      // Link & increment event registration count in campaigns if document exists
      try {
        const campaignRef = doc(db, COLLECTIONS.CAMPAIGNS, payload.eventId);
        const campaignSnap = await getDoc(campaignRef);
        if (campaignSnap.exists()) {
          await updateDoc(campaignRef, {
            registeredCount: increment(1),
            volunteersRegistered: increment(1),
            updatedAt: now,
          });
        }
      } catch (incErr) {
        console.warn("Campaign count increment skipped:", incErr?.message);
      }

      return {
        success: true,
        message: "Registration submitted and saved! Your status is Pending admin approval.",
        registration: record,
      };
    } catch (err) {
      console.error("Firestore: Error creating event registration", err);
      if (err?.code === "permission-denied") {
        return {
          success: false,
          message:
            "Registration denied by security rules. Ensure you are signed in as a volunteer and have not already registered.",
        };
      }
      return {
        success: false,
        message: err?.message || "Failed to save registration in Firestore.",
      };
    }
  },

  async updateStatus(registrationId, status, adminNotes = "", reviewedBy = "Admin") {
    if (!isFirestoreReady()) {
      return { success: false, message: "Firebase Firestore is not configured." };
    }
    try {
      const normalized =
        status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
      const regRef = doc(db, COLLECTIONS.EVENT_REGISTRATIONS, registrationId);
      const snap = await getDoc(regRef);
      if (!snap.exists()) {
        return { success: false, message: "Registration record not found." };
      }

      const now = new Date().toISOString();
      await updateDoc(regRef, {
        status: normalized,
        adminNotes,
        reviewedBy,
        reviewedAt: now,
        updatedAt: now,
      });

      const data = snap.data();

      // Automatically initialize attendance slot when approved so volunteer appears in NGO Time Management
      if (normalized === "Approved") {
        await firestoreAttendance.ensureSlot({
          ...data,
          eventId: data.eventId,
          volunteerId: data.volunteerId,
        });
      }

      // Notify volunteer
      if (data.volunteerId) {
        const notifId = `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        await firestoreNotifications.add({
          id: notifId,
          userId: data.volunteerId,
          title:
            normalized === "Approved"
              ? "Event Registration Approved!"
              : normalized === "Completed"
              ? "Volunteering Activity Completed!"
              : "Event Registration Update",
          message:
            normalized === "Approved"
              ? `Your participation in "${data.eventName}" has been approved! Check-in details are ready.`
              : normalized === "Completed"
              ? `Your participation in "${data.eventName}" has been marked as completed.`
              : `Your registration for "${data.eventName}" was marked as ${normalized}.`,
          type: normalized === "Approved" || normalized === "Completed" ? "success" : "warning",
          link: "/dashboard/volunteer",
          read: false,
          createdAt: now,
        });
      }

      return {
        success: true,
        message: `Registration status updated to ${normalized}.`,
      };
    } catch (err) {
      console.error("Firestore: Error updating registration status", err);
      return {
        success: false,
        message: err?.message || "Failed to update registration status.",
      };
    }
  },
};

// ==========================================
// 7C. CERTIFICATE APPLICATIONS SERVICE (Collection: certificateApplications)
// ==========================================
export const firestoreCertificateApplications = {
  buildDocId(eventId, volunteerId) {
    return `${eventId}__${volunteerId}`;
  },

  async getByVolunteer(volunteerId) {
    if (!isFirestoreReady() || !volunteerId) return [];
    try {
      const q = query(
        collection(db, COLLECTIONS.CERTIFICATE_APPLICATIONS),
        where("volunteerId", "==", volunteerId)
      );
      const snap = await getDocs(q);
      return snap.docs
        .map(mapCertificateApplicationDoc)
        .sort((a, b) => new Date(b.applicationDate) - new Date(a.applicationDate));
    } catch (err) {
      console.error("Firestore: Error fetching volunteer certificate applications", err);
      throw err;
    }
  },

  async getAll() {
    if (!isFirestoreReady()) return [];
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.CERTIFICATE_APPLICATIONS));
      return snap.docs
        .map(mapCertificateApplicationDoc)
        .sort((a, b) => new Date(b.applicationDate) - new Date(a.applicationDate));
    } catch (err) {
      console.error("Firestore: Error fetching all certificate applications", err);
      throw err;
    }
  },

  subscribeByVolunteer(volunteerId, callback, onError) {
    if (!isFirestoreReady() || !volunteerId) return () => {};
    try {
      const q = query(
        collection(db, COLLECTIONS.CERTIFICATE_APPLICATIONS),
        where("volunteerId", "==", volunteerId)
      );
      return onSnapshot(
        q,
        (snap) => {
          const items = snap.docs
            .map(mapCertificateApplicationDoc)
            .sort((a, b) => new Date(b.applicationDate) - new Date(a.applicationDate));
          callback(items);
        },
        (err) => {
          console.warn("Firestore: Volunteer certificateApplications listener notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: Volunteer certificateApplications setup notice:", err);
      return () => {};
    }
  },

  subscribeAll(callback, onError) {
    if (!isFirestoreReady()) return () => {};
    try {
      return onSnapshot(
        collection(db, COLLECTIONS.CERTIFICATE_APPLICATIONS),
        (snap) => {
          const items = snap.docs
            .map(mapCertificateApplicationDoc)
            .sort((a, b) => new Date(b.applicationDate) - new Date(a.applicationDate));
          callback(items);
        },
        (err) => {
          console.warn("Firestore: Admin certificateApplications listener notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: Admin certificateApplications setup notice:", err);
      return () => {};
    }
  },

  async apply({ volunteerId, volunteerName, email, eventId, eventName, registrationId }) {
    if (!isFirestoreReady()) {
      return { success: false, message: "Firebase Firestore is not configured." };
    }
    const currentUid = auth?.currentUser?.uid;
    if (!currentUid || currentUid !== volunteerId) {
      return {
        success: false,
        message: "Please sign in with your volunteer account to apply for a certificate.",
      };
    }

    const docId = this.buildDocId(eventId, volunteerId);
    const regRef = doc(db, COLLECTIONS.EVENT_REGISTRATIONS, docId);
    const appRef = doc(db, COLLECTIONS.CERTIFICATE_APPLICATIONS, docId);

    try {
      // 1. Verify eligibility: event registration must be Approved by admin
      const regSnap = await getDoc(regRef);
      if (!regSnap.exists() || regSnap.data()?.status !== "Approved") {
        return {
          success: false,
          message:
            "You are only eligible to apply after an administrator approves your event registration.",
        };
      }

      // 2. Prevent duplicate applications for the same event
      const existingSnap = await getDoc(appRef);
      if (existingSnap.exists()) {
        return {
          success: false,
          message: "You have already applied for a certificate for this event.",
        };
      }

      const now = new Date().toISOString();
      const record = {
        id: docId,
        applicationId: docId,
        registrationId: registrationId || docId,
        volunteerId,
        volunteerName,
        email,
        eventId,
        eventName,
        applicationDate: now,
        status: "Pending",
        updatedAt: now,
      };

      await setDoc(appRef, record);

      return {
        success: true,
        message: "Certificate application submitted! Status is Pending admin review.",
        application: record,
      };
    } catch (err) {
      console.error("Firestore: Error submitting certificate application", err);
      if (err?.code === "permission-denied") {
        return {
          success: false,
          message:
            "Application denied by security rules. Confirm your event registration is Approved and you have not already applied.",
        };
      }
      return {
        success: false,
        message: err?.message || "Failed to submit certificate application.",
      };
    }
  },

  async updateStatus(applicationId, status, adminRemarks = "", reviewedBy = "Admin") {
    if (!isFirestoreReady()) {
      return { success: false, message: "Firebase Firestore is not configured." };
    }
    try {
      const normalized =
        status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
      const appRef = doc(db, COLLECTIONS.CERTIFICATE_APPLICATIONS, applicationId);
      const snap = await getDoc(appRef);
      if (!snap.exists()) {
        return { success: false, message: "Certificate application not found." };
      }

      const now = new Date().toISOString();
      await updateDoc(appRef, {
        status: normalized,
        adminRemarks,
        reviewedBy,
        reviewedAt: now,
        updatedAt: now,
      });

      const data = snap.data();
      if (data.volunteerId && (normalized === "Rejected" || normalized === "Approved")) {
        const notifId = `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
        await firestoreNotifications.add({
          id: notifId,
          userId: data.volunteerId,
          title:
            normalized === "Approved"
              ? "Certificate Request Approved"
              : "Certificate Request Update",
          message:
            normalized === "Approved"
              ? `Your certificate application for "${data.eventName}" was approved by Admin.`
              : `Your certificate application for "${data.eventName}" was rejected. ${adminRemarks}`,
          type: normalized === "Approved" ? "success" : "warning",
          link: "/dashboard/volunteer",
          read: false,
          createdAt: now,
        });
      }

      return {
        success: true,
        message: `Certificate application status updated to ${normalized}.`,
      };
    } catch (err) {
      console.error("Firestore: Error updating certificate application", err);
      return {
        success: false,
        message: err?.message || "Failed to update certificate application.",
      };
    }
  },
};

// ==========================================
// 7D. FIREBASE STORAGE CERTIFICATE UPLOAD & ISSUANCE
// ==========================================
export async function uploadCertificateFile(file, volunteerId, eventId) {
  if (!isRealFirebaseConfigured || !storage) {
    throw new Error("Firebase Storage is not configured.");
  }
  if (!file) {
    throw new Error("No file selected for upload.");
  }

  const maxBytes = 10 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error("File size exceeds 10 MB limit.");
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `certificates/${volunteerId}/${eventId}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  const snapshot = await uploadBytes(storageRef, file, {
    contentType: file.type || "application/pdf",
  });
  const fileUrl = await getDownloadURL(snapshot.ref);

  return {
    fileUrl,
    fileName: file.name,
    fileType: file.type || "application/pdf",
    storagePath,
  };
}

export async function issueCertificateRecord({
  certificateName,
  volunteerId,
  volunteerName,
  email,
  eventId,
  eventName,
  ngoId = "",
  ngoName = "ImpactBridge Partner NGO",
  ngoSignatoryName = "",
  ngoSignatoryTitle = "Authorized Signatory",
  registrationId = "",
  applicationId = "",
  totalVerifiedHours = 4,
  completionDate = new Date().toISOString().split("T")[0],
  fileUrl = "",
  fileName = "",
  fileType = "",
  remarks = "",
  issuedBy = "Platform Admin",
  skillsDemonstrated = [],
  pdfBlob = null,
}) {
  if (!isFirestoreReady()) {
    return { success: false, message: "Firebase Firestore is not configured." };
  }

  const numericHours = Number(totalVerifiedHours) || 0;
  if (numericHours <= 0) {
    return {
      success: false,
      message: "Cannot generate certificate: Volunteer must have verified positive hours.",
    };
  }

  try {
    // Prevent duplicate non-revoked certificates for the same volunteer + event
    const dupQuery = query(
      collection(db, COLLECTIONS.CERTIFICATES),
      where("volunteerId", "==", volunteerId),
      where("eventId", "==", eventId)
    );
    const dupSnap = await getDocs(dupQuery);
    const activeDuplicate = dupSnap.docs.find((d) => d.data().status !== "Revoked");
    if (activeDuplicate) {
      return {
        success: false,
        message: `A certificate (${activeDuplicate.id}) has already been issued for this volunteer and event.`,
      };
    }

    const prefix = (ngoName || "IBP")
      .replace(/[^a-zA-Z]/g, "")
      .substring(0, 3)
      .toUpperCase() || "IBP";
    const certId = `CERT-${new Date().getFullYear()}-${prefix}-${Math.floor(
      1000 + Math.random() * 9000
    )}`;
    const now = new Date().toISOString();
    const verificationCode = `V-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;

    let finalFileUrl = fileUrl;
    let finalFileName = fileName;
    let finalFileType = fileType;

    // Optional: upload generated PDF blob to Firebase Storage if no custom file was uploaded
    if (!finalFileUrl && pdfBlob && storage) {
      try {
        const storagePath = `certificates/${volunteerId}/${eventId}/${certId}.pdf`;
        const storageRef = ref(storage, storagePath);
        const snapshot = await uploadBytes(storageRef, pdfBlob, {
          contentType: "application/pdf",
        });
        finalFileUrl = await getDownloadURL(snapshot.ref);
        finalFileName = `${certId}.pdf`;
        finalFileType = "application/pdf";
      } catch (storageErr) {
        console.warn("Storage PDF upload skipped (client PDF download still works):", storageErr?.message);
      }
    }

    const certificateObj = {
      id: certId,
      certificateId: certId,
      certificateName: certificateName || `Certificate of Participation - ${eventName}`,
      volunteerId,
      volunteerName,
      volunteerEmail: email,
      email,
      eventId,
      eventName,
      activityName: eventName,
      ngoId,
      ngoName,
      ngoSignatoryName: ngoSignatoryName || issuedBy,
      ngoSignatoryTitle: ngoSignatoryTitle || "Authorized Signatory",
      registrationId: registrationId || `${eventId}__${volunteerId}`,
      applicationId: applicationId || `${eventId}__${volunteerId}`,
      totalVerifiedHours: numericHours,
      completionDate,
      issuedAt: now,
      issueDate: now,
      fileUrl: finalFileUrl,
      certificateUrl: finalFileUrl,
      fileName: finalFileName,
      fileType: finalFileType,
      status: "Issued",
      issuedBy,
      remarks,
      verificationCode,
      skillsDemonstrated,
      history: [
        {
          action: "Issued",
          timestamp: now,
          actor: issuedBy,
          notes: remarks || `Issued for ${numericHours} verified hours.`,
        },
      ],
    };

    const saved = await firestoreCertificates.add(certificateObj);
    if (!saved) {
      return { success: false, message: "Failed to save certificate record in Firestore." };
    }

    // Update certificateApplication status to Issued if application exists
    const targetAppId = applicationId || `${eventId}__${volunteerId}`;
    try {
      const appRef = doc(db, COLLECTIONS.CERTIFICATE_APPLICATIONS, targetAppId);
      const appSnap = await getDoc(appRef);
      if (appSnap.exists()) {
        await updateDoc(appRef, {
          status: "Issued",
          certificateId: certId,
          issuedAt: now,
          updatedAt: now,
        });
      }
    } catch (appErr) {
      console.warn("Could not update linked certificateApplication:", appErr?.message);
    }

    // Send notification to volunteer
    if (volunteerId) {
      const notifId = `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      await firestoreNotifications.add({
        id: notifId,
        userId: volunteerId,
        title: "Certificate Issued!",
        message: `Your certificate "${certificateObj.certificateName}" for "${eventName}" has been issued and is ready to download.`,
        type: "certificate",
        link: "/dashboard/volunteer",
        read: false,
        createdAt: now,
      });
    }

    return {
      success: true,
      message: `Certificate ${certId} issued successfully!`,
      certificate: certificateObj,
    };
  } catch (err) {
    console.error("Firestore: Error issuing certificate", err);
    return {
      success: false,
      message: err?.message || "Failed to issue certificate.",
    };
  }
}

// ==========================================
// 8. NOTIFICATIONS SERVICE (Collection: notifications)
// ==========================================
export const firestoreNotifications = {
  async getAll() {
    if (!isFirestoreReady()) return [];
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.NOTIFICATIONS));
      return snap.docs.map(mapNotificationDoc);
    } catch (err) {
      console.warn("Firestore: Error fetching notifications", err);
      return [];
    }
  },

  subscribeByUser(userId, callback, onError) {
    if (!isFirestoreReady() || !userId) return () => {};
    try {
      const q = query(
        collection(db, COLLECTIONS.NOTIFICATIONS),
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

  async add(notif) {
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
      await setDoc(doc(db, COLLECTIONS.NOTIFICATIONS, notif.id), firestorePayload, {
        merge: true,
      });
      return true;
    } catch (err) {
      console.error("Firestore: Error creating notification", err);
      return false;
    }
  },

  async markRead(id) {
    if (!isFirestoreReady()) return false;
    try {
      await updateDoc(doc(db, COLLECTIONS.NOTIFICATIONS, id), {
        read: true,
        isRead: true,
      });
      return true;
    } catch (err) {
      console.error("Firestore: Error marking notification read", err);
      return false;
    }
  },

  async markAllRead(userId) {
    if (!isFirestoreReady() || !userId) return false;
    try {
      const q = query(
        collection(db, COLLECTIONS.NOTIFICATIONS),
        where("userId", "==", userId)
      );
      const snap = await getDocs(q);
      await Promise.all(
        snap.docs
          .filter((d) => !d.data().read)
          .map((d) => updateDoc(d.ref, { read: true, isRead: true }))
      );
      return true;
    } catch (err) {
      console.error("Firestore: Error marking all notifications read", err);
      return false;
    }
  },
};

// ==========================================
// 9. ANNOUNCEMENTS SERVICE (Collection: announcements)
// ==========================================
export const firestoreAnnouncements = {
  async getAll() {
    if (!isFirestoreReady()) return [];
    try {
      const snap = await getDocs(collection(db, COLLECTIONS.ANNOUNCEMENTS));
      return snap.docs
        .map((d) => ({ ...d.data(), id: d.id }))
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    } catch (err) {
      console.warn("Firestore: Error fetching announcements", err);
      return [];
    }
  },

  subscribeAll(callback, onError) {
    if (!isFirestoreReady()) return () => {};
    try {
      return onSnapshot(
        collection(db, COLLECTIONS.ANNOUNCEMENTS),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ ...d.data(), id: d.id }))
            .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
          callback(list);
        },
        (err) => {
          console.warn("Firestore: Announcements listener notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: Announcements setup notice:", err);
      return () => {};
    }
  },

  async save(announcement) {
    if (!isFirestoreReady()) return false;
    try {
      const id = announcement.id || `ann-${Date.now()}`;
      const now = new Date().toISOString();
      await setDoc(
        doc(db, COLLECTIONS.ANNOUNCEMENTS, id),
        {
          id,
          title: announcement.title || "",
          message: announcement.message || "",
          type: announcement.type || "info",
          targetRole: announcement.targetRole || "all",
          isActive: announcement.isActive !== false,
          createdBy: announcement.createdBy || "Admin",
          createdAt: announcement.createdAt || now,
          updatedAt: now,
        },
        { merge: true }
      );
      return true;
    } catch (err) {
      console.error("Firestore: Error saving announcement", err);
      return false;
    }
  },

  async delete(id) {
    if (!isFirestoreReady()) return false;
    try {
      await deleteDoc(doc(db, COLLECTIONS.ANNOUNCEMENTS, id));
      return true;
    } catch (err) {
      console.error("Firestore: Error deleting announcement", err);
      return false;
    }
  },
};

// ==========================================
// 10. PLATFORM CONFIG & CMS (Collection: platform_config)
// ==========================================
export const DEFAULT_HOMEPAGE_CONFIG = {
  heroBadge: "Connecting Passionate Volunteers with Verified Non-Profits",
  heroTitlePrefix: "Turn Your Good Intentions Into",
  heroTitleHighlight: "Verified Social Impact",
  heroSubtitle:
    "Discover community initiatives, track your volunteer hours with authenticated NGO verification, and earn tamper-proof digital certificates that prove your contributions.",
  primaryCtaText: "Explore Volunteer Drives",
  secondaryCtaText: "Register Your NGO",
  showPlatformStats: true,
  showTestimonials: true,
};

export const DEFAULT_PLATFORM_SETTINGS = {
  platformName: "ImpactBridge",
  supportEmail: "support@impactbridge.org",
  requireNgoApproval: true,
  requireEventApproval: false,
  allowPublicRegistrations: true,
  maxHoursPerSession: 24,
  certificateIssuerName: "ImpactBridge Registry",
};

export const firestorePlatformConfig = {
  async getDoc(docId, fallback) {
    if (!isFirestoreReady()) return fallback;
    try {
      const snap = await getDoc(doc(db, COLLECTIONS.PLATFORM_CONFIG, docId));
      return snap.exists() ? { ...fallback, ...snap.data() } : fallback;
    } catch (err) {
      console.warn(`Firestore: Error fetching platform_config/${docId}`, err);
      return fallback;
    }
  },

  subscribeDoc(docId, fallback, callback, onError) {
    if (!isFirestoreReady()) {
      callback(fallback);
      return () => {};
    }
    try {
      return onSnapshot(
        doc(db, COLLECTIONS.PLATFORM_CONFIG, docId),
        (snap) => {
          callback(snap.exists() ? { ...fallback, ...snap.data() } : fallback);
        },
        (err) => {
          console.warn(`Firestore: platform_config/${docId} listener notice:`, err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn(`Firestore: platform_config/${docId} setup notice:`, err);
      return () => {};
    }
  },

  async saveDoc(docId, data) {
    if (!isFirestoreReady()) return false;
    try {
      await setDoc(
        doc(db, COLLECTIONS.PLATFORM_CONFIG, docId),
        { ...data, updatedAt: new Date().toISOString() },
        { merge: true }
      );
      return true;
    } catch (err) {
      console.error(`Firestore: Error saving platform_config/${docId}`, err);
      return false;
    }
  },
};

// ==========================================
// 11. AUDIT LOGS SERVICE (Collection: audit_logs)
// ==========================================
export const firestoreAuditLogs = {
  async log({
    actorId,
    actorName,
    actorRole,
    action,
    targetType,
    targetId = "",
    targetName = "",
    details = "",
  }) {
    if (!isFirestoreReady()) return false;
    try {
      const id = `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      await setDoc(doc(db, COLLECTIONS.AUDIT_LOGS, id), {
        id,
        actorId: actorId || auth?.currentUser?.uid || "system",
        actorName: actorName || "System",
        actorRole: actorRole || "admin",
        action,
        targetType,
        targetId,
        targetName,
        details,
        timestamp: new Date().toISOString(),
      });
      return true;
    } catch (err) {
      console.warn("Firestore: Audit log write notice:", err?.message);
      return false;
    }
  },

  subscribeAll(callback, onError) {
    if (!isFirestoreReady()) return () => {};
    try {
      return onSnapshot(
        collection(db, COLLECTIONS.AUDIT_LOGS),
        (snap) => {
          const logs = snap.docs
            .map((d) => ({ ...d.data(), id: d.id }))
            .sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
          callback(logs);
        },
        (err) => {
          console.warn("Firestore: Audit logs listener notice:", err);
          if (onError) onError(err);
        }
      );
    } catch (err) {
      console.warn("Firestore: Audit logs setup notice:", err);
      return () => {};
    }
  },
};

// ==========================================
// ONE-CLICK CLOUD FIRESTORE SEEDER
// ==========================================
export async function seedFirestoreDatabase() {
  if (!isFirestoreReady()) {
    return {
      success: false,
      message:
        "Firebase credentials not detected in .env.local. Please add your Firebase configuration to connect to Cloud Firestore.",
    };
  }

  try {
    const counts = {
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
  } catch (err) {
    console.error("Firestore seed error:", err);
    return {
      success: false,
      message: err.message || "Failed to seed Cloud Firestore collections.",
    };
  }
}
