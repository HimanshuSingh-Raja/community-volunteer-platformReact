"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { store } from "@/lib/store";
import { auth, isRealFirebaseConfigured } from "@/lib/firebase";
import {
  firestoreUsers,
  firestoreNgos,
  firestoreNotifications,
  isFirestoreReady,
} from "@/lib/firestoreService";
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

const AuthContext = createContext(undefined);
const CURRENT_USER_SESSION_KEY = "cvp_session_user_uid";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [ngo, setNgo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pendingGoogleUser, setPendingGoogleUser] = useState(null);

  // Sync cryptographically signed HttpOnly session cookie via backend API
  const syncServerSession = useCallback(async (firebaseUser) => {
    if (typeof window === "undefined") return;
    try {
      if (!firebaseUser) {
        await fetch("/api/auth/session", { method: "DELETE" });
        return;
      }
      const idToken = await firebaseUser.getIdToken();
      await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
    } catch (err) {
      console.warn("Server session sync notice:", err?.message);
    }
  }, []);

  const clearClientSession = useCallback(async () => {
    setUser(null);
    setNgo(null);
    if (typeof window !== "undefined") {
      localStorage.removeItem(CURRENT_USER_SESSION_KEY);
    }
    await syncServerSession(null);
  }, [syncServerSession]);

  const loadUserNgo = useCallback(async (userObj) => {
    if (!userObj || userObj.role !== "ngo") {
      setNgo(null);
      return null;
    }
    let ngoRecord = null;
    if (isFirestoreReady()) {
      if (userObj.ngoId) {
        ngoRecord = await firestoreNgos.get(userObj.ngoId);
      }
      if (!ngoRecord) {
        ngoRecord = await firestoreNgos.getByUserId(userObj.uid);
      }
    } else if (userObj.ngoId) {
      ngoRecord = store.getNgo(userObj.ngoId) || store.getNgoByUserId(userObj.uid);
    }
    setNgo(ngoRecord || null);
    return ngoRecord;
  }, []);

  useEffect(() => {
    if (isRealFirebaseConfigured && auth) {
      setPersistence(auth, browserLocalPersistence).catch((err) => {
        console.warn("Auth persistence error:", err);
      });

      let unsubUserDoc = null;
      let unsubNgoDoc = null;

      const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
        if (unsubUserDoc) {
          unsubUserDoc();
          unsubUserDoc = null;
        }
        if (unsubNgoDoc) {
          unsubNgoDoc();
          unsubNgoDoc = null;
        }

        if (firebaseUser) {
          let matched = null;
          if (isFirestoreReady()) {
            matched = await firestoreUsers.get(firebaseUser.uid);
          }

          if (matched) {
            if (matched.status === "suspended" || matched.isActive === false) {
              await firebaseSignOut(auth);
              await clearClientSession();
              setLoading(false);
              return;
            }

            setUser(matched);
            await loadUserNgo(matched);
            if (typeof window !== "undefined") {
              localStorage.setItem(CURRENT_USER_SESSION_KEY, matched.uid);
            }
            await syncServerSession(firebaseUser);

            // Real-time listener on own user document so role/status changes apply live
            if (isFirestoreReady()) {
              unsubUserDoc = firestoreUsers.subscribe(matched.uid, async (liveUser) => {
                if (!liveUser) return;
                if (liveUser.status === "suspended" || liveUser.isActive === false) {
                  await firebaseSignOut(auth);
                  await clearClientSession();
                  return;
                }
                setUser(liveUser);
              });

              if (matched.role === "ngo" && matched.ngoId) {
                unsubNgoDoc = firestoreNgos.subscribe(matched.ngoId, (liveNgo) => {
                  if (liveNgo) setNgo(liveNgo);
                });
              }
            }
          }
          setLoading(false);
        } else {
          await clearClientSession();
          setLoading(false);
        }
      });

      return () => {
        unsubscribeAuth();
        if (unsubUserDoc) unsubUserDoc();
        if (unsubNgoDoc) unsubNgoDoc();
      };
    }

    setLoading(false);
  }, [clearClientSession, loadUserNgo, syncServerSession]);

  const login = async (email, pass) => {
    setLoading(true);
    try {
      if (!isRealFirebaseConfigured || !auth) {
        setLoading(false);
        return {
          success: false,
          error: "Firebase Authentication is not configured in .env.local.",
        };
      }

      const userCred = await signInWithEmailAndPassword(auth, email, pass);
      let found = null;
      if (isFirestoreReady()) {
        found = await firestoreUsers.get(userCred.user.uid);
      }

      if (!found) {
        // Provision standard volunteer profile if authenticated in Firebase Auth without a Firestore doc
        found = {
          uid: userCred.user.uid,
          fullName: userCred.user.displayName || email.split("@")[0],
          displayName: userCred.user.displayName || email.split("@")[0],
          email: userCred.user.email || email,
          role: "volunteer",
          phoneNumber: "",
          location: "",
          bio: "",
          skills: [],
          totalHours: 0,
          completedActivitiesCount: 0,
          isActive: true,
          status: "active",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        await firestoreUsers.set(found);
      }

      if (found.status === "suspended" || found.isActive === false) {
        await firebaseSignOut(auth);
        await clearClientSession();
        setLoading(false);
        return {
          success: false,
          error: "This account has been suspended by a platform administrator. Please contact support.",
        };
      }

      setUser(found);
      await loadUserNgo(found);
      if (typeof window !== "undefined") {
        localStorage.setItem(CURRENT_USER_SESSION_KEY, found.uid);
      }
      await syncServerSession(userCred.user);

      setLoading(false);
      return { success: true, user: found };
    } catch (fbErr) {
      setLoading(false);
      let errorMsg = fbErr.message || "Invalid credentials in Firebase Authentication.";
      if (
        fbErr.code === "auth/configuration-not-found" ||
        fbErr.message?.includes("configuration-not-found")
      ) {
        errorMsg =
          "Email/Password sign-in is not enabled yet in your Firebase Console.";
      } else if (
        fbErr.code === "auth/invalid-credential" ||
        fbErr.code === "auth/wrong-password" ||
        fbErr.code === "auth/user-not-found"
      ) {
        errorMsg = "Invalid email or password. Please verify your credentials.";
      }
      return { success: false, error: errorMsg };
    }
  };

  const signup = async (email, pass, displayName, role, extra) => {
    if (role === "admin") {
      return {
        success: false,
        error:
          "Security Policy: Administrator accounts cannot be created via public registration.",
      };
    }

    if (!isRealFirebaseConfigured || !auth) {
      return {
        success: false,
        error: "Firebase Authentication is not configured.",
      };
    }

    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
      const uid = userCredential.user.uid;

      let ngoId = null;
      if (role === "ngo") {
        ngoId = `ngo-${Date.now()}`;
        const newNgo = {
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
          address: extra?.ngoData?.location || extra?.location || "San Francisco, CA",
          location: extra?.ngoData?.location || extra?.location || "San Francisco, CA",
          city: extra?.ngoData?.city || "San Francisco",
          contactEmail: email,
          contactPhone: extra?.ngoData?.contactPhone || extra?.phoneNumber || "",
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

        await firestoreNgos.set(newNgo);
        setNgo(newNgo);

        await firestoreNotifications.add({
          id: `notif-${Date.now()}-ngo`,
          userId: "user-admin-1",
          title: "New NGO Registration Pending Review",
          message: `${newNgo.name} submitted their organization profile for verification.`,
          type: "warning",
          link: "/dashboard/admin/ngos",
          read: false,
          createdAt: new Date().toISOString(),
        });
      }

      const newUser = {
        uid,
        fullName: displayName,
        displayName,
        email,
        phone: extra?.phoneNumber || extra?.phone || "",
        phoneNumber: extra?.phoneNumber || extra?.phone || "",
        gender: extra?.gender || "",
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
        location: extra?.location || "",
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

      await firestoreUsers.set(newUser);
      setUser(newUser);

      if (typeof window !== "undefined") {
        localStorage.setItem(CURRENT_USER_SESSION_KEY, newUser.uid);
      }
      await syncServerSession(userCredential.user);

      setLoading(false);
      return { success: true, user: newUser };
    } catch (e) {
      setLoading(false);
      let errorMsg = e.message || "Registration failed";
      if (e.code === "auth/email-already-in-use") {
        errorMsg = "An account with this email address already exists.";
      }
      return { success: false, error: errorMsg };
    }
  };

  const loginWithGoogle = async () => {
    setLoading(true);
    try {
      if (!isRealFirebaseConfigured || !auth) {
        setLoading(false);
        return { success: false, error: "Firebase Auth is not configured." };
      }

      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });

      const result = await signInWithPopup(auth, provider);
      const fbUser = result.user;

      const existing = isFirestoreReady() ? await firestoreUsers.get(fbUser.uid) : null;

      if (existing) {
        if (existing.status === "suspended" || existing.isActive === false) {
          await firebaseSignOut(auth);
          await clearClientSession();
          setLoading(false);
          return {
            success: false,
            error: "This account has been suspended by a platform administrator.",
          };
        }
        setUser(existing);
        await loadUserNgo(existing);
        if (typeof window !== "undefined") {
          localStorage.setItem(CURRENT_USER_SESSION_KEY, existing.uid);
        }
        await syncServerSession(fbUser);
        setLoading(false);
        return { success: true, isNewUser: false, user: existing };
      }

      const pending = {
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
    } catch (err) {
      setLoading(false);
      let errorMsg = "Google Sign-In failed. Please try again.";
      if (err.code === "auth/popup-closed-by-user") {
        errorMsg = "Google Sign-in was cancelled before completion.";
      } else if (err.code === "auth/popup-blocked") {
        errorMsg = "The Google sign-in popup was blocked by your browser.";
      } else if (err.message) {
        errorMsg = err.message;
      }
      return { success: false, error: errorMsg };
    }
  };

  const completeGoogleRegistration = async (role, extra) => {
    if (!pendingGoogleUser) {
      return { success: false, error: "No pending Google session found. Please sign in again." };
    }
    if (role === "admin") {
      return { success: false, error: "Admin role cannot be selected." };
    }

    setLoading(true);
    try {
      let ngoId = null;
      if (role === "ngo") {
        ngoId = `ngo-${Date.now()}`;
        const newNgo = {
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
          contactPhone: extra?.phoneNumber || extra?.ngoData?.contactPhone || "",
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

        await firestoreNgos.set(newNgo);
        setNgo(newNgo);
      }

      const newUser = {
        uid: pendingGoogleUser.uid,
        fullName: pendingGoogleUser.displayName,
        displayName: pendingGoogleUser.displayName,
        email: pendingGoogleUser.email,
        phone: extra?.phoneNumber || "",
        phoneNumber: extra?.phoneNumber || "",
        gender: extra?.gender || "",
        role,
        profileImage: pendingGoogleUser.photoURL || "",
        photoURL: pendingGoogleUser.photoURL || "",
        location: extra?.location || "",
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

      await firestoreUsers.set(newUser);
      setUser(newUser);
      setPendingGoogleUser(null);

      if (typeof window !== "undefined") {
        localStorage.setItem(CURRENT_USER_SESSION_KEY, newUser.uid);
      }
      if (auth?.currentUser) {
        await syncServerSession(auth.currentUser);
      }

      setLoading(false);
      return { success: true, user: newUser };
    } catch (e) {
      setLoading(false);
      return { success: false, error: e.message || "Failed to finalize registration." };
    }
  };

  const logout = async () => {
    try {
      if (isRealFirebaseConfigured && auth) {
        await firebaseSignOut(auth);
      }
      setPendingGoogleUser(null);
      await clearClientSession();
    } catch (e) {
      console.error("Signout error:", e);
    }
  };

  const resetPassword = async (email) => {
    try {
      if (isRealFirebaseConfigured && auth) {
        await sendPasswordResetEmail(auth, email);
        return { success: true };
      }
      return { success: false, error: "Firebase Auth is not configured." };
    } catch (err) {
      return { success: false, error: err.message || "Failed to send reset email." };
    }
  };

  const updateCurrentUser = async (updates) => {
    if (!user) return false;
    const safeUpdates = { ...updates };
    delete safeUpdates.role;
    delete safeUpdates.status;
    delete safeUpdates.isActive;
    delete safeUpdates.totalHours;
    delete safeUpdates.completedActivitiesCount;
    delete safeUpdates.ngoId;
    delete safeUpdates.uid;
    const updated = {
      ...user,
      ...safeUpdates,
      fullName: safeUpdates.displayName || user.displayName,
      updatedAt: new Date().toISOString(),
    };
    setUser(updated);
    if (isFirestoreReady()) {
      return await firestoreUsers.set(updated);
    }
    store.saveUser(updated);
    return true;
  };

  const verifyAdminAccess = useCallback(async () => {
    if (!isRealFirebaseConfigured || !auth) return false;
    const currentFbUser = auth.currentUser;
    if (!currentFbUser) return false;
    try {
      const tokenResult = await currentFbUser.getIdTokenResult();
      if (tokenResult?.claims?.role === "admin") return true;
      if (isFirestoreReady()) {
        const docUser = await firestoreUsers.get(currentFbUser.uid);
        return (
          docUser?.role === "admin" &&
          docUser?.status !== "suspended" &&
          docUser?.isActive !== false
        );
      }
      return false;
    } catch (e) {
      console.error("Admin verification error:", e);
      return false;
    }
  }, []);

  const verifyRoleAccess = useCallback(async (allowedRoles = []) => {
    if (!isRealFirebaseConfigured || !auth) return false;
    const currentFbUser = auth.currentUser;
    if (!currentFbUser) return false;
    try {
      if (isFirestoreReady()) {
        const docUser = await firestoreUsers.get(currentFbUser.uid);
        return Boolean(
          docUser &&
            allowedRoles.includes(docUser.role) &&
            docUser.status !== "suspended" &&
            docUser.isActive !== false
        );
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        ngo,
        setNgo,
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
        updateCurrentUser,
        verifyAdminAccess,
        verifyRoleAccess,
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
