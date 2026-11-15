"use client";

import {
  User,
  NGO,
  VolunteerEvent,
  Application,
  AttendanceRecord,
  VolunteerHours,
  Certificate,
  Notification,
  PlatformStats,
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
  PLATFORM_STATS,
} from "./mockData";
import {
  isFirestoreReady,
  firestoreUsers,
  firestoreNgos,
  firestoreEvents,
  firestoreApplications,
  firestoreAttendance,
  firestoreHours,
  firestoreCertificates,
  firestoreNotifications,
  seedFirestoreDatabase,
} from "./firestoreService";
import { realtimeBus, RealtimeEventType } from "./realtimeSync";

const STORAGE_KEYS = {
  USERS: "cvp_users_v1",
  NGOS: "cvp_ngos_v1",
  EVENTS: "cvp_events_v1",
  APPLICATIONS: "cvp_applications_v1",
  ATTENDANCE: "cvp_attendance_v1",
  HOURS: "cvp_hours_v1",
  CERTIFICATES: "cvp_certificates_v1",
  NOTIFICATIONS: "cvp_notifications_v1",
  FIRESTORE_SYNCED: "cvp_firestore_synced_v1",
};

// Safe JSON get/set from localStorage with fallback
function loadFromStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error(`Failed to load ${key} from storage:`, e);
    return fallback;
  }
}

function saveToStorage<T>(key: string, data: T, eventType?: RealtimeEventType): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(data));
    // Trigger window event for cross-component reactivity
    window.dispatchEvent(new Event("cvp_store_updated"));
    if (eventType) {
      realtimeBus.publish(eventType, data);
    }
  } catch (e) {
    console.error(`Failed to save ${key} to storage:`, e);
  }
}

class StoreService {
  private hasAttemptedCloudSync = false;
  private subscriptionsInitialized = false;
  private unsubscribers: (() => void)[] = [];

  constructor() {
    if (typeof window !== "undefined") {
      this.initRealtimeSubscriptions();
    }
  }

  // Real-time synchronization initializer
  initRealtimeSubscriptions(): void {
    if (typeof window === "undefined" || this.subscriptionsInitialized) return;
    this.subscriptionsInitialized = true;

    // Listen to real-time events from other browser tabs or windows
    realtimeBus.subscribe("*", () => {
      window.dispatchEvent(new Event("cvp_store_updated"));
    });

    // When Cloud Firestore is configured, listen to real-time snapshots
    if (isFirestoreReady()) {
      try {
        const unsubCampaigns = firestoreEvents.subscribeAll((events) => {
          if (events && events.length > 0) {
            saveToStorage(STORAGE_KEYS.EVENTS, events, "campaigns:changed");
          }
        });
        this.unsubscribers.push(unsubCampaigns);

        const unsubNgos = firestoreNgos.subscribeAll((ngos) => {
          if (ngos && ngos.length > 0) {
            saveToStorage(STORAGE_KEYS.NGOS, ngos, "ngos:changed");
          }
        });
        this.unsubscribers.push(unsubNgos);

        const unsubApps = firestoreApplications.subscribeAll((apps) => {
          if (apps && apps.length > 0) {
            saveToStorage(STORAGE_KEYS.APPLICATIONS, apps, "applications:changed");
          }
        });
        this.unsubscribers.push(unsubApps);

        const unsubAtt = firestoreAttendance.subscribeAll((records) => {
          if (records && records.length > 0) {
            saveToStorage(STORAGE_KEYS.ATTENDANCE, records, "attendance:changed");
          }
        });
        this.unsubscribers.push(unsubAtt);

        const unsubHours = firestoreHours.subscribeAll((hours) => {
          if (hours && hours.length > 0) {
            saveToStorage(STORAGE_KEYS.HOURS, hours, "hours:changed");
          }
        });
        this.unsubscribers.push(unsubHours);

        const unsubCerts = firestoreCertificates.subscribeAll((certs) => {
          if (certs && certs.length > 0) {
            saveToStorage(STORAGE_KEYS.CERTIFICATES, certs, "certificates:changed");
          }
        });
        this.unsubscribers.push(unsubCerts);

        const unsubUsers = firestoreUsers.subscribeAll((users) => {
          if (users && users.length > 0) {
            saveToStorage(STORAGE_KEYS.USERS, users, "users:changed");
          }
        });
        this.unsubscribers.push(unsubUsers);
      } catch (err) {
        console.warn("Firestore realtime listeners notice:", err);
      }
    }
  }

