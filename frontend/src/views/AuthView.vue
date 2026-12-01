<template>
  <div
    data-developer-id="Oultra29"
    class="auth-container min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-gradient-to-br from-teal-700 via-cyan-600 to-sky-600"
  >
    <!-- Pendar Cahaya Segar Air & Matahari -->
    <div
      class="absolute -top-32 -left-32 w-96 h-96 bg-cyan-200/30 rounded-full blur-3xl pointer-events-none"
    ></div>
    <div
      class="absolute -bottom-32 -right-32 w-96 h-96 bg-amber-200/25 rounded-full blur-3xl pointer-events-none"
    ></div>

    <!-- Dekorasi Gelombang Air -->
    <svg
      class="absolute bottom-0 inset-x-0 w-full h-40 opacity-20 pointer-events-none"
      viewBox="0 0 1200 120"
      preserveAspectRatio="none"
    >
      <path
        d="M0,40 C240,110 480,-20 720,50 C960,120 1100,20 1200,45 L1200,120 L0,120 Z"
        fill="#FFFFFF"
      />
    </svg>

    <!-- Frosted Aqua Glass Card Login -->
    <div
      class="w-full max-w-md p-8 rounded-3xl bg-white/95 backdrop-blur-2xl shadow-[0_24px_60px_rgba(13,148,136,0.28)] border border-white/80 relative z-10 text-teal-950"
    >
      <!-- Garis Aksen Atas -->
      <div
        class="h-1.5 w-24 mx-auto rounded-full bg-gradient-to-r from-teal-600 via-cyan-500 to-amber-400 mb-6"
      ></div>

      <!-- Header / Logo Title -->
      <div class="text-center mb-7">
        <div
          class="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-50 to-cyan-100 border border-cyan-200 mb-4 shadow-xs p-2"
        >
          <img
            src="/kabkarimun.png"
            alt="Logo Kabupaten Karimun"
            class="w-11 h-auto object-contain"
          />
        </div>
        <h1
          class="text-2xl font-extrabold bg-gradient-to-r from-teal-800 via-cyan-700 to-sky-700 bg-clip-text text-transparent tracking-tight"
        >
          SIPeKaK &bull; Bidang SDA
        </h1>
        <p class="text-xs text-teal-700/85 font-semibold mt-1">
          Dinas Pekerjaan Umum dan Penataan Ruang Kabupaten Karimun
        </p>
      </div>

      <!-- Alert Info / Sukses -->
      <div
        v-if="infoMessage"
        class="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex justify-between items-center shadow-xs"
      >
        <span>{{ infoMessage }}</span>
        <button
          @click="infoMessage = ''"
          class="font-bold text-emerald-900 cursor-pointer ml-2"
        >
          &times;
        </button>
      </div>

      <!-- Alert Error -->
      <div
        v-if="errorMessage"
        class="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex justify-between items-center shadow-xs"
      >
        <span>{{ errorMessage }}</span>
        <button
          @click="errorMessage = ''"
          class="font-bold text-rose-800 hover:text-rose-950 cursor-pointer ml-2"
        >
          &times;
        </button>
      </div>

      <!-- MODE 1: FORM LOGIN NIP & PASSWORD -->
      <form v-if="mode === 'login'" @submit.prevent="handleSubmit" class="space-y-5">
        <div>
          <label
            class="block text-xs font-extrabold uppercase tracking-wider text-teal-900 mb-2"
            >NIP / Username</label
          >
          <input
            v-model="form.nip"
            type="text"
            required
            placeholder="Masukkan NIP atau Username..."
            class="w-full px-4 py-3 rounded-xl bg-cyan-50/50 border border-cyan-200 text-teal-950 placeholder-teal-600/50 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 text-sm font-semibold transition-all"
          />
        </div>

        <div>
          <label
            class="block text-xs font-extrabold uppercase tracking-wider text-teal-900 mb-2"
            >Kata Sandi (Password)</label
          >
          <input
            v-model="form.password"
            type="password"
            required
            placeholder="••••••••"
            class="w-full px-4 py-3 rounded-xl bg-cyan-50/50 border border-cyan-200 text-teal-950 placeholder-teal-600/50 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 text-sm font-semibold transition-all"
          />
        </div>

        <button
          type="submit"
          :disabled="loading"
          class="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-teal-600 via-cyan-600 to-sky-600 hover:from-teal-500 hover:to-sky-500 text-white font-extrabold text-sm shadow-lg shadow-teal-600/25 transition-all transform active:scale-[0.98] disabled:opacity-50 cursor-pointer tracking-wide"
        >
          <span v-if="loading">Memproses Login...</span>
          <span v-else>Masuk ke Sistem</span>
        </button>

        <div class="pt-3 border-t border-cyan-100 text-center">
          <button
            type="button"
            @click="switchToActivate"
            class="text-xs font-extrabold text-cyan-700 hover:text-teal-900 hover:underline cursor-pointer"
          >
            Aktivasi Akun SDA Squad / Lupa Kata Sandi?
          </button>
        </div>
      </form>

      <!-- MODE 2: VERIFIKASI OTP LOGIN (MFA 2 LANGKAH) -->
      <form v-else-if="mode === 'mfa'" @submit.prevent="handleVerifyOtp" class="space-y-5">
        <div class="p-3.5 rounded-xl bg-teal-50/90 border border-teal-200 text-xs text-teal-900 font-semibold">
          Verifikasi Identitas 2 Langkah aktif. Kode OTP 6 digit telah dikirimkan ke <span class="font-extrabold text-teal-950">{{ mfaDestination }}</span> (berlaku 5 menit).
        </div>

        <div>
          <label
            class="block text-xs font-extrabold uppercase tracking-wider text-teal-900 mb-2"
            >Kode Verifikasi OTP (6 Digit)</label
          >
          <input
            v-model="otpCode"
            type="text"
            inputmode="numeric"
            maxlength="6"
            required
            placeholder="000000"
            class="w-full px-4 py-3.5 rounded-xl bg-cyan-50/50 border border-cyan-300 text-teal-950 text-center tracking-[0.5em] text-xl font-extrabold placeholder-teal-600/40 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 transition-all"
          />
        </div>

        <button
          type="submit"
          :disabled="loading"
          class="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-teal-600 via-cyan-600 to-sky-600 hover:from-teal-500 hover:to-sky-500 text-white font-extrabold text-sm shadow-lg shadow-teal-600/25 transition-all transform active:scale-[0.98] disabled:opacity-50 cursor-pointer tracking-wide"
        >
          <span v-if="loading">Memverifikasi Kode OTP...</span>
          <span v-else>Verifikasi &amp; Lanjutkan</span>
        </button>

        <button
          type="button"
          @click="resetToLogin"
          class="w-full py-2 text-xs font-bold text-teal-700 hover:text-teal-950 cursor-pointer"
        >
          &larr; Kembali ke Halaman Login NIP
        </button>
      </form>

      <!-- MODE 3: AKTIVASI AKUN SDA SQUAD / BUAT PASSWORD BARU -->
      <div v-else-if="mode === 'activate'" class="space-y-5">
        <div class="p-3.5 rounded-xl bg-cyan-50 border border-cyan-200 text-xs text-teal-900 font-semibold leading-relaxed">
          Khusus personil yang telah didaftarkan pada <strong>SDA Squad</strong>. Masukkan NIP Anda untuk menerima kode OTP aktivasi melalui WhatsApp terdaftar.
        </div>

        <form v-if="!activationChallengeId" @submit.prevent="handleRequestActivation" class="space-y-4">
          <div>
            <label class="block text-xs font-extrabold uppercase tracking-wider text-teal-900 mb-2">
              NIP Pegawai Terdaftar
            </label>
            <input
              v-model="activationNip"
              type="text"
              required
              placeholder="Masukkan NIP Anda..."
              class="w-full px-4 py-3 rounded-xl bg-cyan-50/50 border border-cyan-200 text-teal-950 placeholder-teal-600/50 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 text-sm font-semibold"
            />
          </div>

          <button
            type="submit"
            :disabled="loading"
            class="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-teal-600 via-cyan-600 to-sky-600 hover:from-teal-500 hover:to-sky-500 text-white font-extrabold text-sm shadow-lg shadow-teal-600/25 transition-all disabled:opacity-50 cursor-pointer"
          >
            <span v-if="loading">Mengirim OTP ke WhatsApp...</span>
            <span v-else>Kirim Kode OTP Aktivasi</span>
          </button>
        </form>

        <form v-else @submit.prevent="handleCompleteActivation" class="space-y-4">
          <div class="p-3 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-900 font-semibold">
            Akun: <strong>{{ activationName }}</strong> &bull; OTP dikirim ke <strong>{{ mfaDestination }}</strong>
          </div>

          <div>
            <label class="block text-xs font-extrabold uppercase tracking-wider text-teal-900 mb-1.5">
              Kode OTP WhatsApp (6 Digit)
            </label>
            <input
              v-model="otpCode"
              type="text"
              inputmode="numeric"
              maxlength="6"
              required
              placeholder="000000"
              class="w-full px-4 py-3 rounded-xl bg-cyan-50/50 border border-cyan-300 text-teal-950 text-center tracking-[0.5em] text-lg font-extrabold"
            />
          </div>

          <div>
            <label class="block text-xs font-extrabold uppercase tracking-wider text-teal-900 mb-1.5">
              Buat Kata Sandi Baru (Min. 6 Karakter)
            </label>
            <input
              v-model="newPassword"
              type="password"
              minlength="6"
              required
              placeholder="Masukkan kata sandi baru..."
              class="w-full px-4 py-3 rounded-xl bg-cyan-50/50 border border-cyan-200 text-teal-950 text-sm font-semibold"
            />
          </div>

          <button
            type="submit"
            :disabled="loading"
            class="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-sm shadow-lg transition-all disabled:opacity-50 cursor-pointer"
          >
            <span v-if="loading">Mengaktifkan Akun...</span>
            <span v-else>Aktifkan Akun &amp; Masuk</span>
          </button>
        </form>

        <button
          type="button"
          @click="resetToLogin"
          class="w-full py-2 text-xs font-bold text-teal-700 hover:text-teal-950 cursor-pointer"
        >
          &larr; Kembali ke Halaman Login
        </button>
      </div>

      <!-- Footer Info -->
      <div
        class="mt-7 text-center text-xs text-teal-700/75 font-semibold border-t border-cyan-100 pt-4"
      >
        Sistem Informasi Pengelolaan Kegiatan &amp; Keuangan &bull; DPUPR Karimun
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import api from "../services/api";

