// ======================================
// BELLA SEVEN - RESET PASSWORD
// ======================================

const form = document.getElementById("resetForm");

const password = document.getElementById("password");
const confirmPassword = document.getElementById("confirmPassword");

const strength = document.getElementById("strength");

// Email Forgot Password page se aayi thi
const email = localStorage.getItem("resetEmail");

// Direct access protection
if (!email) {
  alert("Please verify OTP first.");
  window.location.href = "forgot-password.html";
}

// ============================
// PASSWORD STRENGTH
// ============================

password.addEventListener("input", () => {
  const value = password.value;

  if (value.length < 6) {
    strength.innerHTML = "🔴 Weak Password";
    strength.style.color = "#ff4d4d";
  } else if (value.length < 10) {
    strength.innerHTML = "🟡 Medium Password";
    strength.style.color = "#f6dc85";
  } else {
    strength.innerHTML = "🟢 Strong Password";
    strength.style.color = "#5cff7d";
  }
});

// ============================
// RESET PASSWORD
// ============================

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  if (password.value !== confirmPassword.value) {
    alert("Passwords do not match");
    return;
  }

  try {

    const res = await fetch("/api/auth/reset-password", {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        email: email,
        password: password.value,
      }),
    });

    const data = await res.json();

    // Sirf error par alert
    if (!data.success) {
      alert(data.message || "Unable to update password.");
      return;
    }

    // Success → OTP process complete
    localStorage.removeItem("resetEmail");

    // Direct login page
    window.location.href = "login.html";

  } catch (err) {

    console.error("RESET PASSWORD ERROR:", err);

    alert("Something went wrong. Please try again.");

  }
});