  // Check if live Cloud Firestore is enabled
  isCloudConnected(): boolean {
    return isFirestoreReady();
  }

  // Attempt initial sync from Cloud Firestore if enabled
  async syncFromFirestore(): Promise<boolean> {
    if (!isFirestoreReady() || this.hasAttemptedCloudSync) return false;
    this.hasAttemptedCloudSync = true;
    try {
      const [users, ngos, events, applications, attendance, hours, certificates, notifications] =
        await Promise.all([
          firestoreUsers.getAll(),
          firestoreNgos.getAll(),
          firestoreEvents.getAll(),
          firestoreApplications.getAll(),
          firestoreAttendance.getAll(),
          firestoreHours.getAll(),
          firestoreCertificates.getAll(),
          firestoreNotifications.getAll(),
        ]);

      if (users.length > 0) saveToStorage(STORAGE_KEYS.USERS, users);
      if (ngos.length > 0) saveToStorage(STORAGE_KEYS.NGOS, ngos);
      if (events.length > 0) saveToStorage(STORAGE_KEYS.EVENTS, events);
      if (applications.length > 0) saveToStorage(STORAGE_KEYS.APPLICATIONS, applications);
      if (attendance.length > 0) saveToStorage(STORAGE_KEYS.ATTENDANCE, attendance);
      if (hours.length > 0) saveToStorage(STORAGE_KEYS.HOURS, hours);
      if (certificates.length > 0) saveToStorage(STORAGE_KEYS.CERTIFICATES, certificates);
      if (notifications.length > 0) saveToStorage(STORAGE_KEYS.NOTIFICATIONS, notifications);

      return true;
    } catch (err) {
      console.warn("Could not sync from Firestore, using client cache:", err);
      return false;
    }
  }

  // Seed remote Cloud Firestore
  async seedCloudDatabase() {
    return await seedFirestoreDatabase();
  }

  // Users
  getUsers(): User[] {
    return loadFromStorage(STORAGE_KEYS.USERS, INITIAL_USERS);
  }

  getUser(uid: string): User | undefined {
    return this.getUsers().find((u) => u.uid === uid);
  }

  saveUser(user: User): void {
    const users = this.getUsers();
    const idx = users.findIndex((u) => u.uid === user.uid);
    if (idx >= 0) {
      // Role protection: Prevent users from self-elevating their role to admin
      const existing = users[idx];
      const safeRole = existing.role !== "admin" && user.role === "admin" ? existing.role : user.role;
      users[idx] = { ...existing, ...user, role: safeRole, updatedAt: new Date().toISOString() };
    } else {
      // New user safety: Public registrations cannot self-assign admin
      const safeRole = user.role === "admin" ? "volunteer" : user.role;
      users.push({ ...user, role: safeRole });
    }
    saveToStorage(STORAGE_KEYS.USERS, users, "users:changed");

    // Asynchronously update Cloud Firestore
    if (isFirestoreReady()) {
      firestoreUsers.set(user).catch((e) => console.error("Firestore user sync error:", e));
    }
  }

  updateUserStatus(uid: string, status: "active" | "suspended"): void {
    const users = this.getUsers();
    const idx = users.findIndex((u) => u.uid === uid);
    if (idx >= 0) {
      users[idx].status = status;
      users[idx].updatedAt = new Date().toISOString();
      saveToStorage(STORAGE_KEYS.USERS, users, "users:changed");

      if (isFirestoreReady()) {
        firestoreUsers.updateStatus(uid, status).catch((e) => console.error(e));
      }
    }
  }

