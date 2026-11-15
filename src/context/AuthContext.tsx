"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { User, UserRole, NGO } from "@/types";
import { store } from "@/lib/store";
import { auth, isRealFirebaseConfigured } from "@/lib/firebase";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  GoogleAuthProvider,
  signInWithPopup,
} from "firebase/auth";

export interface PendingGoogleUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
}

interface AuthContextType {
  user: User | null;
  ngo: NGO | null;
  role: UserRole | null;
  loading: boolean;
  pendingGoogleUser: PendingGoogleUser | null;
  setPendingGoogleUser: (user: PendingGoogleUser | null) => void;
  login: (email: string, pass: string) => Promise<{ success: boolean; user?: User; error?: string }>;
  signup: (
    email: string,
    pass: string,
    displayName: string,
    role: UserRole,
    extra?: Partial<User> & { ngoData?: Partial<NGO> }
  ) => Promise<{ success: boolean; error?: string }>;
  loginWithGoogle: () => Promise<{
    success: boolean;
    isNewUser?: boolean;
    user?: User;
    pendingUser?: PendingGoogleUser;
    error?: string;
  }>;
  completeGoogleRegistration: (
    role: "volunteer" | "ngo",
    extra?: {
      phoneNumber?: string;
      skills?: string[];
      location?: string;
      bio?: string;
      ngoData?: Partial<NGO>;
    }
  ) => Promise<{ success: boolean; user?: User; error?: string }>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  quickSwitchRole: (targetRole: UserRole) => void;
  updateCurrentUser: (updates: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const CURRENT_USER_SESSION_KEY = "cvp_session_user_uid";

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [ngo, setNgo] = useState<NGO | null>(null);
  const [loading, setLoading] = useState(true);
  const [pendingGoogleUser, setPendingGoogleUser] = useState<PendingGoogleUser | null>(null);

  // Helper to sync cookie for server-side Next.js middleware
  const setSessionCookie = (userRole?: string | null) => {
    if (typeof document !== "undefined") {
      if (userRole) {
        document.cookie = `cvp_session_role=${userRole}; path=/; SameSite=Lax`;
      } else {
        document.cookie = "cvp_session_role=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT";
      }
    }
  };

  // Sync current user state
  const syncUserState = (currentUserUid?: string) => {
    const uid =
      currentUserUid ||
      (typeof window !== "undefined" ? localStorage.getItem(CURRENT_USER_SESSION_KEY) : null);
    if (uid) {
      const found = store.getUser(uid);
      if (found) {
        setUser(found);
        if (found.role === "ngo" && found.ngoId) {
          const ngoRecord = store.getNgo(found.ngoId) || store.getNgoByUserId(found.uid);
          setNgo(ngoRecord || null);
        } else {
          setNgo(null);
        }
        setSessionCookie(found.role);
        return;
      }
    }

    // Unauthenticated state: Visitors remain completely unauthenticated
    setUser(null);
    setNgo(null);
    setSessionCookie(null);
  };

  useEffect(() => {
    // Enable browser auth persistence if Firebase is configured
    if (isRealFirebaseConfigured && auth) {
      try {
        setPersistence(auth, browserLocalPersistence).catch((err) => {
          console.warn("Auth persistence error:", err);
        });
      } catch (e) {
        console.warn("Persistence setup warning:", e);
      }
    }

    // Initial load
    syncUserState();
    setLoading(false);

    // Listen to local store updates
    const handleStoreUpdate = () => {
      const currentUid =
        typeof window !== "undefined" ? localStorage.getItem(CURRENT_USER_SESSION_KEY) : null;
      if (currentUid) {
        const u = store.getUser(currentUid);
        if (u) {
          setUser(u);
          if (u.role === "ngo" && u.ngoId) {
            setNgo(store.getNgo(u.ngoId) || null);
          }
        }
      }
    };

    if (typeof window !== "undefined") {
      window.addEventListener("cvp_store_updated", handleStoreUpdate);
    }

    // Firebase Auth listener if real config is enabled
    if (isRealFirebaseConfigured && auth) {
      const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        if (firebaseUser) {
          const matched =
            store.getUser(firebaseUser.uid) ||
            store
              .getUsers()
              .find((u) => u.email.toLowerCase() === firebaseUser.email?.toLowerCase());
          if (matched) {
            setUser(matched);
            if (matched.role === "ngo" && matched.ngoId) {
              setNgo(store.getNgo(matched.ngoId) || store.getNgoByUserId(matched.uid) || null);
            }
            if (typeof window !== "undefined") {
              localStorage.setItem(CURRENT_USER_SESSION_KEY, matched.uid);
            }
          }
        }
      });
      return () => {
        unsubscribe();
        if (typeof window !== "undefined") {
          window.removeEventListener("cvp_store_updated", handleStoreUpdate);
        }
      };
    }

    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("cvp_store_updated", handleStoreUpdate);
      }
    };
  }, []);

  const login = async (
    email: string,
    pass: string
  ): Promise<{ success: boolean; user?: User; error?: string }> => {
    setLoading(true);
    try {
      if (isRealFirebaseConfigured && auth) {
        try {
          const userCred = await signInWithEmailAndPassword(auth, email, pass);
          const found =
            store.getUser(userCred.user.uid) ||
            store
              .getUsers()
              .find((u) => u.email.toLowerCase() === email.toLowerCase());
          if (found) {
            if (found.status === "suspended" || found.isActive === false) {
              setLoading(false);
              return {
                success: false,
                error: "This account has been suspended by a platform administrator. Please contact support.",
              };
            }
            setUser(found);
            if (found.role === "ngo" && found.ngoId) {
              setNgo(store.getNgo(found.ngoId) || store.getNgoByUserId(found.uid) || null);
            } else {
              setNgo(null);
            }
            if (typeof window !== "undefined") {
              localStorage.setItem(CURRENT_USER_SESSION_KEY, found.uid);
            }
            setSessionCookie(found.role);
            setLoading(false);
            return { success: true, user: found };
          }
        } catch (fbErr: any) {
          setLoading(false);
          let errorMsg = fbErr.message || "Invalid credentials in Firebase Authentication.";
          if (
            fbErr.code === "auth/configuration-not-found" ||
            fbErr.message?.includes("configuration-not-found")
          ) {
            errorMsg =
              "Email/Password sign-in is not enabled yet in your Firebase Console. Go to Firebase Console > Authentication > Sign-in method > Enable Email/Password.";
          }
          return {
            success: false,
            error: errorMsg,
          };
        }
      }

      // Check registered users in store
      const users = store.getUsers();
      const matched = users.find((u) => u.email.toLowerCase() === email.toLowerCase());

      if (!matched) {
        setLoading(false);
        return {
          success: false,
          error: "Invalid email or password. Please verify credentials.",
        };
      }

      if (matched.status === "suspended" || matched.isActive === false) {
        setLoading(false);
        return {
          success: false,
          error: "This account has been suspended by a platform administrator. Please contact support.",
        };
      }

      setUser(matched);
      if (matched.role === "ngo" && matched.ngoId) {
        setNgo(store.getNgo(matched.ngoId) || store.getNgoByUserId(matched.uid) || null);
      } else {
        setNgo(null);
      }

      if (typeof window !== "undefined") {
        localStorage.setItem(CURRENT_USER_SESSION_KEY, matched.uid);
      }
      setSessionCookie(matched.role);

      setLoading(false);
      return { success: true, user: matched };
    } catch (e: any) {
      setLoading(false);
      return { success: false, error: e.message || "Login failed" };
    }
  };

  const signup = async (
    email: string,
    pass: string,
    displayName: string,
    role: UserRole,
    extra?: Partial<User> & { ngoData?: Partial<NGO> }
  ): Promise<{ success: boolean; error?: string }> => {
    if (role === "admin") {
      return {
        success: false,
        error: "Security Policy: Administrator accounts cannot be created via public registration. Admin access must be provisioned securely.",
      };
    }

    setLoading(true);
    try {
      let uid = `user-${Date.now()}`;

      if (isRealFirebaseConfigured && auth) {
        try {
          const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
          uid = userCredential.user.uid;
        } catch (fbErr: any) {
          setLoading(false);
          let errorMsg = fbErr.message || "Firebase Auth signup error.";
          if (
            fbErr.code === "auth/configuration-not-found" ||
            fbErr.message?.includes("configuration-not-found")
          ) {
            errorMsg =
              "Email/Password provider is not enabled yet in your Firebase Console. Go to Firebase Console > Authentication > Sign-in method > Enable Email/Password.";
          }
          return { success: false, error: errorMsg };
        }
      }

      const existing = store.getUsers().find((u) => u.email.toLowerCase() === email.toLowerCase());
      if (existing) {
        setLoading(false);
        return { success: false, error: "An account with this email address already exists." };
      }

      let ngoId: string | undefined = undefined;

      if (role === "ngo") {
        ngoId = `ngo-${Date.now()}`;
        const newNgo: NGO = {
          id: ngoId,
          uid,
          userId: uid,
          organizationName: extra?.ngoData?.name || displayName,
          name: extra?.ngoData?.name || displayName,
          logo:
            extra?.ngoData?.logo ||
            "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=300&auto=format&fit=crop&q=80",
          description:
            extra?.ngoData?.description || "Dedicated to social welfare and community action.",
          mission:
            extra?.ngoData?.mission || "Empowering community resilience through volunteerism.",
          vision: extra?.ngoData?.vision || "A connected and empowered community.",
          address: extra?.ngoData?.location || "San Francisco, CA",
          location: extra?.ngoData?.location || "San Francisco, CA",
          city: extra?.ngoData?.city || "San Francisco",
          contactEmail: email,
          contactPhone: extra?.ngoData?.contactPhone || extra?.phoneNumber || "+1 (555) 000-0000",
          website: extra?.ngoData?.website || "",
          causes:
            extra?.ngoData?.causes && extra.ngoData.causes.length > 0
              ? extra.ngoData.causes
              : ["Community Development"],
          verificationStatus: "pending",
          status: "pending",
          totalVolunteersEngaged: 0,
          totalEventsHosted: 0,
          totalHoursDelivered: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        store.saveNgo(newNgo);
        setNgo(newNgo);

        store.addNotification({
          userId: "user-admin-1",
          title: "New NGO Registration Pending Review",
          message: `${newNgo.name} has submitted their organization profile for administrator verification.`,
          type: "warning",
          link: "/dashboard/admin/ngos",
        });
      }

      const newUser: User = {
        uid,
        fullName: displayName,
        displayName,
        email,
        phone: extra?.phoneNumber || extra?.phone || "",
        phoneNumber: extra?.phoneNumber || extra?.phone || "",
        role,
        profileImage:
          extra?.photoURL ||
          (role === "ngo"
            ? "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=150&auto=format&fit=crop&q=80"
            : "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80"),
        photoURL:
          extra?.photoURL ||
          (role === "ngo"
            ? "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=150&auto=format&fit=crop&q=80"
            : "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80"),
        location: extra?.location || "San Francisco, CA",
        bio: extra?.bio || "",
        skills: extra?.skills || (role === "volunteer" ? ["Teamwork", "Community Outreach"] : []),
        interests: extra?.interests || [],
        totalHours: 0,
        completedActivitiesCount: 0,
        ngoId,
        isActive: true,
        status: "active",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      store.saveUser(newUser);
      setUser(newUser);

      if (typeof window !== "undefined") {
        localStorage.setItem(CURRENT_USER_SESSION_KEY, newUser.uid);
      }
      setSessionCookie(newUser.role);

      setLoading(false);
      return { success: true };
    } catch (e: any) {
      setLoading(false);
      return { success: false, error: e.message || "Registration failed" };
    }
  };

  /**
   * Google Sign-In with Firebase Authentication
   */
  const loginWithGoogle = async (): Promise<{
    success: boolean;
    isNewUser?: boolean;
    user?: User;
    pendingUser?: PendingGoogleUser;
    error?: string;
  }> => {
    setLoading(true);

    try {
      if (isRealFirebaseConfigured && auth) {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({ prompt: "select_account" });

        const result = await signInWithPopup(auth, provider);
        const fbUser = result.user;

        // Check if user already has a profile in Cloud Firestore / local cache
        const existing =
          store.getUser(fbUser.uid) ||
          store
            .getUsers()
            .find((u) => u.email.toLowerCase() === fbUser.email?.toLowerCase());

        if (existing) {
          // Existing user: Preserve existing role and profile without overwriting
          setUser(existing);
          if (existing.role === "ngo" && existing.ngoId) {
            setNgo(store.getNgo(existing.ngoId) || store.getNgoByUserId(existing.uid) || null);
          } else {
            setNgo(null);
          }
          if (typeof window !== "undefined") {
            localStorage.setItem(CURRENT_USER_SESSION_KEY, existing.uid);
          }
          setSessionCookie(existing.role);
          setLoading(false);
          return { success: true, isNewUser: false, user: existing };
        }

        // New user: Needs role selection
        const pending: PendingGoogleUser = {
          uid: fbUser.uid,
          email: fbUser.email || "",
          displayName: fbUser.displayName || "Google Volunteer",
          photoURL:
            fbUser.photoURL ||
            "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80",
        };
        setPendingGoogleUser(pending);
        setLoading(false);
        return { success: true, isNewUser: true, pendingUser: pending };
      }

      // Offline / Sandbox Fallback mode for viva presentation without live network
      const mockPending: PendingGoogleUser = {
        uid: `google-${Date.now()}`,
        email: "alex.rivera.google@gmail.com",
        displayName: "Alex Rivera",
        photoURL:
          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
      };
      setPendingGoogleUser(mockPending);
      setLoading(false);
      return { success: true, isNewUser: true, pendingUser: mockPending };
    } catch (err: any) {
      setLoading(false);
      let errorMsg = "Google Sign-In failed. Please try again.";

      if (err.code === "auth/popup-closed-by-user") {
        errorMsg = "Google Sign-in was cancelled before completion.";
      } else if (err.code === "auth/popup-blocked") {
        errorMsg = "The Google sign-in popup was blocked by your browser. Please allow popups for this site.";
      } else if (
        err.code === "auth/configuration-not-found" ||
        err.message?.includes("configuration-not-found")
      ) {
        errorMsg =
          "Google Sign-In is not enabled yet in your Firebase Console. Open Firebase Console > Build > Authentication > Sign-in method, click 'Google', turn the Enable toggle ON, select your support email, and click Save.";
      } else if (err.code === "auth/unauthorized-domain") {
        errorMsg =
          "This domain (localhost) is not yet added to Authorized Domains in your Firebase Console (Authentication > Settings > Authorized domains).";
      } else if (err.code === "auth/account-exists-with-different-credential") {
        errorMsg = "An account already exists with this email using a different sign-in method.";
      } else if (err.message) {
        errorMsg = err.message;
      }

      return { success: false, error: errorMsg };
    }
  };

  /**
   * Finalize Role Assignment for a New Google User
   */
  const completeGoogleRegistration = async (
    role: "volunteer" | "ngo",
    extra?: {
      phoneNumber?: string;
      skills?: string[];
      location?: string;
      bio?: string;
      ngoData?: Partial<NGO>;
    }
  ): Promise<{ success: boolean; user?: User; error?: string }> => {
    if (!pendingGoogleUser) {
      return { success: false, error: "No pending Google session found. Please sign in again." };
    }

    // Role safety check
    if ((role as any) === "admin") {
      return { success: false, error: "Admin role cannot be selected." };
    }

    setLoading(true);

    try {
      let ngoId: string | undefined = undefined;

      // If NGO: Create organization profile with pending verification
      if (role === "ngo") {
        ngoId = `ngo-${Date.now()}`;
        const newNgo: NGO = {
          id: ngoId,
          uid: pendingGoogleUser.uid,
          userId: pendingGoogleUser.uid,
          organizationName: extra?.ngoData?.name || pendingGoogleUser.displayName,
          name: extra?.ngoData?.name || pendingGoogleUser.displayName,
          logo:
            pendingGoogleUser.photoURL ||
            "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=300&auto=format&fit=crop&q=80",
          description:
            extra?.ngoData?.description || "Dedicated to social welfare and community action.",
          mission:
            extra?.ngoData?.mission || "Empowering community resilience through volunteerism.",
          vision: extra?.ngoData?.vision || "A connected and empowered community.",
          address: extra?.location || "San Francisco, CA",
          location: extra?.location || "San Francisco, CA",
          city: "San Francisco",
          contactEmail: pendingGoogleUser.email,
          contactPhone: extra?.phoneNumber || extra?.ngoData?.contactPhone || "+1 (555) 000-0000",
          website: "",
          causes:
            extra?.ngoData?.causes && extra.ngoData.causes.length > 0
              ? extra.ngoData.causes
              : ["Community Development"],
          verificationStatus: "pending",
          status: "pending",
          totalVolunteersEngaged: 0,
          totalEventsHosted: 0,
          totalHoursDelivered: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        store.saveNgo(newNgo);
        setNgo(newNgo);

        store.addNotification({
          userId: "user-admin-1",
          title: "New Google NGO Registration",
          message: `${newNgo.name} registered via Google and is pending administrator verification.`,
          type: "warning",
          link: "/dashboard/admin/ngos",
        });
      }

      // Create new user profile document in Firestore
      const newUser: User = {
        uid: pendingGoogleUser.uid,
        fullName: pendingGoogleUser.displayName,
        displayName: pendingGoogleUser.displayName,
        email: pendingGoogleUser.email,
        phone: extra?.phoneNumber || "",
        phoneNumber: extra?.phoneNumber || "",
        role,
        profileImage: pendingGoogleUser.photoURL || "",
        photoURL: pendingGoogleUser.photoURL || "",
        location: extra?.location || "San Francisco, CA",
        bio: extra?.bio || "",
        skills: extra?.skills || (role === "volunteer" ? ["Teamwork", "Community Outreach"] : []),
        interests: [],
        totalHours: 0,
        completedActivitiesCount: 0,
        ngoId,
        isActive: true,
        status: "active",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      store.saveUser(newUser);
      setUser(newUser);
      setPendingGoogleUser(null);

      if (typeof window !== "undefined") {
        localStorage.setItem(CURRENT_USER_SESSION_KEY, newUser.uid);
      }
      setSessionCookie(newUser.role);

      setLoading(false);
      return { success: true, user: newUser };
    } catch (e: any) {
      setLoading(false);
      return { success: false, error: e.message || "Failed to finalize registration." };
    }
  };

  const logout = async () => {
    try {
      if (isRealFirebaseConfigured && auth) {
        await firebaseSignOut(auth);
      }
      setUser(null);
      setNgo(null);
      setPendingGoogleUser(null);
      if (typeof window !== "undefined") {
        localStorage.removeItem(CURRENT_USER_SESSION_KEY);
      }
      setSessionCookie(null);
    } catch (e) {
      console.error("Signout error:", e);
    }
  };

  const resetPassword = async (email: string): Promise<{ success: boolean; error?: string }> => {
    try {
      if (isRealFirebaseConfigured && auth) {
        await sendPasswordResetEmail(auth, email);
        return { success: true };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || "Failed to send reset email." };
    }
  };

  const quickSwitchRole = (targetRole: UserRole) => {
    // Security Policy: Demo role switching is permanently disabled in production
    if (process.env.NODE_ENV === "production") {
      console.warn("Security Alert: Demo role switching is disabled in production.");
      return;
    }
    // Security Policy: Direct privilege escalation to admin is blocked
    if (targetRole === "admin" && user?.role !== "admin") {
      console.warn("Security Alert: Unauthorized privilege escalation to admin is blocked.");
      return;
    }

    const users = store.getUsers();
    let targetUser: User | undefined;

    if (targetRole === "volunteer") {
      targetUser =
        users.find((u) => u.email === "volunteer@community.org") ||
        users.find((u) => u.role === "volunteer");
    } else if (targetRole === "ngo") {
      targetUser =
        users.find((u) => u.email === "ngo@greenearth.org") ||
        users.find((u) => u.role === "ngo");
    } else if (targetRole === "admin") {
      targetUser =
        users.find((u) => u.email === "admin@community.org") ||
        users.find((u) => u.role === "admin");
    }

    if (targetUser) {
      setUser(targetUser);
      if (targetUser.role === "ngo" && targetUser.ngoId) {
        setNgo(store.getNgo(targetUser.ngoId) || store.getNgoByUserId(targetUser.uid) || null);
      } else {
        setNgo(null);
      }
      if (typeof window !== "undefined") {
        localStorage.setItem(CURRENT_USER_SESSION_KEY, targetUser.uid);
      }
      setSessionCookie(targetUser.role);
    }
  };

  const updateCurrentUser = (updates: Partial<User>) => {
    if (!user) return;
    // Security: Prevent users from modifying their own role, status, or hours
    const safeUpdates = { ...updates };
    delete safeUpdates.role;
    delete safeUpdates.status;
    delete safeUpdates.isActive;
    delete safeUpdates.totalHours;
    delete safeUpdates.completedActivitiesCount;
    delete safeUpdates.uid;
    const updated = { ...user, ...safeUpdates };
    setUser(updated);
    store.saveUser(updated);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        ngo,
        role: user ? user.role : null,
        loading,
        pendingGoogleUser,
        setPendingGoogleUser,
        login,
        signup,
        loginWithGoogle,
        completeGoogleRegistration,
        logout,
        resetPassword,
        quickSwitchRole,
        updateCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
