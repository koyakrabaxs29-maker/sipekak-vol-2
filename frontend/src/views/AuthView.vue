<template>
  <div
    data-developer-id="Oultra29"
    class="auth-container min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-gradient-to-br from-teal-700 via-cyan-600 to-sky-600"
  >
    <div class="absolute -top-32 -left-32 w-96 h-96 bg-cyan-200/30 rounded-full blur-3xl pointer-events-none"></div>
    <div class="absolute -bottom-32 -right-32 w-96 h-96 bg-amber-200/25 rounded-full blur-3xl pointer-events-none"></div>

    <div class="w-full max-w-md p-8 rounded-3xl bg-white/95 backdrop-blur-2xl shadow-[0_24px_60px_rgba(13,148,136,0.28)] border border-white/80 relative z-10 text-teal-950">
      <div class="h-1.5 w-24 mx-auto rounded-full bg-gradient-to-r from-teal-600 via-cyan-500 to-amber-400 mb-6"></div>

      <div class="text-center mb-6">
        <div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-50 to-cyan-100 border border-cyan-200 mb-3 shadow-xs p-2">
          <img src="/kabkarimun.png" alt="Logo Kabupaten Karimun" class="w-11 h-auto object-contain" />
        </div>
        <h1 class="text-2xl font-extrabold bg-gradient-to-r from-teal-800 via-cyan-700 to-sky-700 bg-clip-text text-transparent tracking-tight">
          SIPeKaK &bull; Bidang SDA
        </h1>
        <p class="text-xs text-teal-700/85 font-semibold mt-1">
          Dinas Pekerjaan Umum dan Penataan Ruang Kabupaten Karimun
        </p>
      </div>

      <div v-if="infoMessage" class="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex justify-between items-center">
        <span>{{ infoMessage }}</span>
        <button @click="infoMessage = ''" class="font-bold text-emerald-900 cursor-pointer ml-2">&times;</button>
      </div>

      <div v-if="errorMessage" class="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex justify-between items-center">
        <span>{{ errorMessage }}</span>
        <button @click="errorMessage = ''" class="font-bold text-rose-800 cursor-pointer ml-2">&times;</button>
      </div>

      <!-- MODE 1: LOGIN -->
      <form v-if="mode === 'login'" @submit.prevent="handleSubmit" class="space-y-4">
        <div>
          <label class="block text-xs font-extrabold uppercase tracking-wider text-teal-900 mb-1.5">NIP / Username</label>
          <input v-model="form.nip" type="text" required placeholder="Masukkan NIP..." class="w-full px-4 py-3 rounded-xl bg-cyan-50/50 border border-cyan-200 text-teal-950 text-sm font-semibold focus:outline-none focus:border-teal-600" />
        </div>

        <div>
          <label class="block text-xs font-extrabold uppercase tracking-wider text-teal-900 mb-1.5">Kata Sandi (Password)</label>
          <input v-model="form.password" type="password" required placeholder="••••••••" class="w-full px-4 py-3 rounded-xl bg-cyan-50/50 border border-cyan-200 text-teal-950 text-sm font-semibold focus:outline-none focus:border-teal-600" />
        </div>

        <button type="submit" :disabled="loading" class="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-teal-600 via-cyan-600 to-sky-600 hover:from-teal-500 hover:to-sky-500 text-white font-extrabold text-sm shadow-lg transition-all disabled:opacity-50 cursor-pointer">
          {{ loading ? 'Memproses Login...' : 'Masuk ke Sistem' }}
        </button>

        <div class="pt-3 border-t border-cyan-100 text-center">
          <button type="button" @click="switchToActivate" class="text-xs font-extrabold text-cyan-700 hover:text-teal-900 hover:underline cursor-pointer">
            Aktivasi Akun SDA Squad / Atur Ulang Kata Sandi
          </button>
        </div>
      </form>

      <!-- MODE 2: VERIFIKASI OTP TOTP (DENGAN QR SETUP JIKA PERTAMA KALI) -->
      <form v-else-if="mode === 'mfa'" @submit.prevent="handleVerifyOtp" class="space-y-4">
        <div v-if="setupRequired && totpSecret" class="p-3.5 rounded-2xl bg-cyan-50/90 border border-cyan-200 text-center space-y-2">
          <p class="text-[11px] font-bold text-teal-900">
            Pindai QR ini menggunakan aplikasi <strong>Google Authenticator</strong> / <strong>Microsoft Authenticator</strong> di HP Anda:
          </p>
          <img
            :src="`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(otpauthUri)}`"
            alt="QR Authenticator"
            class="w-36 h-36 mx-auto rounded-xl border border-cyan-300 bg-white p-1.5"
          />
          <div class="text-[10px] text-teal-800 font-mono bg-white px-2.5 py-1.5 rounded-lg border border-cyan-200 break-all select-all">
            Kunci Manual: <strong>{{ totpSecret }}</strong>
          </div>
        </div>

        <div v-else class="p-3 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-900 font-semibold">
          Buka aplikasi <strong>Authenticator</strong> di HP Anda dan masukkan 6 digit kode untuk akun SIPeKaK.
        </div>

        <div>
          <label class="block text-xs font-extrabold uppercase tracking-wider text-teal-900 mb-1.5">Kode OTP Authenticator (6 Digit)</label>
          <input v-model="otpCode" type="text" inputmode="numeric" maxlength="6" required placeholder="000000" class="w-full px-4 py-3 rounded-xl bg-cyan-50/50 border border-cyan-300 text-teal-950 text-center tracking-[0.5em] text-xl font-extrabold" />
        </div>

        <button type="submit" :disabled="loading" class="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-teal-600 via-cyan-600 to-sky-600 text-white font-extrabold text-sm shadow-lg cursor-pointer">
          {{ loading ? 'Memverifikasi...' : 'Verifikasi & Masuk' }}
        </button>

        <button type="button" @click="resetToLogin" class="w-full py-1.5 text-xs font-bold text-teal-700 hover:text-teal-950 cursor-pointer">
          &larr; Kembali ke Login
        </button>
      </form>

      <!-- MODE 3: AKTIVASI AKUN SDA SQUAD MANDIRI -->
      <div v-else-if="mode === 'activate'" class="space-y-4">
        <form v-if="!activationChallengeId" @submit.prevent="handleRequestActivation" class="space-y-4">
          <div class="p-3 rounded-xl bg-cyan-50 border border-cyan-200 text-xs text-teal-900 font-semibold">
            Masukkan <strong>NIP</strong> dan <strong>4 digit terakhir No. HP</strong> Anda yang sudah didaftarkan di menu <strong>SDA Squad</strong>.
          </div>

          <div>
            <label class="block text-xs font-extrabold uppercase tracking-wider text-teal-900 mb-1.5">NIP Pegawai</label>
            <input v-model="activationNip" type="text" required placeholder="Contoh: 198504122010011009" class="w-full px-4 py-3 rounded-xl bg-cyan-50/50 border border-cyan-200 text-teal-950 text-sm font-semibold" />
          </div>

          <div>
            <label class="block text-xs font-extrabold uppercase tracking-wider text-teal-900 mb-1.5">4 Digit Terakhir No. Handphone</label>
            <input v-model="phoneLast4" type="text" inputmode="numeric" maxlength="4" required placeholder="Contoh: 1234" class="w-full px-4 py-3 rounded-xl bg-cyan-50/50 border border-cyan-200 text-teal-950 text-center tracking-[0.4em] text-lg font-extrabold" />
          </div>

          <button type="submit" :disabled="loading" class="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-teal-600 via-cyan-600 to-sky-600 text-white font-extrabold text-sm shadow-lg cursor-pointer">
            {{ loading ? 'Memeriksa Data...' : 'Lanjutkan Aktivasi' }}
          </button>
        </form>

        <form v-else @submit.prevent="handleCompleteActivation" class="space-y-3.5">
          <div class="p-3 rounded-2xl bg-cyan-50 border border-cyan-200 text-center space-y-1.5">
            <p class="text-xs font-extrabold text-teal-950">{{ activationName }}</p>
            <p class="text-[11px] text-teal-800">Pindai QR ini di aplikasi <strong>Google / Microsoft Authenticator</strong>:</p>
            <img
              :src="`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(otpauthUri)}`"
              alt="QR Aktivasi"
              class="w-32 h-32 mx-auto rounded-xl border border-cyan-300 bg-white p-1"
            />
            <div class="text-[10px] font-mono bg-white px-2 py-1 rounded border border-cyan-200 break-all select-all">
              Kunci: <strong>{{ totpSecret }}</strong>
            </div>
          </div>

          <div>
            <label class="block text-xs font-extrabold uppercase tracking-wider text-teal-900 mb-1">Kode 6 Digit dari Authenticator</label>
            <input v-model="otpCode" type="text" inputmode="numeric" maxlength="6" required placeholder="000000" class="w-full px-4 py-2.5 rounded-xl bg-cyan-50/50 border border-cyan-300 text-teal-950 text-center tracking-[0.5em] text-lg font-extrabold" />
          </div>

          <div>
            <label class="block text-xs font-extrabold uppercase tracking-wider text-teal-900 mb-1">Buat Kata Sandi Baru (Min. 6 Karakter)</label>
            <input v-model="newPassword" type="password" minlength="6" required placeholder="Kata sandi login Anda..." class="w-full px-4 py-2.5 rounded-xl bg-cyan-50/50 border border-cyan-200 text-teal-950 text-sm font-semibold" />
          </div>

          <button type="submit" :disabled="loading" class="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-extrabold text-sm shadow-lg cursor-pointer">
            {{ loading ? 'Menyimpan...' : 'Aktifkan Akun & Masuk' }}
          </button>
        </form>

        <button type="button" @click="resetToLogin" class="w-full py-1.5 text-xs font-bold text-teal-700 hover:text-teal-950 cursor-pointer">
          &larr; Kembali ke Halaman Login
        </button>
      </div>

      <div class="mt-6 text-center text-xs text-teal-700/75 font-semibold border-t border-cyan-100 pt-4">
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
const mode = ref("login");