  // NGOs
  getNgos(): NGO[] {
    return loadFromStorage(STORAGE_KEYS.NGOS, INITIAL_NGOS);
  }

  getNgo(id: string): NGO | undefined {
    return this.getNgos().find((n) => n.id === id);
  }

  getNgoByUserId(userId: string): NGO | undefined {
    return this.getNgos().find((n) => n.userId === userId);
  }

  saveNgo(ngo: NGO): void {
    const ngos = this.getNgos();
    const idx = ngos.findIndex((n) => n.id === ngo.id);
    if (idx >= 0) {
      ngos[idx] = { ...ngos[idx], ...ngo, updatedAt: new Date().toISOString() };
    } else {
      ngos.push(ngo);
    }
    saveToStorage(STORAGE_KEYS.NGOS, ngos, "ngos:changed");

    if (isFirestoreReady()) {
      firestoreNgos.set(ngo).catch((e) => console.error("Firestore NGO sync error:", e));
    }
  }

  updateNgoStatus(id: string, status: "verified" | "rejected" | "pending"): void {
    const ngos = this.getNgos();
    const idx = ngos.findIndex((n) => n.id === id);
    if (idx >= 0) {
      ngos[idx].status = status;
      ngos[idx].updatedAt = new Date().toISOString();
      saveToStorage(STORAGE_KEYS.NGOS, ngos, "ngos:changed");

      if (isFirestoreReady()) {
        firestoreNgos.updateStatus(id, status).catch((e) => console.error(e));
      }

      // Notify NGO owner
      this.addNotification({
        userId: ngos[idx].userId,
        title: `NGO Application ${status.toUpperCase()}`,
        message:
          status === "verified"
            ? `Congratulations! ${ngos[idx].name} has been verified by platform administrators. You can now post events.`
            : `Your NGO registration for ${ngos[idx].name} status was updated to ${status}.`,
        type: status === "verified" ? "success" : "warning",
      });
    }
  }

  // Events / Campaigns
  getEvents(): VolunteerEvent[] {
    return loadFromStorage(STORAGE_KEYS.EVENTS, INITIAL_EVENTS);
  }

  getEvent(id: string): VolunteerEvent | undefined {
    return this.getEvents().find((e) => e.id === id);
  }

  getNgoEvents(ngoId: string): VolunteerEvent[] {
    return this.getEvents().filter((e) => e.ngoId === ngoId);
  }

  saveEvent(event: VolunteerEvent): void {
    const events = this.getEvents();
    const idx = events.findIndex((e) => e.id === event.id);
    if (idx >= 0) {
      events[idx] = { ...events[idx], ...event, updatedAt: new Date().toISOString() };
    } else {
      events.unshift(event);
    }
    saveToStorage(STORAGE_KEYS.EVENTS, events, "campaigns:changed");

    if (isFirestoreReady()) {
      firestoreEvents.set(event).catch((e) => console.error("Firestore event sync error:", e));
    }
  }

  deleteEvent(id: string): void {
    const events = this.getEvents().filter((e) => e.id !== id);
    saveToStorage(STORAGE_KEYS.EVENTS, events, "campaigns:changed");

    if (isFirestoreReady()) {
      firestoreEvents.delete(id).catch((e) => console.error("Firestore event delete error:", e));
    }
  }

  // Applications
  getApplications(): Application[] {
    return loadFromStorage(STORAGE_KEYS.APPLICATIONS, INITIAL_APPLICATIONS);
  }

  getApplication(id: string): Application | undefined {
    return this.getApplications().find((a) => a.id === id);
  }

  getVolunteerApplications(volunteerId: string): Application[] {
    return this.getApplications().filter((a) => a.volunteerId === volunteerId);
  }

  getEventApplications(eventId: string): Application[] {
    return this.getApplications().filter((a) => a.eventId === eventId);
  }

  getNgoApplications(ngoId: string): Application[] {
    return this.getApplications().filter((a) => a.ngoId === ngoId);
  }