const router = useRouter();
const loading = ref(false);
const errorMessage = ref("");
const infoMessage = ref("");
const mode = ref("login"); // 'login' | 'mfa' | 'activate'

const form = ref({
  nip: "",
  password: "",
});

const challengeId = ref("");
const mfaDestination = ref("");
const otpCode = ref("");

const activationNip = ref("");
const activationChallengeId = ref("");
const activationName = ref("");
const newPassword = ref("");

const completeLoginSession = (result) => {
  localStorage.setItem("token", result.token);
  localStorage.setItem("user", JSON.stringify(result.data));
  localStorage.setItem("signature", "Oultra29");
  router.push("/home");
};

const handleSubmit = async () => {
  try {
    loading.value = true;
    errorMessage.value = "";
    infoMessage.value = "";

    const res = await api.post("/auth/login", {
      nip: form.value.nip,
      username: form.value.nip,
      password: form.value.password,
    });

    const result = res.data;

    if (result?.success && result?.mfa_required) {
      mode.value = "mfa";
      challengeId.value = result.challenge_id;
      mfaDestination.value = result.destination || "Nomor Terdaftar";
      otpCode.value = "";
      return;
    }

    if (result?.success && result?.token) {
      completeLoginSession(result);
    } else {
      errorMessage.value = result?.message || "NIP atau password salah.";
    }
  } catch (err) {
    console.error("[Oultra29] Login Error:", err);
    if (err.response?.data?.needs_activation) {
      activationNip.value = form.value.nip;
      mode.value = "activate";
      infoMessage.value = err.response.data.message;
      return;
    }
    errorMessage.value =
      err.response?.data?.message ||
      "Terjadi kesalahan koneksi ke server backend.";
  } finally {
    loading.value = false;
  }
};