const form = ref({ nip: "", password: "" });
const challengeId = ref("");
const setupRequired = ref(false);
const totpSecret = ref("");
const otpauthUri = ref("");
const otpCode = ref("");

const activationNip = ref("");
const phoneLast4 = ref("");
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
      setupRequired.value = Boolean(result.setup_required);
      totpSecret.value = result.totp_secret || "";
      otpauthUri.value = result.otpauth_uri || "";
      otpCode.value = "";
      return;
    }

    if (result?.success && result?.token) {
      completeLoginSession(result);
    } else {
      errorMessage.value = result?.message || "NIP atau password salah.";
    }
  } catch (err) {
    if (err.response?.data?.needs_activation) {
      activationNip.value = form.value.nip;
      mode.value = "activate";
      infoMessage.value = err.response.data.message;
      return;
    }
    errorMessage.value = err.response?.data?.message || "Terjadi kesalahan koneksi ke server.";
  } finally {
    loading.value = false;
  }
};

const handleVerifyOtp = async () => {
  try {
    loading.value = true;
    errorMessage.value = "";
    const res = await api.post("/auth/verify-otp", { challenge_id: challengeId.value, otp: otpCode.value });
    if (res.data?.success && res.data?.token) {
      completeLoginSession(res.data);
    } else {
      errorMessage.value = res.data?.message || "Kode OTP tidak valid.";
    }
  } catch (err) {
    errorMessage.value = err.response?.data?.message || "Verifikasi OTP gagal.";
  } finally {
    loading.value = false;
  }
};

const handleRequestActivation = async () => {
  try {
    loading.value = true;
    errorMessage.value = "";
    const res = await api.post("/auth/request-activation-otp", {
      nip: activationNip.value,
      phone_last4: phoneLast4.value,
    });
    if (res.data?.success) {
      activationChallengeId.value = res.data.challenge_id;
      activationName.value = res.data.nama_lengkap || activationNip.value;
      totpSecret.value = res.data.totp_secret || "";
      otpauthUri.value = res.data.otpauth_uri || "";
      otpCode.value = "";
    } else {
      errorMessage.value = res.data?.message || "Gagal memulai aktivasi.";
    }
  } catch (err) {
    errorMessage.value = err.response?.data?.message || "Data NIP atau 4 digit No. HP tidak cocok.";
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
    if (res.data?.success && res.data?.token) {
      completeLoginSession(res.data);
    } else {
      errorMessage.value = res.data?.message || "Aktivasi akun gagal.";
    }
  } catch (err) {
    errorMessage.value = err.response?.data?.message || "Verifikasi kode aktivasi gagal.";
  } finally {
    loading.value = false;
  }
};

const switchToActivate = () => {
  mode.value = "activate";
  activationNip.value = form.value.nip || "";
  phoneLast4.value = "";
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