  applyForEvent(appData: Omit<Application, "id" | "appliedAt" | "status">): {
    success: boolean;
    message: string;
    application?: Application;
  } {
    const apps = this.getApplications();
    const existing = apps.find(
      (a) => a.eventId === appData.eventId && a.volunteerId === appData.volunteerId
    );

    if (existing) {
      return { success: false, message: "You have already applied for this volunteering opportunity." };
    }

    const event = this.getEvent(appData.eventId);
    if (!event) {
      return { success: false, message: "Event not found." };
    }

    if (event.registeredCount >= event.requiredVolunteers) {
      return { success: false, message: "This event is currently fully booked." };
    }

    const newApp: Application = {
      ...appData,
      id: `app-${Date.now()}`,
      status: "pending",
      appliedAt: new Date().toISOString(),
    };

    apps.unshift(newApp);
    saveToStorage(STORAGE_KEYS.APPLICATIONS, apps, "applications:changed");

    // Increment event registration count
    const updatedEvent = {
      ...event,
      registeredCount: event.registeredCount + 1,
    };
    this.saveEvent(updatedEvent);

    if (isFirestoreReady()) {
      firestoreApplications.set(newApp).catch((e) => console.error(e));
    }

    // Notify NGO
    const ngo = this.getNgo(appData.ngoId);
    if (ngo) {
      this.addNotification({
        userId: ngo.userId,
        title: "New Volunteer Application",
        message: `${appData.volunteerName} applied for "${appData.eventTitle}".`,
        type: "application",
        link: "/dashboard/ngo/applications",
      });
    }

    return {
      success: true,
      message: "Application submitted successfully! The NGO will review your profile.",
      application: newApp,
    };
  }

  updateApplicationStatus(
    appId: string,
    status: "approved" | "rejected",
    remarks?: string
  ): void {
    const apps = this.getApplications();
    const idx = apps.findIndex((a) => a.id === appId);
    if (idx >= 0) {
      apps[idx].status = status;
      apps[idx].reviewedAt = new Date().toISOString();
      if (remarks) apps[idx].reviewRemarks = remarks;
      saveToStorage(STORAGE_KEYS.APPLICATIONS, apps, "applications:changed");

      if (isFirestoreReady()) {
        firestoreApplications.updateStatus(appId, status, remarks).catch((e) => console.error(e));
      }

      // Create attendance placeholder if approved
      if (status === "approved") {
        this.createAttendancePlaceholder(apps[idx]);
      }

      // Notify Volunteer
      this.addNotification({
        userId: apps[idx].volunteerId,
        title: status === "approved" ? "Application Approved! 🎉" : "Application Update",
        message:
          status === "approved"
            ? `Your application for "${apps[idx].eventTitle}" was approved by ${apps[idx].ngoName}.`
            : `Your application for "${apps[idx].eventTitle}" was not accepted. Remarks: ${
                remarks || "No remarks provided."
              }`,
        type: status === "approved" ? "success" : "info",
        link: "/dashboard/volunteer",
      });
    }
  }

  // Attendance & Hours
  getAttendance(): AttendanceRecord[] {
    return loadFromStorage(STORAGE_KEYS.ATTENDANCE, INITIAL_ATTENDANCE);
  }

