import { initializeApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-analytics.js";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  increment,
  writeBatch,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";
import {
  getStorage,
  ref as storageRef,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-storage.js";

/* =========================================================
   Firebase Configuration (User Project: arif-66735)
   ========================================================= */
const firebaseConfig = {
  apiKey: "AIzaSyAi8Pb_cfc4H4ouX4AED5Wcgn0PLGOc48A",
  authDomain: "arif-66735.firebaseapp.com",
  projectId: "arif-66735",
  storageBucket: "arif-66735.firebasestorage.app",
  messagingSenderId: "510005149912",
  appId: "1:510005149912:web:2356c4b86750627f8f57ad",
  measurementId: "G-RJTL9GEM9G",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

try {
  getAnalytics(app);
} catch {
  // Analytics may be unavailable in restricted or offline environments.
}

/* =========================================================
   Constants & State
   ========================================================= */
const CATEGORIES = ["সাধারণ", "ছবি", "প্রযুক্তি", "ভ্রমণ", "মতামত"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const SAVED_STORAGE_KEY = "adda_saved_posts_v1";
const THEME_STORAGE_KEY = "adda_theme_v1";

const state = {
  user: null,
  userProfile: null,
  authReady: false,
  authMode: "login",
  view: "feed",
  sort: "latest",
  category: "all",
  search: "",
  viewingProfileUid: null,
  posts: [],
  postsLoaded: false,
  postsError: null,
  members: [],
  membersMap: new Map(),
  likedPostIds: new Set(),
  savedPostIds: new Set(loadSavedPosts()),
  openComments: new Set(),
  commentsByPost: new Map(),
  selectedImageFile: null,
  selectedAvatarFile: null,
  isUploading: false,
  confirmAction: null,
  unsubscribePosts: null,
};

/* =========================================================
   DOM References
   ========================================================= */
const el = {
  headerPrimaryBtn: document.getElementById("header-primary-btn"),
  sidebarAccountCard: document.getElementById("sidebar-account-card"),
  btnSidebarLogout: document.getElementById("btn-sidebar-logout"),
  btnThemeToggle: document.getElementById("btn-theme-toggle"),
  themeToggleLabel: document.getElementById("theme-toggle-label"),
  themeIconMoon: document.getElementById("theme-icon-moon"),
  themeIconSun: document.getElementById("theme-icon-sun"),
  savedCountBadge: document.getElementById("saved-count-badge"),

  firebaseNotice: document.getElementById("firebase-notice"),
  firebaseNoticeTitle: document.getElementById("firebase-notice-title"),
  firebaseNoticeText: document.getElementById("firebase-notice-text"),
  btnNoticeGuide: document.getElementById("btn-notice-guide"),
  btnDismissNotice: document.getElementById("btn-dismiss-notice"),

  viewFeed: document.getElementById("view-feed"),
  viewMembers: document.getElementById("view-members"),
  viewProfile: document.getElementById("view-profile"),
  viewSaved: document.getElementById("view-saved"),

  guestWelcomeHero: document.getElementById("guest-welcome-hero"),
  heroSignupBtn: document.getElementById("hero-signup-btn"),
  heroGoogleBtn: document.getElementById("hero-google-btn"),

  postComposerCard: document.getElementById("post-composer-card"),
  postForm: document.getElementById("post-form"),
  composerAvatar: document.getElementById("composer-avatar"),
  postTextInput: document.getElementById("post-text-input"),
  postImageInput: document.getElementById("post-image-input"),
  composerPreviewWrap: document.getElementById("composer-preview-wrap"),
  composerPreviewImg: document.getElementById("composer-preview-img"),
  btnRemoveImage: document.getElementById("btn-remove-image"),
  uploadProgressWrap: document.getElementById("upload-progress-wrap"),
  uploadProgressBar: document.getElementById("upload-progress-bar"),
  uploadProgressText: document.getElementById("upload-progress-text"),
  postCategorySelect: document.getElementById("post-category-select"),
  postCharCounter: document.getElementById("post-char-counter"),
  btnPublishPost: document.getElementById("btn-publish-post"),

  feedSearchInput: document.getElementById("feed-search-input"),
  activeFilterBar: document.getElementById("active-filter-bar"),
  activeFilterText: document.getElementById("active-filter-text"),
  btnClearFilter: document.getElementById("btn-clear-filter"),
  postsList: document.getElementById("posts-list"),
  savedPostsList: document.getElementById("saved-posts-list"),
  membersGrid: document.getElementById("members-grid"),
  rightMembersList: document.getElementById("right-members-list"),
  profileContainer: document.getElementById("profile-container"),

  statPosts: document.getElementById("stat-posts"),
  statMembers: document.getElementById("stat-members"),
  statLikes: document.getElementById("stat-likes"),

  mobileCreateBtn: document.getElementById("mobile-create-btn"),
  btnOpenGuide: document.getElementById("btn-open-guide"),

  authModal: document.getElementById("auth-modal"),
  authModalTitle: document.getElementById("auth-modal-title"),
  authGoogleBtn: document.getElementById("auth-google-btn"),
  authForm: document.getElementById("auth-form"),
  authNameGroup: document.getElementById("auth-name-group"),
  authName: document.getElementById("auth-name"),
  authEmail: document.getElementById("auth-email"),
  authPasswordGroup: document.getElementById("auth-password-group"),
  authPassword: document.getElementById("auth-password"),
  authForgotBtn: document.getElementById("auth-forgot-btn"),
  authError: document.getElementById("auth-error"),
  authSuccess: document.getElementById("auth-success"),
  authSubmitBtn: document.getElementById("auth-submit-btn"),

  editPostModal: document.getElementById("edit-post-modal"),
  editPostForm: document.getElementById("edit-post-form"),
  editPostId: document.getElementById("edit-post-id"),
  editPostText: document.getElementById("edit-post-text"),
  editPostCategory: document.getElementById("edit-post-category"),
  editPostError: document.getElementById("edit-post-error"),
  btnSavePostEdit: document.getElementById("btn-save-post-edit"),

  editProfileModal: document.getElementById("edit-profile-modal"),
  editProfileForm: document.getElementById("edit-profile-form"),
  editAvatarPreview: document.getElementById("edit-avatar-preview"),
  editAvatarInput: document.getElementById("edit-avatar-input"),
  editProfileName: document.getElementById("edit-profile-name"),
  editProfileBio: document.getElementById("edit-profile-bio"),
  editProfileError: document.getElementById("edit-profile-error"),
  btnSaveProfile: document.getElementById("btn-save-profile"),

  confirmModal: document.getElementById("confirm-modal"),
  confirmModalMessage: document.getElementById("confirm-modal-message"),
  confirmModalAction: document.getElementById("confirm-modal-action"),

  lightboxModal: document.getElementById("lightbox-modal"),
  lightboxImg: document.getElementById("lightbox-img"),
  guideModal: document.getElementById("guide-modal"),
  toastContainer: document.getElementById("toast-container"),
};

/* =========================================================
   Utility Helpers
   ========================================================= */
function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isSafeUrl(url) {
  if (!url || typeof url !== "string") return false;
  try {
    const parsed = new URL(url, window.location.href);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function getInitials(name) {
  const clean = (name || "আ").trim();
  return clean.slice(0, 1).toUpperCase();
}

function formatAvatarHtml(name, photoURL, sizeClass = "avatar-md") {
  if (isSafeUrl(photoURL)) {
    return `<div class="avatar ${sizeClass}"><img src="${escapeHtml(photoURL)}" alt="${escapeHtml(name || "ব্যবহারকারী")}" referrerpolicy="no-referrer" onerror="this.remove(); this.parentElement.textContent='${escapeHtml(getInitials(name))}';" /></div>`;
  }
  return `<div class="avatar ${sizeClass}" aria-hidden="true">${escapeHtml(getInitials(name))}</div>`;
}

function toDate(value) {
  if (!value) return null;
  if (typeof value.toDate === "function") return value.toDate();
  if (value instanceof Date) return value;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatRelativeTime(timestamp) {
  const date = toDate(timestamp);
  if (!date) return "এইমাত্র";
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return "এইমাত্র";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} মিনিট আগে`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} ঘণ্টা আগে`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay} দিন আগে`;
  return date.toLocaleDateString("bn-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatJoinDate(timestamp) {
  const date = toDate(timestamp);
  if (!date) return "নতুন সদস্য";
  return date.toLocaleDateString("bn-BD", { month: "long", year: "numeric" });
}

function sanitizeFileName(name) {
  return String(name || "image.jpg")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(-80);
}

function loadSavedPosts() {
  try {
    const raw = localStorage.getItem(SAVED_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistSavedPosts() {
  try {
    localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify([...state.savedPostIds]));
  } catch {
    // Ignore storage quota errors
  }
  el.savedCountBadge.textContent = String(state.savedPostIds.size);
}

function showToast(message, type = "default") {
  const toast = document.createElement("div");
  toast.className = `toast ${type === "default" ? "" : type}`;
  toast.textContent = message;
  el.toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3600);
}

function showFirebaseNotice(title, message) {
  el.firebaseNoticeTitle.textContent = title;
  el.firebaseNoticeText.textContent = message;
  el.firebaseNotice.classList.remove("hidden");
}

function hideFirebaseNotice() {
  el.firebaseNotice.classList.add("hidden");
}

function getFriendlyFirebaseError(error) {
  const code = error?.code || "";
  const host = window.location.hostname || "এই ডোমেইনটি";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "ইমেইল অথবা পাসওয়ার্ড সঠিক নয়। আবার চেষ্টা করুন।";
    case "auth/email-already-in-use":
      return "এই ইমেইল দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট খোলা আছে। লগইন করুন।";
    case "auth/weak-password":
      return "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।";
    case "auth/invalid-email":
      return "সঠিক ইমেইল ঠিকানা লিখুন।";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "লগইন পপআপটি বন্ধ করা হয়েছে।";
    case "auth/popup-blocked":
      return "ব্রাউজার পপআপ ব্লক করেছে। পপআপ অনুমতি দিয়ে আবার চেষ্টা করুন।";
    case "auth/operation-not-allowed":
      return "Firebase Console → Authentication → Sign-in method থেকে এই লগইন পদ্ধতিটি চালু (Enable) করুন।";
    case "auth/unauthorized-domain":
      return `গুগল লগইনের জন্য Firebase Console → Authentication → Settings → Authorized domains-এ "${host}" ডোমেইনটি যোগ করুন।`;
    case "auth/too-many-requests":
      return "অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।";
    case "permission-denied":
      return "Firestore Rules-এ অনুমতি নেই। নিচের 'ফায়ারবেস রুলস ও সেটআপ' থেকে রুলস কপি করে Firebase Console-এ পেস্ট করুন।";
    case "storage/unauthorized":
      return "ছবি আপলোডের অনুমতি নেই। Firebase Storage চালু করে এবং 'ফায়ারবেস রুলস ও সেটআপ' থেকে storage.rules পেস্ট করুন।";
    case "storage/bucket-not-found":
      return "Firebase Storage এখনো চালু করা হয়নি। Firebase Console থেকে Storage চালু করুন।";
    case "storage/retry-limit-exceeded":
      return "নেটওয়ার্ক সমস্যার কারণে ছবি আপলোড সম্পন্ন হয়নি। আবার চেষ্টা করুন।";
    default:
      return error?.message || "একটি ত্রুটি ঘটেছে। কিছুক্ষণ পর আবার চেষ্টা করুন।";
  }
}

/* =========================================================
   Theme Handling
   ========================================================= */
function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.classList.toggle("dark", isDark);
  el.btnThemeToggle.setAttribute("aria-pressed", String(isDark));
  el.themeToggleLabel.textContent = isDark ? "লাইট মোড" : "ডার্ক মোড";
  el.themeIconMoon.classList.toggle("hidden", isDark);
  el.themeIconSun.classList.toggle("hidden", !isDark);
}

function initTheme() {
  let saved = "light";
  try {
    saved = localStorage.getItem(THEME_STORAGE_KEY) || "light";
  } catch {
    saved = "light";
  }
  applyTheme(saved);
}

/* =========================================================
   Modal Helpers
   ========================================================= */
function openModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.add("hidden");
  if (!document.querySelector(".modal-backdrop:not(.hidden)")) {
    document.body.style.overflow = "";
  }
}

function setAuthMode(mode) {
  state.authMode = mode;
  el.authError.classList.add("hidden");
  el.authSuccess.classList.add("hidden");

  document.querySelectorAll(".auth-tab").forEach((tab) => {
    const active = tab.dataset.authMode === mode;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });

  if (mode === "signup") {
    el.authModalTitle.textContent = "নতুন অ্যাকাউন্ট খুলুন";
    el.authNameGroup.classList.remove("hidden");
    el.authPasswordGroup.classList.remove("hidden");
    el.authForgotBtn.classList.add("hidden");
    el.authPassword.setAttribute("autocomplete", "new-password");
    el.authSubmitBtn.textContent = "অ্যাকাউন্ট তৈরি করুন";
  } else if (mode === "reset") {
    el.authModalTitle.textContent = "পাসওয়ার্ড রিসেট করুন";
    el.authNameGroup.classList.add("hidden");
    el.authPasswordGroup.classList.add("hidden");
    el.authSubmitBtn.textContent = "রিসেট লিংক পাঠান";
  } else {
    el.authModalTitle.textContent = "আড্ডায় লগইন করুন";
    el.authNameGroup.classList.add("hidden");
    el.authPasswordGroup.classList.remove("hidden");
    el.authForgotBtn.classList.remove("hidden");
    el.authPassword.setAttribute("autocomplete", "current-password");
    el.authSubmitBtn.textContent = "লগইন করুন";
  }
}

function openAuthModal(mode = "login") {
  setAuthMode(mode);
  openModal("auth-modal");
  setTimeout(() => {
    if (mode === "signup") {
      el.authName.focus();
    } else {
      el.authEmail.focus();
    }
  }, 50);
}

function openConfirmModal(message, onConfirm) {
  el.confirmModalMessage.textContent = message;
  state.confirmAction = onConfirm;
  openModal("confirm-modal");
}

function openLightbox(src) {
  if (!isSafeUrl(src)) return;
  el.lightboxImg.src = src;
  openModal("lightbox-modal");
}

/* =========================================================
   Firebase User Profile Sync
   ========================================================= */
async function syncUserProfile(user, explicitName = null) {
  if (!user) return null;
  const userRef = doc(db, "users", user.uid);
  try {
    const snap = await getDoc(userRef);
    const displayName = (
      explicitName ||
      user.displayName ||
      (snap.exists() ? snap.data().displayName : "") ||
      (user.email ? user.email.split("@")[0] : "সদস্য")
    )
      .trim()
      .slice(0, 60);

    const photoURL = user.photoURL || (snap.exists() ? snap.data().photoURL : "") || "";

    if (!snap.exists()) {
      const profile = {
        uid: user.uid,
        displayName,
        bio: "",
        photoURL,
        createdAt: serverTimestamp(),
      };
      await setDoc(userRef, profile);
      state.userProfile = { ...profile, createdAt: new Date() };
    } else {
      const existing = snap.data();
      const updates = {};
      if (explicitName && explicitName !== existing.displayName) {
        updates.displayName = displayName;
      }
      if (!existing.photoURL && photoURL) {
        updates.photoURL = photoURL;
      }
      if (Object.keys(updates).length > 0) {
        await updateDoc(userRef, { uid: user.uid, displayName, ...updates });
      }
      state.userProfile = {
        uid: user.uid,
        displayName: updates.displayName || existing.displayName || displayName,
        bio: existing.bio || "",
        photoURL: updates.photoURL || existing.photoURL || photoURL,
        createdAt: existing.createdAt,
      };
    }

    state.membersMap.set(user.uid, state.userProfile);
    if (!state.members.some((m) => m.uid === user.uid)) {
      state.members.unshift(state.userProfile);
    }
    return state.userProfile;
  } catch (error) {
    console.warn("Profile sync error:", error);
    if (error?.code === "permission-denied") {
      showFirebaseNotice(
        "Firestore রুলস সেটআপ প্রয়োজন",
        "প্রোফাইল সংরক্ষণের জন্য Firebase Console-এ firestore.rules আপডেট করুন।"
      );
    }
    return {
      uid: user.uid,
      displayName: explicitName || user.displayName || user.email?.split("@")[0] || "সদস্য",
      bio: "",
      photoURL: user.photoURL || "",
    };
  }
}

async function fetchMembers() {
  try {
    const q = query(collection(db, "users"), limit(50));
    const snap = await getDocs(q);
    state.members = snap.docs
      .map((d) => ({ uid: d.id, ...d.data() }))
      .sort((a, b) => {
        const ta = toDate(a.createdAt)?.getTime() || 0;
        const tb = toDate(b.createdAt)?.getTime() || 0;
        return tb - ta;
      });
    state.membersMap.clear();
    state.members.forEach((m) => state.membersMap.set(m.uid, m));
    renderRightMembers();
    renderStats();
    if (state.view === "members") renderMembersView();
    if (state.view === "profile") renderProfileView();
  } catch (error) {
    console.warn("Members fetch error:", error);
    el.rightMembersList.innerHTML = `<p class="muted-small">সদস্য তালিকা লোড করা যায়নি।</p>`;
  }
}

async function hydrateLikedPostsForUser(uid) {
  state.likedPostIds.clear();
  if (!uid || state.posts.length === 0) return;
  try {
    const checks = state.posts.map(async (post) => {
      const likeSnap = await getDoc(doc(db, "posts", post.id, "likes", uid));
      if (likeSnap.exists()) {
        state.likedPostIds.add(post.id);
      }
    });
    await Promise.all(checks);
    renderFeed();
    if (state.view === "profile") renderProfileView();
    if (state.view === "saved") renderSavedView();
  } catch {
    // Non-critical if rules restrict reading likes before setup
  }
}

/* =========================================================
   Posts Subscription
   ========================================================= */
function subscribeToPosts() {
  if (state.unsubscribePosts) {
    state.unsubscribePosts();
    state.unsubscribePosts = null;
  }

  const q = query(
    collection(db, "posts"),
    orderBy("createdAt", "desc"),
    limit(40)
  );

  state.unsubscribePosts = onSnapshot(
    q,
    (snapshot) => {
      state.posts = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      state.postsLoaded = true;
      state.postsError = null;
      hideFirebaseNotice();

      if (state.user) {
        // Hydrate like status for newly loaded posts only
        snapshot.docChanges().forEach((change) => {
          if (change.type === "added") {
            const postId = change.doc.id;
            getDoc(doc(db, "posts", postId, "likes", state.user.uid))
              .then((likeSnap) => {
                if (likeSnap.exists() && !state.likedPostIds.has(postId)) {
                  state.likedPostIds.add(postId);
                  updateLikeButtonUi(postId);
                }
              })
              .catch(() => {});
          }
        });
      }

      renderCategoryCounts();
      renderStats();
      renderFeed();
      if (state.view === "saved") renderSavedView();
      if (state.view === "profile") renderProfileView();
    },
    (error) => {
      console.error("Posts listener error:", error);
      state.postsLoaded = true;
      state.postsError = error;
      showFirebaseNotice(
        "ডাটাবেস কানেকশন সম্পূর্ণ হয়নি",
        getFriendlyFirebaseError(error)
      );
      renderFeed();
    }
  );
}

/* =========================================================
   Authentication Handlers
   ========================================================= */
async function handleGoogleSignIn() {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    await syncUserProfile(result.user);
    closeModal("auth-modal");
    showToast("সফলভাবে গুগল দিয়ে লগইন হয়েছে!", "success");
    fetchMembers();
  } catch (error) {
    console.error("Google sign-in error:", error);
    const msg = getFriendlyFirebaseError(error);
    el.authError.textContent = msg;
    el.authError.classList.remove("hidden");
    showToast(msg, "error");
    if (error?.code === "auth/unauthorized-domain" || error?.code === "auth/operation-not-allowed") {
      showFirebaseNotice("গুগল লগইন কনফিগারেশন প্রয়োজন", msg);
    }
  }
}

async function handleAuthFormSubmit(event) {
  event.preventDefault();
  el.authError.classList.add("hidden");
  el.authSuccess.classList.add("hidden");

  const email = el.authEmail.value.trim();
  const password = el.authPassword.value;
  const displayName = el.authName.value.trim();

  if (!email) {
    el.authError.textContent = "অনুগ্রহ করে ইমেইল ঠিকানা লিখুন।";
    el.authError.classList.remove("hidden");
    return;
  }

  el.authSubmitBtn.disabled = true;

  try {
    if (state.authMode === "reset") {
      await sendPasswordResetEmail(auth, email);
      el.authSuccess.textContent = "পাসওয়ার্ড রিসেট লিংক আপনার ইমেইলে পাঠানো হয়েছে। ইনবক্স বা স্প্যাম ফোল্ডার চেক করুন।";
      el.authSuccess.classList.remove("hidden");
    } else if (state.authMode === "signup") {
      if (displayName.length < 2) {
        throw { message: "কমপক্ষে ২ অক্ষরের একটি নাম লিখুন।" };
      }
      if (password.length < 6) {
        throw { code: "auth/weak-password" };
      }
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: displayName.slice(0, 60) });
      await syncUserProfile(cred.user, displayName.slice(0, 60));
      el.authForm.reset();
      closeModal("auth-modal");
      showToast("অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে!", "success");
      fetchMembers();
    } else {
      if (!password) {
        throw { message: "অনুগ্রহ করে পাসওয়ার্ড লিখুন।" };
      }
      const cred = await signInWithEmailAndPassword(auth, email, password);
      await syncUserProfile(cred.user);
      el.authForm.reset();
      closeModal("auth-modal");
      showToast("স্বাগতম! লগইন সফল হয়েছে।", "success");
    }
  } catch (error) {
    console.error("Auth submit error:", error);
    const msg = getFriendlyFirebaseError(error);
    el.authError.textContent = msg;
    el.authError.classList.remove("hidden");
  } finally {
    el.authSubmitBtn.disabled = false;
  }
}

async function handleSignOut() {
  try {
    await signOut(auth);
    state.likedPostIds.clear();
    showToast("সফলভাবে লগআউট হয়েছে।");
  } catch (error) {
    showToast(getFriendlyFirebaseError(error), "error");
  }
}

/* =========================================================
   Post Image Upload & CRUD
   ========================================================= */
function validateImageFile(file) {
  if (!file) return "কোনো ছবি নির্বাচিত হয়নি।";
  if (!file.type || !file.type.startsWith("image/")) {
    return "শুধুমাত্র ছবির ফাইল (JPG, PNG, WebP, GIF) আপলোড করা যাবে।";
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "ছবির আকার সর্বোচ্চ ৫ মেগাবাইট হতে পারবে।";
  }
  return null;
}

function uploadFileWithProgress(file, folder) {
  return new Promise((resolve, reject) => {
    const safeName = sanitizeFileName(file.name);
    const path = `${folder}/${state.user.uid}/${Date.now()}_${safeName}`;
    const fileRef = storageRef(storage, path);
    const task = uploadBytesResumable(fileRef, file, {
      contentType: file.type || "image/jpeg",
    });

    task.on(
      "state_changed",
      (snap) => {
        const pct = Math.round((snap.bytesTransferred / snap.totalBytes) * 100);
        if (folder === "posts") {
          el.uploadProgressWrap.classList.remove("hidden");
          el.uploadProgressBar.style.width = `${pct}%`;
          el.uploadProgressText.textContent = `ছবি আপলোড হচ্ছে... ${pct}%`;
        }
      },
      (err) => reject(err),
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve({ url, path });
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

function resetComposerImage() {
  state.selectedImageFile = null;
  el.postImageInput.value = "";
  el.composerPreviewImg.src = "";
  el.composerPreviewWrap.classList.add("hidden");
  el.uploadProgressWrap.classList.add("hidden");
  el.uploadProgressBar.style.width = "0%";
}

async function handlePublishPost(event) {
  event.preventDefault();
  if (!state.user) {
    openAuthModal("login");
    return;
  }

  const text = el.postTextInput.value.trim();
  const category = CATEGORIES.includes(el.postCategorySelect.value)
    ? el.postCategorySelect.value
    : "সাধারণ";

  if (!text && !state.selectedImageFile) {
    showToast("পোস্ট করার জন্য কিছু লিখুন অথবা একটি ছবি যোগ করুন।", "error");
    el.postTextInput.focus();
    return;
  }

  if (text.length > 1500) {
    showToast("পোস্ট সর্বোচ্চ ১৫০০ অক্ষরের হতে পারবে।", "error");
    return;
  }

  el.btnPublishPost.disabled = true;
  el.btnPublishPost.textContent = "প্রকাশ হচ্ছে...";
  state.isUploading = true;

  try {
    let imageUrl = "";
    let imagePath = "";

    if (state.selectedImageFile) {
      const uploaded = await uploadFileWithProgress(state.selectedImageFile, "posts");
      imageUrl = uploaded.url;
      imagePath = uploaded.path;
    }

    const authorName =
      state.userProfile?.displayName || state.user.displayName || "সদস্য";
    const authorPhoto =
      state.userProfile?.photoURL || state.user.photoURL || "";

    await addDoc(collection(db, "posts"), {
      authorId: state.user.uid,
      authorName,
      authorPhoto,
      text,
      category,
      imageUrl,
      imagePath,
      likeCount: 0,
      commentCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    el.postForm.reset();
    el.postCharCounter.textContent = "0/1500";
    resetComposerImage();
    showToast("আপনার পোস্ট প্রকাশিত হয়েছে!", "success");
  } catch (error) {
    console.error("Create post error:", error);
    const msg = getFriendlyFirebaseError(error);
    showToast(msg, "error");
    if (error?.code?.startsWith("storage/") || error?.code === "permission-denied") {
      showFirebaseNotice("পোস্ট বা ছবি আপলোড সমস্যা", msg);
    }
  } finally {
    el.btnPublishPost.disabled = false;
    el.btnPublishPost.textContent = "পোস্ট করুন";
    el.uploadProgressWrap.classList.add("hidden");
    state.isUploading = false;
  }
}

function openEditPostModal(post) {
  el.editPostId.value = post.id;
  el.editPostText.value = post.text || "";
  el.editPostCategory.value = CATEGORIES.includes(post.category)
    ? post.category
    : "সাধারণ";
  el.editPostError.classList.add("hidden");
  openModal("edit-post-modal");
}

async function handleSavePostEdit(event) {
  event.preventDefault();
  const postId = el.editPostId.value;
  const text = el.editPostText.value.trim();
  const category = el.editPostCategory.value;
  const existing = state.posts.find((p) => p.id === postId);

  if (!existing || !state.user || existing.authorId !== state.user.uid) return;
  if (!text && !existing.imageUrl) {
    el.editPostError.textContent = "পোস্টের লেখা খালি রাখা যাবে না।";
    el.editPostError.classList.remove("hidden");
    return;
  }

  el.btnSavePostEdit.disabled = true;
  try {
    await updateDoc(doc(db, "posts", postId), {
      text: text.slice(0, 1500),
      category,
      updatedAt: serverTimestamp(),
      edited: true,
    });
    closeModal("edit-post-modal");
    showToast("পোস্ট আপডেট করা হয়েছে।", "success");
  } catch (error) {
    el.editPostError.textContent = getFriendlyFirebaseError(error);
    el.editPostError.classList.remove("hidden");
  } finally {
    el.btnSavePostEdit.disabled = false;
  }
}

async function deletePost(post) {
  if (!state.user || post.authorId !== state.user.uid) return;
  try {
    await deleteDoc(doc(db, "posts", post.id));
    if (post.imagePath) {
      deleteObject(storageRef(storage, post.imagePath)).catch(() => {});
    }
    state.savedPostIds.delete(post.id);
    persistSavedPosts();
    showToast("পোস্টটি মুছে ফেলা হয়েছে।");
  } catch (error) {
    showToast(getFriendlyFirebaseError(error), "error");
  }
}

/* =========================================================
   Likes, Comments & Bookmarks
   ========================================================= */
function updateLikeButtonUi(postId) {
  const post = state.posts.find((p) => p.id === postId);
  if (!post) return;
  const liked = state.likedPostIds.has(postId);
  document.querySelectorAll(`[data-like-btn="${postId}"]`).forEach((btn) => {
    btn.classList.toggle("liked", liked);
    btn.setAttribute("aria-pressed", String(liked));
    const countSpan = btn.querySelector(".action-count");
    if (countSpan) countSpan.textContent = String(Math.max(0, post.likeCount || 0));
  });
}

async function toggleLike(postId) {
  if (!state.user) {
    openAuthModal("login");
    return;
  }
  const post = state.posts.find((p) => p.id === postId);
  if (!post) return;

  const isLiked = state.likedPostIds.has(postId);
  const likeDocRef = doc(db, "posts", postId, "likes", state.user.uid);
  const postDocRef = doc(db, "posts", postId);

  // Optimistic feedback
  if (isLiked) {
    state.likedPostIds.delete(postId);
    post.likeCount = Math.max(0, (post.likeCount || 0) - 1);
  } else {
    state.likedPostIds.add(postId);
    post.likeCount = (post.likeCount || 0) + 1;
  }
  updateLikeButtonUi(postId);
  renderStats();

  try {
    const batch = writeBatch(db);
    if (isLiked) {
      batch.delete(likeDocRef);
      batch.update(postDocRef, { likeCount: increment(-1) });
    } else {
      batch.set(likeDocRef, {
        uid: state.user.uid,
        createdAt: serverTimestamp(),
      });
      batch.update(postDocRef, { likeCount: increment(1) });
    }
    await batch.commit();
  } catch (error) {
    // Revert optimistic state
    if (isLiked) {
      state.likedPostIds.add(postId);
      post.likeCount = (post.likeCount || 0) + 1;
    } else {
      state.likedPostIds.delete(postId);
      post.likeCount = Math.max(0, (post.likeCount || 0) - 1);
    }
    updateLikeButtonUi(postId);
    renderStats();
    showToast(getFriendlyFirebaseError(error), "error");
  }
}

async function toggleCommentsDrawer(postId) {
  if (state.openComments.has(postId)) {
    state.openComments.delete(postId);
    renderCurrentViewPosts();
    return;
  }

  state.openComments.add(postId);
  renderCurrentViewPosts();
  await fetchComments(postId);
}

async function fetchComments(postId) {
  try {
    const q = query(
      collection(db, "posts", postId, "comments"),
      orderBy("createdAt", "asc"),
      limit(50)
    );
    const snap = await getDocs(q);
    const comments = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    state.commentsByPost.set(postId, comments);
    renderCommentsIntoCard(postId);
  } catch (error) {
    console.error("Comments fetch error:", error);
    showToast(getFriendlyFirebaseError(error), "error");
  }
}

function renderCommentsIntoCard(postId) {
  const comments = state.commentsByPost.get(postId) || [];
  const post = state.posts.find((p) => p.id === postId);
  document.querySelectorAll(`[data-comments-list="${postId}"]`).forEach((container) => {
    if (comments.length === 0) {
      container.innerHTML = `<p class="muted-small">এখনো কোনো মন্তব্য নেই। প্রথম মন্তব্যটি করুন।</p>`;
      return;
    }

    container.innerHTML = comments
      .map((c) => {
        const canDelete =
          state.user &&
          (c.authorId === state.user.uid || post?.authorId === state.user.uid);
        return `
          <div class="comment-item">
            ${formatAvatarHtml(c.authorName, c.authorPhoto, "avatar-sm")}
            <div class="comment-bubble">
              <div class="comment-head">
                <div>
                  <span class="comment-author">${escapeHtml(c.authorName || "সদস্য")}</span>
                  <span class="comment-time"> · ${escapeHtml(formatRelativeTime(c.createdAt))}</span>
                </div>
                ${
                  canDelete
                    ? `<button type="button" class="comment-delete-btn" data-delete-comment="${escapeHtml(c.id)}" data-post-id="${escapeHtml(postId)}">মুছুন</button>`
                    : ""
                }
              </div>
              <p class="comment-text">${escapeHtml(c.text)}</p>
            </div>
          </div>
        `;
      })
      .join("");
  });
}

async function handleAddComment(postId, formEl) {
  if (!state.user) {
    openAuthModal("login");
    return;
  }
  const input = formEl.querySelector(".comment-input");
  const text = input.value.trim();
  if (!text) return;

  const submitBtn = formEl.querySelector("button[type='submit']");
  submitBtn.disabled = true;

  try {
    const authorName =
      state.userProfile?.displayName || state.user.displayName || "সদস্য";
    const authorPhoto =
      state.userProfile?.photoURL || state.user.photoURL || "";

    const batch = writeBatch(db);
    const commentRef = doc(collection(db, "posts", postId, "comments"));
    batch.set(commentRef, {
      authorId: state.user.uid,
      authorName,
      authorPhoto,
      text: text.slice(0, 600),
      createdAt: serverTimestamp(),
    });
    batch.update(doc(db, "posts", postId), { commentCount: increment(1) });
    await batch.commit();

    input.value = "";
    await fetchComments(postId);
  } catch (error) {
    showToast(getFriendlyFirebaseError(error), "error");
  } finally {
    submitBtn.disabled = false;
  }
}

async function handleDeleteComment(postId, commentId) {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, "posts", postId, "comments", commentId));
    batch.update(doc(db, "posts", postId), { commentCount: increment(-1) });
    await batch.commit();
    await fetchComments(postId);
    showToast("মন্তব্যটি মুছে ফেলা হয়েছে।");
  } catch (error) {
    showToast(getFriendlyFirebaseError(error), "error");
  }
}

function toggleSavePost(postId) {
  if (state.savedPostIds.has(postId)) {
    state.savedPostIds.delete(postId);
    showToast("সংরক্ষিত তালিকা থেকে সরানো হয়েছে।");
  } else {
    state.savedPostIds.add(postId);
    showToast("পোস্টটি সংরক্ষণ করা হয়েছে।", "success");
  }
  persistSavedPosts();
  document.querySelectorAll(`[data-save-btn="${postId}"]`).forEach((btn) => {
    const isSaved = state.savedPostIds.has(postId);
    btn.classList.toggle("saved", isSaved);
    btn.setAttribute("aria-pressed", String(isSaved));
  });
  if (state.view === "saved") renderSavedView();
}

async function sharePost(postId) {
  const url = `${window.location.origin}${window.location.pathname}#post-${postId}`;
  try {
    await navigator.clipboard.writeText(url);
    showToast("পোস্টের লিংক কপি করা হয়েছে!", "success");
  } catch {
    showToast("লিংক কপি করা যায়নি।");
  }
}

/* =========================================================
   Profile Editing
   ========================================================= */
function openEditProfileModal() {
  if (!state.user) return;
  const profile = state.userProfile || {
    displayName: state.user.displayName || "",
    bio: "",
    photoURL: state.user.photoURL || "",
  };
  state.selectedAvatarFile = null;
  el.editAvatarInput.value = "";
  el.editProfileName.value = profile.displayName || "";
  el.editProfileBio.value = profile.bio || "";
  el.editAvatarPreview.innerHTML = isSafeUrl(profile.photoURL)
    ? `<img src="${escapeHtml(profile.photoURL)}" alt="প্রোফাইল ছবি" referrerpolicy="no-referrer" />`
    : escapeHtml(getInitials(profile.displayName));
  el.editProfileError.classList.add("hidden");
  openModal("edit-profile-modal");
}

async function handleSaveProfile(event) {
  event.preventDefault();
  if (!state.user) return;

  const displayName = el.editProfileName.value.trim();
  const bio = el.editProfileBio.value.trim().slice(0, 200);

  if (displayName.length < 2) {
    el.editProfileError.textContent = "নাম কমপক্ষে ২ অক্ষরের হতে হবে।";
    el.editProfileError.classList.remove("hidden");
    return;
  }

  el.btnSaveProfile.disabled = true;
  el.btnSaveProfile.textContent = "সংরক্ষণ হচ্ছে...";

  try {
    let photoURL = state.userProfile?.photoURL || state.user.photoURL || "";
    if (state.selectedAvatarFile) {
      const uploaded = await uploadFileWithProgress(state.selectedAvatarFile, "avatars");
      photoURL = uploaded.url;
    }

    await updateProfile(state.user, {
      displayName: displayName.slice(0, 60),
      photoURL: photoURL || null,
    });

    await setDoc(
      doc(db, "users", state.user.uid),
      {
        uid: state.user.uid,
        displayName: displayName.slice(0, 60),
        bio,
        photoURL,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    state.userProfile = {
      ...(state.userProfile || {}),
      uid: state.user.uid,
      displayName: displayName.slice(0, 60),
      bio,
      photoURL,
    };
    state.membersMap.set(state.user.uid, state.userProfile);

    renderAccountUI();
    renderRightMembers();
    if (state.view === "profile") renderProfileView();
    if (state.view === "members") renderMembersView();
    closeModal("edit-profile-modal");
    showToast("প্রোফাইল সফলভাবে আপডেট হয়েছে!", "success");
  } catch (error) {
    el.editProfileError.textContent = getFriendlyFirebaseError(error);
    el.editProfileError.classList.remove("hidden");
  } finally {
    el.btnSaveProfile.disabled = false;
    el.btnSaveProfile.textContent = "পরিবর্তন সংরক্ষণ করুন";
  }
}

/* =========================================================
   Rendering Functions
   ========================================================= */
function renderAccountUI() {
  if (!state.authReady) return;

  if (state.user) {
    const profile = state.userProfile || {
      displayName: state.user.displayName || "সদস্য",
      photoURL: state.user.photoURL || "",
    };
    const userPostsCount = state.posts.filter((p) => p.authorId === state.user.uid).length;

    el.headerPrimaryBtn.textContent = "নতুন পোস্ট";
    el.guestWelcomeHero.classList.add("hidden");
    el.postComposerCard.classList.remove("hidden");
    el.btnSidebarLogout.classList.remove("hidden");

    el.composerAvatar.outerHTML = formatAvatarHtml(
      profile.displayName,
      profile.photoURL,
      "avatar-md"
    ).replace('class="avatar avatar-md"', 'class="avatar avatar-md" id="composer-avatar"');
    el.composerAvatar = document.getElementById("composer-avatar");

    el.sidebarAccountCard.innerHTML = `
      <div class="account-user-row">
        ${formatAvatarHtml(profile.displayName, profile.photoURL, "avatar-md")}
        <div class="account-user-info">
          <p class="account-user-name">${escapeHtml(profile.displayName)}</p>
          <p class="account-user-meta tabular-nums">${userPostsCount}টি পোস্ট</p>
        </div>
      </div>
      <button type="button" class="btn btn-secondary btn-sm btn-block" id="btn-sidebar-profile">আমার প্রোফাইল</button>
    `;

    document.getElementById("btn-sidebar-profile")?.addEventListener("click", () => {
      navigateTo("profile", state.user.uid);
    });
  } else {
    el.headerPrimaryBtn.textContent = "লগইন করুন";
    el.guestWelcomeHero.classList.remove("hidden");
    el.postComposerCard.classList.add("hidden");
    el.btnSidebarLogout.classList.add("hidden");

    el.sidebarAccountCard.innerHTML = `
      <h2 class="account-guest-title">আড্ডায় যোগ দিন</h2>
      <p class="account-guest-text">ইমেইল বা গুগল দিয়ে লগইন করে পোস্ট, ছবি ও মন্তব্য শেয়ার করুন।</p>
      <button type="button" class="btn btn-primary btn-sm btn-block" id="btn-sidebar-login">অ্যাকাউন্ট খুলুন / লগইন</button>
    `;

    document.getElementById("btn-sidebar-login")?.addEventListener("click", () => {
      openAuthModal("login");
    });
  }
}

function renderCategoryCounts() {
  const allBtn = document.querySelector('[data-cat-count="all"]');
  if (allBtn) allBtn.textContent = String(state.posts.length);

  CATEGORIES.forEach((cat) => {
    const count = state.posts.filter((p) => (p.category || "সাধারণ") === cat).length;
    const node = document.querySelector(`[data-cat-count="${cat}"]`);
    if (node) node.textContent = String(count);
  });
}

function renderStats() {
  const totalLikes = state.posts.reduce((sum, p) => sum + Math.max(0, p.likeCount || 0), 0);
  el.statPosts.textContent = String(state.posts.length);
  el.statMembers.textContent = String(state.members.length);
  el.statLikes.textContent = String(totalLikes);
}

function renderRightMembers() {
  if (state.members.length === 0) {
    el.rightMembersList.innerHTML = `<p class="muted-small">এখনো কোনো সদস্য যুক্ত হননি।</p>`;
    return;
  }

  el.rightMembersList.innerHTML = state.members
    .slice(0, 5)
    .map((m) => {
      const postCount = state.posts.filter((p) => p.authorId === m.uid).length;
      return `
        <button type="button" class="mini-member-btn" data-open-profile="${escapeHtml(m.uid)}">
          ${formatAvatarHtml(m.displayName, m.photoURL, "avatar-sm")}
          <span class="mini-member-info">
            <span class="mini-member-name">${escapeHtml(m.displayName || "সদস্য")}</span>
            <span class="mini-member-sub tabular-nums">${postCount}টি পোস্ট</span>
          </span>
        </button>
      `;
    })
    .join("");
}

function getFilteredPosts() {
  let list = [...state.posts];

  if (state.category !== "all") {
    list = list.filter((p) => (p.category || "সাধারণ") === state.category);
  }

  const term = state.search.trim().toLowerCase();
  if (term) {
    list = list.filter((p) => {
      const text = (p.text || "").toLowerCase();
      const author = (p.authorName || "").toLowerCase();
      const cat = (p.category || "").toLowerCase();
      return text.includes(term) || author.includes(term) || cat.includes(term);
    });
  }

  if (state.sort === "popular" || state.view === "popular") {
    list.sort((a, b) => {
      const scoreA = (a.likeCount || 0) * 2 + (a.commentCount || 0);
      const scoreB = (b.likeCount || 0) * 2 + (b.commentCount || 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0);
    });
  }

  return list;
}

function renderPostCardHtml(post) {
  const member = state.membersMap.get(post.authorId);
  const authorName = member?.displayName || post.authorName || "সদস্য";
  const authorPhoto = member?.photoURL || post.authorPhoto || "";
  const isOwner = state.user && state.user.uid === post.authorId;
  const isLiked = state.likedPostIds.has(post.id);
  const isSaved = state.savedPostIds.has(post.id);
  const commentsOpen = state.openComments.has(post.id);
  const category = post.category || "সাধারণ";
  const likeCount = Math.max(0, post.likeCount || 0);
  const commentCount = Math.max(0, post.commentCount || 0);

  return `
    <article class="surface-card post-card" id="post-${escapeHtml(post.id)}">
      <div class="post-header">
        <button type="button" class="post-author-btn" data-open-profile="${escapeHtml(post.authorId)}">
          ${formatAvatarHtml(authorName, authorPhoto, "avatar-md")}
          <span class="post-author-info">
            <span class="post-author-name">${escapeHtml(authorName)}</span>
            <span class="post-meta">
              <span>${escapeHtml(category)}</span>
              <span class="meta-sep" aria-hidden="true">·</span>
              <time>${escapeHtml(formatRelativeTime(post.createdAt))}</time>
              ${post.edited ? `<span class="meta-sep" aria-hidden="true">·</span><span>সম্পাদিত</span>` : ""}
            </span>
          </span>
        </button>

        ${
          isOwner
            ? `
          <div class="post-menu-wrap">
            <button type="button" class="post-text-action" data-edit-post="${escapeHtml(post.id)}">সম্পাদনা</button>
            <button type="button" class="post-text-action danger" data-delete-post="${escapeHtml(post.id)}">মুছুন</button>
          </div>
        `
            : ""
        }
      </div>

      ${post.text ? `<div class="post-body">${escapeHtml(post.text)}</div>` : ""}

      ${
        isSafeUrl(post.imageUrl)
          ? `
        <div class="post-media" data-lightbox="${escapeHtml(post.imageUrl)}" role="button" tabindex="0" aria-label="ছবিটি বড় করে দেখুন">
          <img src="${escapeHtml(post.imageUrl)}" alt="${escapeHtml(authorName)}-এর পোস্টের ছবি" loading="lazy" referrerpolicy="no-referrer" />
        </div>
      `
          : ""
      }

      <div class="post-actions">
        <button type="button" class="action-btn ${isLiked ? "liked" : ""}" data-like-btn="${escapeHtml(post.id)}" aria-pressed="${String(isLiked)}">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
          </svg>
          <span class="action-count tabular-nums">${likeCount}</span>
        </button>

        <button type="button" class="action-btn" data-comment-toggle="${escapeHtml(post.id)}" aria-expanded="${String(commentsOpen)}">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          </svg>
          <span class="tabular-nums">${commentCount}</span>
        </button>

        <button type="button" class="action-btn" data-share-btn="${escapeHtml(post.id)}" aria-label="লিংক কপি করুন">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="18" cy="5" r="3"></circle>
            <circle cx="6" cy="12" r="3"></circle>
            <circle cx="18" cy="19" r="3"></circle>
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
          </svg>
          <span>শেয়ার</span>
        </button>

        <button type="button" class="action-btn action-spacer ${isSaved ? "saved" : ""}" data-save-btn="${escapeHtml(post.id)}" aria-pressed="${String(isSaved)}" aria-label="সংরক্ষণ করুন">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
          </svg>
        </button>
      </div>

      ${
        commentsOpen
          ? `
        <div class="comments-section">
          <form class="comment-form" data-comment-form="${escapeHtml(post.id)}">
            <label class="sr-only" for="comment-input-${escapeHtml(post.id)}">মন্তব্য লিখুন</label>
            <input
              id="comment-input-${escapeHtml(post.id)}"
              type="text"
              class="comment-input"
              maxlength="600"
              placeholder="${state.user ? "একটি মন্তব্য লিখুন..." : "মন্তব্য করতে লগইন করুন..."}"
              required
            />
            <button type="submit" class="btn btn-primary btn-sm">পাঠান</button>
          </form>
          <div class="comments-list" data-comments-list="${escapeHtml(post.id)}">
            <p class="muted-small">মন্তব্য লোড হচ্ছে...</p>
          </div>
        </div>
      `
          : ""
      }
    </article>
  `;
}

function renderFeed() {
  const hasFilter = state.category !== "all" || state.search.trim().length > 0;
  el.activeFilterBar.classList.toggle("hidden", !hasFilter);
  if (hasFilter) {
    const parts = [];
    if (state.category !== "all") parts.push(`বিষয়: ${state.category}`);
    if (state.search.trim()) parts.push(`খোঁজ: "${state.search.trim()}"`);
    el.activeFilterText.textContent = parts.join(" · ");
  }

  if (!state.postsLoaded) return;

  if (state.postsError) {
    el.postsList.innerHTML = `
      <div class="surface-card empty-state">
        <h2 class="empty-state-title">পোস্ট লোড করা যায়নি</h2>
        <p class="empty-state-desc">${escapeHtml(getFriendlyFirebaseError(state.postsError))}</p>
        <button type="button" class="btn btn-primary btn-sm" id="btn-empty-guide">ফায়ারবেস রুলস দেখুন</button>
      </div>
    `;
    document.getElementById("btn-empty-guide")?.addEventListener("click", () => openModal("guide-modal"));
    return;
  }

  const posts = getFilteredPosts();
  if (posts.length === 0) {
    el.postsList.innerHTML = `
      <div class="surface-card empty-state">
        <h2 class="empty-state-title">${hasFilter ? "কোনো মিল পাওয়া যায়নি" : "এখনো কোনো পোস্ট নেই"}</h2>
        <p class="empty-state-desc">
          ${
            hasFilter
              ? "অন্য কোনো শব্দ বা বিষয় দিয়ে খুঁজে দেখুন।"
              : state.user
                ? "প্রথম পোস্টটি লিখে আড্ডা শুরু করুন!"
                : "অ্যাকাউন্ট খুলে অথবা গুগল দিয়ে লগইন করে প্রথম পোস্টটি করুন।"
          }
        </p>
        ${
          hasFilter
            ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-empty-clear">ফিল্টার সরান</button>`
            : !state.user
              ? `<button type="button" class="btn btn-primary btn-sm" id="btn-empty-login">লগইন করুন</button>`
              : ""
        }
      </div>
    `;
    document.getElementById("btn-empty-clear")?.addEventListener("click", clearFilters);
    document.getElementById("btn-empty-login")?.addEventListener("click", () => openAuthModal("login"));
    return;
  }

  el.postsList.innerHTML = posts.map(renderPostCardHtml).join("");
  state.openComments.forEach((postId) => {
    if (state.commentsByPost.has(postId)) {
      renderCommentsIntoCard(postId);
    }
  });
}

function renderMembersView() {
  if (state.members.length === 0) {
    el.membersGrid.innerHTML = `
      <div class="surface-card empty-state" style="grid-column: 1 / -1;">
        <h2 class="empty-state-title">এখনো কোনো সদস্য নেই</h2>
        <p class="empty-state-desc">অ্যাকাউন্ট খুলে কমিউনিটির প্রথম সদস্য হন।</p>
      </div>
    `;
    return;
  }

  el.membersGrid.innerHTML = state.members
    .map((m) => {
      const postCount = state.posts.filter((p) => p.authorId === m.uid).length;
      return `
        <article class="surface-card member-card">
          ${formatAvatarHtml(m.displayName, m.photoURL, "avatar-lg")}
          <div class="member-card-body">
            <h2 class="member-card-name">${escapeHtml(m.displayName || "সদস্য")}</h2>
            <p class="member-card-bio">${escapeHtml(m.bio || "আড্ডার একজন সদস্য।")}</p>
            <div class="member-card-meta tabular-nums">${postCount}টি পোস্ট · যোগদান ${escapeHtml(formatJoinDate(m.createdAt))}</div>
            <button type="button" class="btn btn-secondary btn-sm" data-open-profile="${escapeHtml(m.uid)}">প্রোফাইল দেখুন</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderProfileView() {
  const uid = state.viewingProfileUid || state.user?.uid;
  if (!uid) {
    el.profileContainer.innerHTML = `
      <div class="surface-card empty-state">
        <h2 class="empty-state-title">আপনার প্রোফাইল দেখতে লগইন করুন</h2>
        <p class="empty-state-desc">নিজের পোস্ট, পরিচিতি ও ছবি পরিচালনা করতে ইমেইল বা গুগল দিয়ে লগইন করুন।</p>
        <button type="button" class="btn btn-primary btn-sm" id="btn-profile-login">লগইন করুন</button>
      </div>
    `;
    document.getElementById("btn-profile-login")?.addEventListener("click", () => openAuthModal("login"));
    return;
  }

  const isOwn = state.user && state.user.uid === uid;
  const profile =
    (isOwn ? state.userProfile : state.membersMap.get(uid)) ||
    state.members.find((m) => m.uid === uid) || {
      uid,
      displayName: isOwn ? state.user.displayName || "সদস্য" : "সদস্য",
      bio: "",
      photoURL: isOwn ? state.user.photoURL || "" : "",
    };

  const userPosts = state.posts.filter((p) => p.authorId === uid);
  const totalLikes = userPosts.reduce((sum, p) => sum + Math.max(0, p.likeCount || 0), 0);

  el.profileContainer.innerHTML = `
    <div class="surface-card profile-header-card">
      <div class="profile-top">
        ${formatAvatarHtml(profile.displayName, profile.photoURL, "avatar-xl")}
        <div class="profile-identity">
          <h1 class="profile-name">${escapeHtml(profile.displayName || "সদস্য")}</h1>
          <p class="profile-bio">${escapeHtml(profile.bio || "এখনো কোনো পরিচিতি যোগ করা হয়নি।")}</p>
          <div class="profile-meta-line tabular-nums">
            <span>${userPosts.length}টি পোস্ট</span>
            <span aria-hidden="true">·</span>
            <span>${totalLikes}টি লাইক</span>
            <span aria-hidden="true">·</span>
            <span>যোগদান ${escapeHtml(formatJoinDate(profile.createdAt))}</span>
          </div>
        </div>
        ${
          isOwn
            ? `<button type="button" class="btn btn-secondary btn-sm" id="btn-edit-profile">প্রোফাইল সম্পাদনা</button>`
            : `<button type="button" class="btn btn-secondary btn-sm" data-nav="members">সব সদস্য</button>`
        }
      </div>
    </div>

    <h2 class="profile-posts-heading">${isOwn ? "আপনার পোস্টসমূহ" : `${escapeHtml(profile.displayName)}-এর পোস্টসমূহ`}</h2>
    <div class="posts-list" style="margin-top: 10px;">
      ${
        userPosts.length > 0
          ? userPosts.map(renderPostCardHtml).join("")
          : `<div class="surface-card empty-state"><h3 class="empty-state-title">এখনো কোনো পোস্ট নেই</h3><p class="empty-state-desc">এই প্রোফাইলে এখনো কোনো পোস্ট প্রকাশিত হয়নি।</p></div>`
      }
    </div>
  `;

  document.getElementById("btn-edit-profile")?.addEventListener("click", openEditProfileModal);
  state.openComments.forEach((postId) => {
    if (state.commentsByPost.has(postId)) renderCommentsIntoCard(postId);
  });
}

function renderSavedView() {
  const saved = state.posts.filter((p) => state.savedPostIds.has(p.id));
  if (saved.length === 0) {
    el.savedPostsList.innerHTML = `
      <div class="surface-card empty-state">
        <h2 class="empty-state-title">কোনো সংরক্ষিত পোস্ট নেই</h2>
        <p class="empty-state-desc">যেকোনো পোস্টের বুকমার্ক আইকনে ক্লিক করলে এখানে জমা থাকবে।</p>
        <button type="button" class="btn btn-secondary btn-sm" data-nav="feed">ফিডে ফিরে যান</button>
      </div>
    `;
    return;
  }
  el.savedPostsList.innerHTML = saved.map(renderPostCardHtml).join("");
  state.openComments.forEach((postId) => {
    if (state.commentsByPost.has(postId)) renderCommentsIntoCard(postId);
  });
}

function renderCurrentViewPosts() {
  if (state.view === "feed" || state.view === "popular") renderFeed();
  if (state.view === "profile") renderProfileView();
  if (state.view === "saved") renderSavedView();
}

/* =========================================================
   Navigation & Filters
   ========================================================= */
function clearFilters() {
  state.category = "all";
  state.search = "";
  el.feedSearchInput.value = "";
  syncCategoryActiveUi();
  renderFeed();
}

function syncCategoryActiveUi() {
  document.querySelectorAll("[data-category]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.category === state.category);
  });
}

function syncSortActiveUi() {
  document.querySelectorAll("[data-sort]").forEach((btn) => {
    const active = btn.dataset.sort === state.sort;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });
}

function navigateTo(view, profileUid = null) {
  state.view = view;
  if (view === "profile") {
    state.viewingProfileUid = profileUid || state.user?.uid || null;
  }

  if (view === "popular") {
    state.sort = "popular";
    syncSortActiveUi();
  } else if (view === "feed") {
    state.sort = "latest";
    syncSortActiveUi();
  }

  const showFeed = view === "feed" || view === "popular";
  el.viewFeed.classList.toggle("hidden", !showFeed);
  el.viewMembers.classList.toggle("hidden", view !== "members");
  el.viewProfile.classList.toggle("hidden", view !== "profile");
  el.viewSaved.classList.toggle("hidden", view !== "saved");

  document.querySelectorAll("[data-nav]").forEach((node) => {
    const target = node.dataset.nav;
    node.classList.toggle("active", target === view);
  });

  if (showFeed) renderFeed();
  if (view === "members") {
    fetchMembers();
    renderMembersView();
  }
  if (view === "profile") renderProfileView();
  if (view === "saved") renderSavedView();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* =========================================================
   Event Listeners
   ========================================================= */
function bindEvents() {
  // Navigation delegation
  document.addEventListener("click", (event) => {
    const navEl = event.target.closest("[data-nav]");
    if (navEl) {
      event.preventDefault();
      navigateTo(navEl.dataset.nav);
      return;
    }

    const profileEl = event.target.closest("[data-open-profile]");
    if (profileEl) {
      navigateTo("profile", profileEl.dataset.openProfile);
      return;
    }

    const catEl = event.target.closest("[data-category]");
    if (catEl) {
      state.category = catEl.dataset.category;
      syncCategoryActiveUi();
      if (state.view !== "feed" && state.view !== "popular") {
        navigateTo("feed");
      } else {
        renderFeed();
      }
      return;
    }

    const sortEl = event.target.closest("[data-sort]");
    if (sortEl) {
      state.sort = sortEl.dataset.sort;
      syncSortActiveUi();
      renderFeed();
      return;
    }

    const closeBtn = event.target.closest("[data-close-modal]");
    if (closeBtn) {
      closeModal(closeBtn.dataset.closeModal);
      return;
    }

    const likeBtn = event.target.closest("[data-like-btn]");
    if (likeBtn) {
      toggleLike(likeBtn.dataset.likeBtn);
      return;
    }

    const commentBtn = event.target.closest("[data-comment-toggle]");
    if (commentBtn) {
      toggleCommentsDrawer(commentBtn.dataset.commentToggle);
      return;
    }

    const delCommentBtn = event.target.closest("[data-delete-comment]");
    if (delCommentBtn) {
      const commentId = delCommentBtn.dataset.deleteComment;
      const postId = delCommentBtn.dataset.postId;
      openConfirmModal("এই মন্তব্যটি মুছে ফেলতে চান?", () =>
        handleDeleteComment(postId, commentId)
      );
      return;
    }

    const shareBtn = event.target.closest("[data-share-btn]");
    if (shareBtn) {
      sharePost(shareBtn.dataset.shareBtn);
      return;
    }

    const saveBtn = event.target.closest("[data-save-btn]");
    if (saveBtn) {
      toggleSavePost(saveBtn.dataset.saveBtn);
      return;
    }

    const editPostBtn = event.target.closest("[data-edit-post]");
    if (editPostBtn) {
      const post = state.posts.find((p) => p.id === editPostBtn.dataset.editPost);
      if (post) openEditPostModal(post);
      return;
    }

    const delPostBtn = event.target.closest("[data-delete-post]");
    if (delPostBtn) {
      const post = state.posts.find((p) => p.id === delPostBtn.dataset.deletePost);
      if (post) {
        openConfirmModal("আপনি কি নিশ্চিত যে এই পোস্টটি মুছে ফেলতে চান?", () =>
          deletePost(post)
        );
      }
      return;
    }

    const lightboxTrigger = event.target.closest("[data-lightbox]");
    if (lightboxTrigger) {
      openLightbox(lightboxTrigger.dataset.lightbox);
      return;
    }

    const copyBtn = event.target.closest("[data-copy-target]");
    if (copyBtn) {
      const target = document.getElementById(copyBtn.dataset.copyTarget);
      if (target) {
        navigator.clipboard
          .writeText(target.innerText)
          .then(() => showToast("রুলস কপি করা হয়েছে!", "success"))
          .catch(() => showToast("কপি করা যায়নি, ম্যানুয়ালি সিলেক্ট করে কপি করুন।", "error"));
      }
      return;
    }

    const authTab = event.target.closest(".auth-tab");
    if (authTab) {
      setAuthMode(authTab.dataset.authMode);
      return;
    }

    // Click backdrop to close modal
    if (event.target.classList.contains("modal-backdrop")) {
      closeModal(event.target.id);
    }
  });

  // Keyboard support (Escape closes modals; Enter opens lightbox)
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      document.querySelectorAll(".modal-backdrop:not(.hidden)").forEach((m) => {
        closeModal(m.id);
      });
    } else if (event.key === "Enter" && event.target?.dataset?.lightbox) {
      openLightbox(event.target.dataset.lightbox);
    }
  });

  // Comment submit delegation
  document.addEventListener("submit", (event) => {
    const commentForm = event.target.closest("[data-comment-form]");
    if (commentForm) {
      event.preventDefault();
      handleAddComment(commentForm.dataset.commentForm, commentForm);
    }
  });

  // Header & Hero actions
  el.headerPrimaryBtn.addEventListener("click", () => {
    if (state.user) {
      navigateTo("feed");
      setTimeout(() => el.postTextInput.focus(), 100);
    } else {
      openAuthModal("login");
    }
  });

  el.mobileCreateBtn.addEventListener("click", () => {
    if (state.user) {
      navigateTo("feed");
      setTimeout(() => el.postTextInput.focus(), 100);
    } else {
      openAuthModal("login");
    }
  });

  el.heroSignupBtn.addEventListener("click", () => openAuthModal("signup"));
  el.heroGoogleBtn.addEventListener("click", handleGoogleSignIn);
  el.authGoogleBtn.addEventListener("click", handleGoogleSignIn);
  el.authForm.addEventListener("submit", handleAuthFormSubmit);
  el.authForgotBtn.addEventListener("click", () => setAuthMode("reset"));
  el.btnSidebarLogout.addEventListener("click", handleSignOut);

  // Post composer
  el.postTextInput.addEventListener("input", () => {
    el.postCharCounter.textContent = `${el.postTextInput.value.length}/1500`;
  });

  el.postImageInput.addEventListener("change", () => {
    const file = el.postImageInput.files?.[0];
    if (!file) return;
    const error = validateImageFile(file);
    if (error) {
      showToast(error, "error");
      resetComposerImage();
      return;
    }
    state.selectedImageFile = file;
    const reader = new FileReader();
    reader.onload = () => {
      el.composerPreviewImg.src = String(reader.result || "");
      el.composerPreviewWrap.classList.remove("hidden");
    };
    reader.readAsDataURL(file);
  });

  el.btnRemoveImage.addEventListener("click", resetComposerImage);
  el.postForm.addEventListener("submit", handlePublishPost);

  // Edit post & profile
  el.editPostForm.addEventListener("submit", handleSavePostEdit);
  el.editProfileForm.addEventListener("submit", handleSaveProfile);

  el.editAvatarInput.addEventListener("change", () => {
    const file = el.editAvatarInput.files?.[0];
    if (!file) return;
    const error = validateImageFile(file);
    if (error) {
      el.editProfileError.textContent = error;
      el.editProfileError.classList.remove("hidden");
      return;
    }
    state.selectedAvatarFile = file;
    el.editProfileError.classList.add("hidden");
    const reader = new FileReader();
    reader.onload = () => {
      el.editAvatarPreview.innerHTML = `<img src="${escapeHtml(String(reader.result || ""))}" alt="নতুন প্রোফাইল ছবি" />`;
    };
    reader.readAsDataURL(file);
  });

  // Search & filter
  el.feedSearchInput.addEventListener("input", () => {
    state.search = el.feedSearchInput.value;
    renderFeed();
  });
  el.btnClearFilter.addEventListener("click", clearFilters);

  // Confirm modal
  el.confirmModalAction.addEventListener("click", async () => {
    const action = state.confirmAction;
    state.confirmAction = null;
    closeModal("confirm-modal");
    if (typeof action === "function") await action();
  });

  // Theme toggle
  el.btnThemeToggle.addEventListener("click", () => {
    const next = document.documentElement.classList.contains("dark") ? "light" : "dark";
    applyTheme(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage error
    }
  });

  // Guide modal & notice banner
  el.btnOpenGuide.addEventListener("click", () => openModal("guide-modal"));
  el.btnNoticeGuide.addEventListener("click", () => openModal("guide-modal"));
  el.btnDismissNotice.addEventListener("click", hideFirebaseNotice);
}

/* =========================================================
   App Initialization
   ========================================================= */
function init() {
  initTheme();
  persistSavedPosts();
  bindEvents();

  onAuthStateChanged(auth, async (user) => {
    state.user = user;
    state.authReady = true;

    if (user) {
      await syncUserProfile(user);
      renderAccountUI();
      hydrateLikedPostsForUser(user.uid);
    } else {
      state.userProfile = null;
      state.likedPostIds.clear();
      renderAccountUI();
    }

    renderCurrentViewPosts();
  });

  subscribeToPosts();
  fetchMembers();

  // Check initial hash route
  const hash = window.location.hash.replace(/^#/, "");
  if (hash === "popular" || hash === "members" || hash === "profile" || hash === "saved") {
    navigateTo(hash);
  }
}

init();
