/**
 * ISAPROMORD OS — Acceso al panel
 * Solo se entra con una sesión real de Supabase Auth (correo y contraseña,
 * enlace mágico o Google) de un correo registrado en public.isapromo_admins.
 * La sesión queda guardada en el navegador, así que no hace falta entrar cada vez.
 */

import { getSupabaseClient } from './sync.js';
import { showToast } from './ui.js';

let onUnlockedCallback = null;
let unlocked = false;

// Los enlaces del correo (acceso directo o contraseña nueva) traen la sesión en el "#".
// Se lee y se borra aquí, antes de que el router del panel cambie la dirección.
const linkParams = new URLSearchParams(window.location.hash.slice(1));
const cameFromEmailLink = linkParams.has("access_token") || linkParams.has("error_description");
if (cameFromEmailLink) {
  history.replaceState(null, "", window.location.pathname + window.location.search);
}
// Con un enlace de recuperación, el panel no abre hasta guardar la contraseña nueva
let recoveringPassword = linkParams.get("type") === "recovery" && linkParams.has("access_token");

// Mientras el acceso está bloqueado, el resto de la página no recibe foco ni lectores de pantalla
function setPageBehindLockInert(isInert) {
  const modal = document.getElementById("authLockModal");
  Array.from(document.body.children).forEach(el => {
    if (el !== modal && el.tagName !== "SCRIPT") el.inert = isInert;
  });
}

function showLockModal() {
  const modal = document.getElementById("authLockModal");
  if (modal) {
    modal.classList.remove("hidden");
    modal.classList.add("flex");
  }
  setPageBehindLockInert(true);
  const sidebar = document.getElementById("stitchSidebar");
  if (sidebar) sidebar.classList.add("!hidden");
  const mobileNav = document.getElementById("mobileBottomNav");
  if (mobileNav) mobileNav.classList.add("!hidden");
  const emailInput = document.getElementById("authEmailInput");
  if (emailInput) setTimeout(() => emailInput.focus(), 100);
}

function showAuthMessage(message, isError) {
  const msg = document.getElementById("authEmailError");
  if (msg) {
    msg.textContent = message;
    msg.classList.remove("hidden");
    msg.classList.toggle("text-rose-400", isError);
    msg.classList.toggle("text-emerald-400", !isError);
  }
}

function showAuthError(message) {
  showAuthMessage(message, true);
}

function showNewPasswordForm(show) {
  document.getElementById("authSectionEmail")?.classList.toggle("hidden", show);
  document.getElementById("authNewPasswordForm")?.classList.toggle("hidden", !show);
  if (show) setTimeout(() => document.getElementById("authNewPasswordInput")?.focus(), 150);
}

// Desbloquea solo si la sesión pertenece a un administrador registrado
async function unlockIfAdmin(session) {
  if (unlocked || recoveringPassword || !session || !session.user) return false;
  const sb = getSupabaseClient();
  const { data: isAdmin, error } = await sb.rpc("is_isapromo_admin");
  if (error || isAdmin !== true) {
    await sb.auth.signOut().catch(() => {});
    showAuthError("Este correo no tiene acceso al panel.");
    showLockModal();
    return false;
  }
  unlocked = true;
  unlockDashboardModal();
  if (onUnlockedCallback) onUnlockedCallback(session);
  return true;
}

export async function initAuth(onUnlocked) {
  onUnlockedCallback = onUnlocked || null;
  showLockModal();

  const sb = getSupabaseClient();
  if (!sb || !sb.auth) {
    showAuthError("No se pudo conectar con el servidor de acceso. Revisa tu conexión y recarga la página.");
    return;
  }

  // Tras volver de Google o del enlace mágico, Supabase emite SIGNED_IN
  sb.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_IN" && session) {
      unlockIfAdmin(session).then((ok) => {
        if (ok) showToast(`✓ Sesión iniciada: ${session.user.email}`, "success");
      });
    }
  });

  if (cameFromEmailLink) {
    const { error } = linkParams.has("access_token")
      ? await sb.auth.setSession({
          access_token: linkParams.get("access_token"),
          refresh_token: linkParams.get("refresh_token") || ""
        })
      : { error: true };
    if (error) {
      recoveringPassword = false;
      showAuthError("Ese enlace ya venció o ya se usó. Pide uno nuevo.");
      return;
    }
    if (recoveringPassword) {
      showNewPasswordForm(true);
      return;
    }
  }

  try {
    const { data: { session } } = await sb.auth.getSession();
    if (session) await unlockIfAdmin(session);
  } catch (err) {
    console.warn("Supabase Auth session check notice:", err);
  }
}

export function unlockDashboardModal() {
  const modal = document.getElementById("authLockModal");
  if (modal) {
    modal.classList.add("hidden");
    modal.classList.remove("flex");
  }
  setPageBehindLockInert(false);

  const sidebar = document.getElementById("stitchSidebar");
  if (sidebar) sidebar.classList.remove("!hidden");
  const mobileNav = document.getElementById("mobileBottomNav");
  if (mobileNav) mobileNav.classList.remove("!hidden");
}