  createAttendancePlaceholder(app: Application): void {
    const event = this.getEvent(app.eventId);
    if (!event) return;

    const records = this.getAttendance();
    const existing = records.find(
      (r) => r.eventId === app.eventId && r.volunteerId === app.volunteerId
    );

    if (!existing) {
      const record: AttendanceRecord = {
        id: `att-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        eventId: app.eventId,
        eventTitle: app.eventTitle,
        volunteerId: app.volunteerId,
        volunteerName: app.volunteerName,
        volunteerEmail: app.volunteerEmail,
        ngoId: app.ngoId,
        scheduledHours: event.durationHours || 4,
        verifiedHours: 0,
        status: "pending",
        verifiedByNgo: false,
      };
      records.push(record);
      saveToStorage(STORAGE_KEYS.ATTENDANCE, records, "attendance:changed");

      if (isFirestoreReady()) {
        firestoreAttendance.set(record).catch((e) => console.error(e));
      }
    }
  }

  verifyAttendance(recordId: string, verifiedHours: number, notes?: string): void {
    const records = this.getAttendance();
    const idx = records.findIndex((r) => r.id === recordId);
    if (idx >= 0) {
      const rec = records[idx];
      rec.verifiedHours = verifiedHours;
      rec.status = verifiedHours > 0 ? "present" : "absent";
      rec.verifiedByNgo = true;
      rec.verifiedAt = new Date().toISOString();
      if (notes) rec.notes = notes;
      saveToStorage(STORAGE_KEYS.ATTENDANCE, records, "attendance:changed");

      if (isFirestoreReady()) {
        firestoreAttendance.set(rec).catch((e) => console.error(e));
      }

      // Update application
      const apps = this.getApplications();
      const app = apps.find(
        (a) => a.eventId === rec.eventId && a.volunteerId === rec.volunteerId
      );
      if (app) {
        app.attendanceStatus = rec.status;
        app.verifiedHours = verifiedHours;
        app.status = "completed";
        saveToStorage(STORAGE_KEYS.APPLICATIONS, apps, "applications:changed");
        if (isFirestoreReady()) {
          firestoreApplications.set(app).catch((e) => console.error(e));
        }
      }

      // Record in VolunteerHours ledger
      const event = this.getEvent(rec.eventId);
      const ngo = this.getNgo(rec.ngoId);
      if (verifiedHours > 0) {
        const hoursList = this.getHours();
        const existingHour = hoursList.find(
          (h) => h.eventId === rec.eventId && h.volunteerId === rec.volunteerId
        );

        if (!existingHour) {
          const newHourEntry: VolunteerHours = {
            id: `vh-${Date.now()}`,
            volunteerId: rec.volunteerId,
            volunteerName: rec.volunteerName,
            eventId: rec.eventId,
            eventTitle: rec.eventTitle,
            ngoId: rec.ngoId,
            ngoName: ngo ? ngo.name : "Social Organization",
            date: event ? event.date : new Date().toISOString().split("T")[0],
            hours: verifiedHours,
            category: event ? event.category : "Community Development",
            isVerified: true,
            verifiedAt: new Date().toISOString(),
            verifiedBy: ngo ? ngo.name : "NGO Admin",
          };

          hoursList.unshift(newHourEntry);
          saveToStorage(STORAGE_KEYS.HOURS, hoursList, "hours:changed");

          if (isFirestoreReady()) {
            firestoreHours.add(newHourEntry).catch((e) => console.error(e));
          }

          // Update volunteer user cumulative stats
          const users = this.getUsers();
          const userIdx = users.findIndex((u) => u.uid === rec.volunteerId);
          if (userIdx >= 0) {
            users[userIdx].totalHours = (users[userIdx].totalHours || 0) + verifiedHours;
            users[userIdx].completedActivitiesCount =
              (users[userIdx].completedActivitiesCount || 0) + 1;
            saveToStorage(STORAGE_KEYS.USERS, users, "users:changed");

            if (isFirestoreReady()) {
              firestoreUsers.set(users[userIdx]).catch((e) => console.error(e));
            }
          }

          // Notify Volunteer
          this.addNotification({
            userId: rec.volunteerId,
            title: "Volunteer Hours Verified! ⭐",
            message: `${ngo?.name || "The NGO"} verified ${verifiedHours} hours for "${
              rec.eventTitle
            }". Your profile has been updated!`,
            type: "success",
            link: "/dashboard/volunteer/history",
          });
        }
      }
    }
  }

  getHours(): VolunteerHours[] {
    return loadFromStorage(STORAGE_KEYS.HOURS, INITIAL_HOURS);
  }

  getVolunteerHours(volunteerId: string): VolunteerHours[] {
    return this.getHours().filter((h) => h.volunteerId === volunteerId);
  }

  // Certificates
  getCertificates(): Certificate[] {
    return loadFromStorage(STORAGE_KEYS.CERTIFICATES, INITIAL_CERTIFICATES);
  }

  getVolunteerCertificates(volunteerId: string): Certificate[] {
    return this.getCertificates().filter((c) => c.volunteerId === volunteerId);
  }

  getCertificateById(id: string): Certificate | undefined {
    return this.getCertificates().find((c) => c.id === id);
  }

  issueCertificate(certData: {
    volunteerId: string;
    volunteerName: string;
    volunteerEmail: string;
    ngoId: string;
    ngoName: string;
    ngoSignatoryTitle?: string;
    ngoSignatoryName?: string;
    eventId: string;
    activityName: string;
    category: string;
    totalVerifiedHours: number;
    completionDate: string;
    skillsDemonstrated?: string[];
  }): { success: boolean; certificate?: Certificate; message: string } {
    if (!certData.totalVerifiedHours || certData.totalVerifiedHours <= 0) {
      return {
        success: false,
        message:
          "Cannot issue certificate: Only volunteers with verified positive hours are eligible.",
      };
    }

    const certs = this.getCertificates();
    const existing = certs.find(
      (c) => c.volunteerId === certData.volunteerId && c.eventId === certData.eventId
    );

    if (existing) {
      return {
        success: false,
        message: "A certificate has already been issued for this volunteer and activity.",
      };
    }

    const uniqueId = `CERT-${new Date().getFullYear()}-${certData.ngoName
      .substring(0, 3)
      .toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const verificationCode = `V-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;

    const newCert: Certificate = {
      id: uniqueId,
      ...certData,
      issuedAt: new Date().toISOString(),
      verificationCode,
    };

    certs.unshift(newCert);
    saveToStorage(STORAGE_KEYS.CERTIFICATES, certs, "certificates:changed");

    if (isFirestoreReady()) {
      firestoreCertificates.add(newCert).catch((e) => console.error(e));
    }

    // Update application flag
    const apps = this.getApplications();
    const app = apps.find(
      (a) => a.eventId === certData.eventId && a.volunteerId === certData.volunteerId
    );
    if (app) {
      app.certificateIssued = true;
      app.certificateId = uniqueId;
      saveToStorage(STORAGE_KEYS.APPLICATIONS, apps, "applications:changed");
      if (isFirestoreReady()) {
        firestoreApplications.set(app).catch((e) => console.error(e));
      }
    }

    // Notify Volunteer
    this.addNotification({
      userId: certData.volunteerId,
      title: "New Certificate Issued! 🎓",
      message: `${certData.ngoName} issued your Certificate for completing ${certData.totalVerifiedHours} hours in "${certData.activityName}".`,
      type: "certificate",
      link: "/dashboard/volunteer/certificates",
    });

    return { success: true, certificate: newCert, message: "Certificate issued successfully!" };
  }

  // Notifications
  getNotifications(userId: string): Notification[] {
    const notifs: Notification[] = loadFromStorage(
      STORAGE_KEYS.NOTIFICATIONS,
      INITIAL_NOTIFICATIONS
    );
    return notifs.filter((n) => n.userId === userId);
  }

  addNotification(notif: Omit<Notification, "id" | "createdAt" | "read">): void {
    const notifs: Notification[] = loadFromStorage(
      STORAGE_KEYS.NOTIFICATIONS,
      INITIAL_NOTIFICATIONS
    );
    const newNotif: Notification = {
      ...notif,
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      createdAt: new Date().toISOString(),
      read: false,
    };
    notifs.unshift(newNotif);
    saveToStorage(STORAGE_KEYS.NOTIFICATIONS, notifs);

    if (isFirestoreReady()) {
      firestoreNotifications.add(newNotif).catch((e) => console.error(e));
    }
  }

  markNotificationRead(id: string): void {
    const notifs: Notification[] = loadFromStorage(
      STORAGE_KEYS.NOTIFICATIONS,
      INITIAL_NOTIFICATIONS
    );
    const idx = notifs.findIndex((n) => n.id === id);
    if (idx >= 0) {
      notifs[idx].read = true;
      saveToStorage(STORAGE_KEYS.NOTIFICATIONS, notifs);

      if (isFirestoreReady()) {
        firestoreNotifications.markRead(id).catch((e) => console.error(e));
      }
    }
  }

  markAllNotificationsRead(userId: string): void {
    const notifs: Notification[] = loadFromStorage(
      STORAGE_KEYS.NOTIFICATIONS,
      INITIAL_NOTIFICATIONS
    );
    notifs.forEach((n) => {
      if (n.userId === userId) {
        n.read = true;
        if (isFirestoreReady()) {
          firestoreNotifications.markRead(n.id).catch((e) => console.error(e));
        }
      }
    });
    saveToStorage(STORAGE_KEYS.NOTIFICATIONS, notifs);
  }

  // Platform Analytics computation from real store state
  getLivePlatformStats(): PlatformStats {
    const users = this.getUsers();
    const ngos = this.getNgos();
    const events = this.getEvents();
    const hours = this.getHours();
    const certs = this.getCertificates();

    const volunteers = users.filter((u) => u.role === "volunteer");
    const activeNgos = ngos.filter((n) => n.status === "verified");
    const pendingNgos = ngos.filter((n) => n.status === "pending");
    const completedEvents = events.filter((e) => e.status === "completed");

    const totalHoursCount = hours.reduce((acc, h) => acc + (h.isVerified ? h.hours : 0), 0);

    // Compute category counts dynamically
    const catMap: Record<string, number> = {};
    events.forEach((e) => {
      catMap[e.category] = (catMap[e.category] || 0) + 1;
    });

    const categoryBreakdown = Object.entries(catMap).map(([name, value]) => ({
      name,
      value,
    }));

    return {
      totalVolunteers:
        volunteers.length +
        PLATFORM_STATS.totalVolunteers -
        INITIAL_USERS.filter((u) => u.role === "volunteer").length,
      totalNgos: ngos.length + PLATFORM_STATS.totalNgos - INITIAL_NGOS.length,
      activeNgos:
        activeNgos.length +
        PLATFORM_STATS.activeNgos -
        INITIAL_NGOS.filter((n) => n.status === "verified").length,
      pendingNgos: pendingNgos.length,
      totalEvents: events.length + PLATFORM_STATS.totalEvents - INITIAL_EVENTS.length,
      completedEvents:
        completedEvents.length +
        PLATFORM_STATS.completedEvents -
        INITIAL_EVENTS.filter((e) => e.status === "completed").length,
      totalHoursCompleted:
        totalHoursCount +
        PLATFORM_STATS.totalHoursCompleted -
        INITIAL_HOURS.reduce((a, b) => a + b.hours, 0),
      certificatesIssued: certs.length + PLATFORM_STATS.certificatesIssued - INITIAL_CERTIFICATES.length,
      monthlyTrends: PLATFORM_STATS.monthlyTrends,
      categoryBreakdown:
        categoryBreakdown.length > 0 ? categoryBreakdown : PLATFORM_STATS.categoryBreakdown,
    };
  }

  // Reset store to initial state
  resetAll(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem(STORAGE_KEYS.USERS);
    localStorage.removeItem(STORAGE_KEYS.NGOS);
    localStorage.removeItem(STORAGE_KEYS.EVENTS);
    localStorage.removeItem(STORAGE_KEYS.APPLICATIONS);
    localStorage.removeItem(STORAGE_KEYS.ATTENDANCE);
    localStorage.removeItem(STORAGE_KEYS.HOURS);
    localStorage.removeItem(STORAGE_KEYS.CERTIFICATES);
    localStorage.removeItem(STORAGE_KEYS.NOTIFICATIONS);
    window.dispatchEvent(new Event("cvp_store_updated"));
  }
}

export const store = new StoreService();
