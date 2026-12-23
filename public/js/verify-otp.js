// ================================
// BELLA SEVEN - VERIFY OTP
// ================================

const inputs = document.querySelectorAll(".otp-input");
const verifyBtn = document.getElementById("verifyBtn");
const resendBtn = document.getElementById("resendBtn");
const countdown = document.getElementById("countdown");
const emailText = document.getElementById("userEmail");

// Email LocalStorage se lo
const email = localStorage.getItem("resetEmail");

if (email) {
  emailText.textContent = email;
}

// ================================
// OTP AUTO NEXT
// ================================

inputs.forEach((input, index) => {

  input.addEventListener("input", () => {

    input.value = input.value.replace(/[^0-9]/g, "");

    if (input.value && index < inputs.length - 1) {
      inputs[index + 1].focus();
    }

  });

});

// ================================
// BACKSPACE
// ================================

inputs.forEach((input, index) => {

  input.addEventListener("keydown", (e) => {

    if (
      e.key === "Backspace" &&
      input.value === "" &&
      index > 0
    ) {
      inputs[index - 1].focus();
    }

  });

});

// ================================
// VERIFY OTP
// ================================

verifyBtn.addEventListener("click", async () => {

  let otp = "";

  inputs.forEach((input) => {
    otp += input.value;
  });

  if (otp.length !== 6) {
    alert("Please enter complete OTP");
    return;
  }

  try {

    const res = await fetch("/api/auth/verify-otp", {

      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        email,
        otp,
      }),

    });

    const data = await res.json();

    // Sirf error par alert
    if (!data.success) {
      alert(data.message || "OTP verification failed.");
      return;
    }

    // Success → directly reset password page
    window.location.href = "reset-password.html";

  } catch (err) {

    console.error("VERIFY OTP ERROR:", err);

    alert("Something went wrong. Please try again.");

  }

});

// ================================
// TIMER
// ================================

let time = 30;

const timer = setInterval(() => {

  time--;

  countdown.textContent = time;

  if (time <= 0) {

    clearInterval(timer);

    resendBtn.disabled = false;

    countdown.textContent = "0";

  }

}, 1000);

// ================================
// RESEND OTP
// ================================

resendBtn.addEventListener("click", async () => {

  resendBtn.disabled = true;

  try {

    const res = await fetch("/api/auth/forgot-password", {

      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        email,
      }),

    });

    const data = await res.json();

    // Error par hi alert
    if (!data.success) {

      alert(data.message || "Unable to resend OTP.");

      resendBtn.disabled = false;

      return;

    }

    // Success → koi alert nahi
    let seconds = 30;

    countdown.textContent = seconds;

    const timer2 = setInterval(() => {

      seconds--;

      countdown.textContent = seconds;

      if (seconds <= 0) {

        clearInterval(timer2);

        resendBtn.disabled = false;

      }

    }, 1000);

  } catch (err) {

    console.error("RESEND OTP ERROR:", err);

    alert("Unable to resend OTP. Please try again.");

    resendBtn.disabled = false;

  }

});   