// ==========================================
// EMAIL & PASSWORD LOGIN (SUPABASE)
// ==========================================
export async function handleEmailPasswordLogin(e) {
  if (e) e.preventDefault();
  const emailInput = document.getElementById("authEmailInput");
  const passInput = document.getElementById("authPasswordInput");
  const errorMsg = document.getElementById("authEmailError");
  const btn = document.getElementById("authEmailSubmitBtn");

  if (!emailInput || !passInput) return;
  const email = emailInput.value.trim();
  const password = passInput.value;

  if (!email || !password) {
    showAuthError("Por favor ingresa tu correo y contraseña.");
    return;
  }

  const sb = getSupabaseClient();
  if (!sb || !sb.auth) {
    showAuthError("No se pudo conectar con el servidor de acceso.");
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<span class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span> <span>Verificando...</span>`;
  }
  if (errorMsg) errorMsg.classList.add("hidden");

  try {
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) {
      showAuthError("Correo o contraseña incorrectos.");
    } else if (data?.session) {
      passInput.value = "";
      if (await unlockIfAdmin(data.session)) {
        showToast(`✓ Bienvenido, ${data.user.email}`, "success");
      }
    }
  } catch (err) {
    showAuthError("Error de conexión. Inténtalo de nuevo.");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "Iniciar Sesión";
    }
  }
}

// ==========================================
// GOOGLE OAUTH LOGIN
// ==========================================
export async function handleGoogleLogin() {
  const sb = getSupabaseClient();
  if (!sb || !sb.auth) {
    showAuthError("No se pudo conectar con el servidor de acceso.");
    return;
  }

  try {
    const { error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin + window.location.pathname
      }
    });
    if (error) {
      showAuthError(`Google no está disponible: ${error.message}. Usa tu correo y contraseña.`);
    }
  } catch (err) {
    showAuthError("Error al conectar con Google. Usa tu correo y contraseña.");
  }
}

// ==========================================
// MAGIC LINK LOGIN (SIN CONTRASEÑA)
// ==========================================
export async function handleMagicLinkLogin() {
  const emailInput = document.getElementById("authEmailInput");
  const email = emailInput ? emailInput.value.trim() : "";
  if (!email) {
    showAuthError("Escribe tu correo arriba para enviarte el enlace de acceso.");
    return;
  }

  const sb = getSupabaseClient();
  if (!sb || !sb.auth) {
    showAuthError("No se pudo conectar con el servidor de acceso.");
    return;
  }

  try {
    // shouldCreateUser: false evita que cualquier correo cree una cuenta nueva
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: window.location.origin + window.location.pathname
      }
    });
    if (error) {
      showAuthError("No se pudo enviar el enlace a ese correo.");
    } else {
      showToast(`📩 Enlace enviado a ${email}. Revisa tu bandeja o spam.`, "success");
    }
  } catch (err) {
    showAuthError("Error al enviar el enlace: " + err.message);
  }
}

// ==========================================
// CONTRASEÑA OLVIDADA
// ==========================================
export async function handleForgotPassword() {
  const email = document.getElementById("authEmailInput")?.value.trim();
  if (!email) {
    showAuthError("Escribe tu correo arriba y vuelve a tocar el enlace.");
    return;
  }
  const sb = getSupabaseClient();
  if (!sb || !sb.auth) {
    showAuthError("No se pudo conectar con el servidor de acceso.");
    return;
  }
  const { error } = await sb.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + window.location.pathname
  });
  if (error) {
    showAuthError(error.status === 429
      ? "Ya pediste varios correos. Espera una hora e inténtalo de nuevo."
      : "No se pudo enviar el correo. Revisa la dirección e inténtalo de nuevo.");
  } else {
    showAuthMessage("Si ese correo tiene acceso, te llegará un enlace para crear una contraseña nueva. Revisa también Spam.", false);
  }
}

export async function handleNewPassword(e) {
  e.preventDefault();
  const input = document.getElementById("authNewPasswordInput");
  const errorMsg = document.getElementById("authNewPasswordError");
  const btn = document.getElementById("authNewPasswordBtn");
  const sb = getSupabaseClient();
  errorMsg.classList.add("hidden");
  btn.disabled = true;
  const { error } = await sb.auth.updateUser({ password: input.value });
  btn.disabled = false;
  if (error) {
    errorMsg.textContent = error.code === "same_password"
      ? "Esa es tu contraseña actual. Escribe una distinta."
      : error.code === "weak_password"
        ? "Esa contraseña es muy fácil. Usa una más larga."
        : "No se pudo guardar. Pide un enlace nuevo e inténtalo otra vez.";
    errorMsg.classList.remove("hidden");
    return;
  }
  input.value = "";
  recoveringPassword = false;
  showNewPasswordForm(false);
  const { data: { session } } = await sb.auth.getSession();
  if (await unlockIfAdmin(session)) showToast("✓ Contraseña nueva guardada", "success");
}

export function lockDashboard() {
  unlocked = false;
  const sb = getSupabaseClient();
  if (sb?.auth) {
    sb.auth.signOut().catch(() => {});
  }
  showLockModal();
}