const handleVerifyOtp = async () => {
  try {
    loading.value = true;
    errorMessage.value = "";

    const res = await api.post("/auth/verify-otp", {
      challenge_id: challengeId.value,
      otp: otpCode.value,
    });

    const result = res.data;
    if (result?.success && result?.token) {
      completeLoginSession(result);
    } else {
      errorMessage.value = result?.message || "Kode OTP tidak valid.";
    }
  } catch (err) {
    console.error("[Oultra29] MFA Verify Error:", err);
    errorMessage.value =
      err.response?.data?.message || "Verifikasi kode OTP gagal.";
  } finally {
    loading.value = false;
  }
};

const handleRequestActivation = async () => {
  try {
    loading.value = true;
    errorMessage.value = "";
    infoMessage.value = "";

    const res = await api.post("/auth/request-activation-otp", {
      nip: activationNip.value,
    });

    const result = res.data;
    if (result?.success) {
      activationChallengeId.value = result.challenge_id;
      activationName.value = result.nama_lengkap || activationNip.value;
      mfaDestination.value = result.destination || "WhatsApp Terdaftar";
      otpCode.value = "";
      infoMessage.value = result.message;
    } else {
      errorMessage.value = result?.message || "Gagal meminta kode OTP aktivasi.";
    }
  } catch (err) {
    errorMessage.value =
      err.response?.data?.message || "NIP tidak ditemukan atau gagal mengirim OTP.";
  } finally {
    loading.value = false;
  }
};

const handleCompleteActivation = async () => {
  try {
    loading.value = true;
    errorMessage.value = "";

    const res = await api.post("/auth/complete-activation", {
      challenge_id: activationChallengeId.value,
      otp: otpCode.value,
      password_baru: newPassword.value,
    });

    const result = res.data;
    if (result?.success && result?.token) {
      completeLoginSession(result);
    } else {
      errorMessage.value = result?.message || "Aktivasi akun gagal.";
    }
  } catch (err) {
    errorMessage.value =
      err.response?.data?.message || "Gagal memverifikasi OTP aktivasi.";
  } finally {
    loading.value = false;
  }
};

const switchToActivate = () => {
  mode.value = "activate";
  activationNip.value = form.value.nip || "";
  activationChallengeId.value = "";
  otpCode.value = "";
  newPassword.value = "";
  errorMessage.value = "";
  infoMessage.value = "";
};

const resetToLogin = () => {
  mode.value = "login";
  challengeId.value = "";
  activationChallengeId.value = "";
  otpCode.value = "";
  errorMessage.value = "";
  infoMessage.value = "";
};
</script>
