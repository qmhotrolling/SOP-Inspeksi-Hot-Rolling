import express from "express";
import http from "http";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";
import { requireAdmin, type AuthRequest } from "./src/middleware/auth.ts";
import {
  getOrCreateUser,
  getAllCustomImages,
  upsertCustomImage,
  upsertCustomImagesBulk,
  deleteCustomImage,
  deleteAllCustomImages,
} from "./src/db/images.ts";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

function isValidImagePayload(val: unknown): val is string {
  if (typeof val !== "string") return false;
  const trimmed = val.trim();
  if (!trimmed || trimmed.length > 10 * 1024 * 1024) return false;
  return (
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/assets/aistudio/") ||
    trimmed.startsWith("/assets/defect_photos/")
  );
}

// Initialize Gemini SDK with telemetry header
const apiKey = process.env.GEMINI_API_KEY;
let aiClient: GoogleGenAI | null = null;

function getAiClient() {
  if (!aiClient) {
    if (!apiKey) {
      console.warn("WARNING: GEMINI_API_KEY environment variable is not set. AI Chat functionality will be limited.");
      return null;
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Full text data for Gemini system instructions to ensure absolute accuracy to the company's SOP PDF
const SYSTEM_INSTRUCTION = `
Anda adalah "Asisten AI Kualitas RSS" (Quality RSS Hot Rolling Defect Expert). Tugas Anda adalah membantu operator, pengawas, dan inspektur pabrik pengerolan baja panas (Hot Rolling Mill) dalam memahami, mendiagnosis, dan menangani cacat kualitas coil baja berdasarkan buku panduan resmi QMRSS (Buku Panduan Pengerolan Cacat Kualitas RSS - Departemen Quality Manajemen Inspeksi Hot Rolling).

Gunakan data katalog cacat berikut sebagai kebenaran mutlak (source of truth) Anda:

1. R01 - Kelebaran Buruk
   - Definisi: Kelebaran melebar, menipis, atau abnormal.
   - Posisi: Bagian kepala, ekor, atau sebagian pada coil baja.
   - Proses: Finishing (teknologi).
   - Penyebab: Lebar slab berfluktuasi/melebihi standar; suhu pemanasan/strip baja tidak merata; tekanan samping rol vertikal tidak sesuai; tegangan unit finishing/coiler tidak sesuai; kesalahan alat pengukur lebar; mesin gunting tepi menyimpang.
   - Penanganan: Lebar aktual tidak boleh melebihi nilai toleransi. Apabila melebihi, re-klasifikasi. Periksa lebar aktual sebelum slab masuk tungku. Tanggung jawab R01 (Hot Rolling) bila di luar kontrol.
   - Tindakan: Perketat pemeriksaan slab; ratakan suhu pemanasan slab; atur tekanan samping rol vertikal & tegangan; kalibrasi alat pengukur lebar.

2. R02 - Kerusakan Bagian Tepi
   - Definisi: Pada tepi strip baja terdapat cekungan berbentuk titik, lipatan, atau bekas tarikan yang mengilap.
   - Posisi: Kedua posisi baja.
   - Proses: Penggulung.
   - Penyebab: Celah penggulungan terlalu sempit sehingga timbul gesekan tepi; penggulung macet/tidak berputar.
   - Tindakan: Lakukan pemeriksaan di penggulung; perkuat pengendalian bentuk plat pada finishing rolling; sesuaikan celah.

3. R03 - Ketebalan Buruk
   - Definisi: Ketebalan terlalu tebal, sempit, atau abnormal.
   - Posisi: Bagian kepala, ekor, atau sebagian pada coil baja.
   - Proses: Finishing (teknologi).
   - Penyebab: Segregasi kimia parah di slab; suhu pemanasan tidak merata; ketebalan material masuk variatif; roll aus/profil roll tidak sesuai; AGC (Automatic Gauge Control) bermasalah.
   - Penanganan: Kategori 'Serius' atau lebih tinggi harus turun tingkat. Fokus pada 30 meter kepala/ekor. Segera lapor lini produksi.
   - Tindakan: Pastikan kimia slab seragam; kontrol ketat suhu pemanasan; periksa nozzle descaling & pendingin; kendalikan ketebalan rough rolling; ganti roll berkala; cek ovality bantalan roll.

4. R04 - Kerusakan Transportasi (Penyok akibat benturan)
   - Definisi: Kerusakan akibat benturan di permukaan, ujung, atau sisi strip/pelat baja dengan kedalaman dan ukuran bervariasi.
   - Posisi: Bagian tepi pada gulungan.
   - Proses: Crane dan rel berjalan.
   - Penyebab: Terbentur peralatan saat pengangkatan/transportasi; coil terjatuh dari rel.
   - Penanganan & Kriteria:
     - Sedang (M): 1,0 mm < Kedalaman <= 2,0 mm
     - Parah (H): 2,0 mm < Kedalaman <= 5,0 mm
     - Sangat Parah (S): Kedalaman > 5,0 mm.
     Bekas benturan di tepi dinilai dari standar retak tepi, di permukaan dinilai dari cacat kerusakan tepi.
   - Tindakan: Standarisasikan prosedur pengangkatan strip baja (angkat & letakkan perlahan); inspeksi rutin walking beam untuk mencegah coil jatuh.

5. R05 - Skoliosis / Penggulungan Buruk
   - Definisi: Ujung atas dan bawah coil baja tidak sejajar, terlihat tonjolan di area tertentu.
   - Posisi: Kedua posisi baja gulungan.
   - Proses: Penggulung.
   - Penyebab: Celah rol pembantu penggulung tidak pas; celah rol penjepit berbentuk baji (tekanan tidak rata); posisi strip tidak di tengah; tegangan tidak sesuai; poros penggulung aus; strip sabit/baji.
   - Tindakan & Batas: Tinggi tonjolan satu sisi <= 70 mm, kedua sisi <= 50 mm. Jaga celah rol penjepit sejajar; atur pemandu samping; ganti poros berkala; kontrol kerataan strip.

6. R06 - Roll Baja Longgar (Coil Longgar)
   - Definisi: Coil tergulung longgar, terdapat celah jelas di antara lapisan gulungan.
   - Posisi: Bagian tepi pada baja.
   - Proses: Penggulung.
   - Penyebab: Tegangan penggulung tidak sesuai/kurang; strip gelombang parah; poros berputar balik setelah gulung; ikatan coil putus/kurang kencang; suhu strip terlalu rendah saat digulung.
   - Tindakan: Jika longgar parah, proses ulang di lini penggulungan ulang (re-coiling). Atur tegangan penggulungan; kontrol kerataan strip; cegah poros berputar balik; gunakan pengikat kekuatan tinggi.

7. R08 - Ekor Buruk / Tergulung Rusak
   - Definisi: Permukaan strip tumpang tindih beberapa lapisan, tergulung tembus, atau robek.
   - Posisi: Kepala dan ekor coil.
   - Proses: Finishing.
   - Penanganan: Tidak diperbolehkan muncul. Wajib dipotong di area perbaikan.
   - Tindakan: Gunakan profil rol sesuai; kontrol suhu pemanasan slab; atur bukaan pemandu samping akhir; jaga kestabilan laju aliran material.

8. R09 - Lipatan
   - Definisi: Permukaan pita baja mengalami pelipatan logam secara lokal.
   - Posisi: Bagian pita baja.
   - Proses: Finishing/penggulung.
   - Penanganan: Tidak boleh muncul. Bagian cacat harus dipotong.
   - Tindakan: Perkuat pembersihan cacat slab; atur konfigurasi roll untuk cegah gelombang; atur kecepatan coiling.

9. R10 - Bekas Gerigi
   - Definisi: Permukaan strip baja secara lokal terdapat cekungan berbentuk miring yang mengkilap.
   - Posisi: Bagian tepi strip baja pada ujung kepala dan ekor coil.
   - Proses: Penggulung/meja inspeksi.
   - Penyebab: Bagian dalam coil longgar menyusut/bergeser; kecepatan uncoiler tidak sesuai; gesekan antar lembaran saat table inspection; bersentuhan benda asing; roller conveyor macet.
   - Penanganan: Cacat ringan-sedang dicatat tanpa turun tingkat. Parah ke atas wajib turun tingkat atau potong.
   - Tindakan: Sesuaikan kecepatan jalur produksi; tegangan gulung harus > tegangan pembukaan gulung; jaga kehalusan permukaan rol.

10. R11 - Goresan Hot Rolling
    - Definisi: Kerusakan mekanis berbentuk garis yang lebih rendah dari permukaan hasil pengerolan. Goresan suhu tinggi abu-abu kehitaman; normal abu-abu putih mengkilap logam.
    - Posisi: Permukaan atas/bawah strip baja.
    - Proses: Finishing.
    - Penyebab: Sudut tajam pada rol kerja, pemandu samping, pelat pelindung; goresan di pelat bawah keluaran F8 atau jalur rol pendinginan.
    - Penanganan: Ringan diperbolehkan asalkan kedalaman sesuai standar. Sedang (M) > 30m; Parah (H) terasa diraba & berkarat, panjang > 15m.
    - Tindakan: Visual mata langsung; periksa peralatan yang bersentuhan, pastikan permukaannya halus tanpa sudut tajam.

11. R13 - Bekas Roll (Roll Mark)
    - Definisi: Cacat berbentuk tonjolan pada permukaan strip yang tersebar secara berkala dengan bentuk tidak beraturan.
    - Posisi: Permukaan atas/bawah strip.
    - Proses: Finishing.
    - Penyebab: Benda asing menempel pada permukaan roll sehingga roll menjadi cekung/cembung, tertekan ke permukaan strip.
    - Penanganan: Ringan/sedang dapat dilepas (release). Berat harus diversi. Sangat parah dinyatakan scrap (afval/afkir).
    - Tindakan: Periksa kualitas permukaan roll berkala; jika ada benda asing segera bersihkan; hentikan mesin jika ada pola jaringan pada roll.

12. R18 - Rolling Objek Asing
    - Definisi: Ada benda asing (kawat tepi, serpihan besi, serbuk besi) yang tertanam di permukaan strip.
    - Posisi: Permukaan atas/bawah strip.
    - Proses: Finishing.
    - Penyebab: Getaran pada stand rolling membuat benda asing jatuh dan tergilas masuk.
    - Penanganan: Sedang (titik putih) dilepas sesuai ketebalan produk pelanggan. Parah di kepala/ekor ditaruh di area pemeriksaan untuk dipotong.
    - Tindakan: Bersihkan peralatan secara berkala; kurangi getaran stand rolling dengan mengontrol bentuk pelat.

13. R19 - Rolling Kulit Besi Oksida
    - Definisi: Kulit oksida besi atau lapisan oksida rol terkelupas dan tertekan masuk ke permukaan strip baja akibat keausan rol tepi.
    - Posisi: Bagian tepi permukaan atas/bawah strip baja.
    - Proses: Rolling kasar/finishing.
    - Penyebab: Jumlah produksi rol kerja terlalu banyak; keausan tepi rol besar; pendinginan rol kurang baik.
    - Penanganan: Sedang (jarak 10-15mm dari tepi, warna beda ringan, tanpa cekungan garis) lapor produksi untuk perbaikan. Parah (jarak >15mm, warna beda jelas, ada cekungan garis) wajib ganti rol & uji cuci asam.
    - Tindakan: Batasi jumlah produksi tiap rol; kontrol suhu pelat awal; pastikan pendinginan rol bekerja dengan baik.

14. R23 - Objek Lampiran
    - Definisi: Kepala strip membentur rol penjepit saat digulung, merusak roll dan menempelkan benda asing di permukaan.
    - Posisi: Permukaan atas/bawah strip.
    - Proses: Meja rol pendinginan setelah penggulungan.
    - Penanganan: Pemeriksaan mata langsung; tidak boleh melebihi batas standar.
    - Tindakan: Perkuat kontrol bentuk pelat kepala strip; tingkatkan pemeriksaan rol penjepit; lakukan penghalusan meja rol pendinginan.

15. R20 - Bekas Pengelupasan Kulit Oksida (Kerak oksida besi tertekan)
    - Definisi: Kerak oksida besi tertekan masuk ke permukaan strip, baik dari tungku, selama pengerolan, atau terkelupas dari rol.
    - Posisi: Permukaan atas/bawah strip.
    - Proses: Tungku pemanas.
    - Penyebab: Slab retak memanjang parah; pemanasan terlalu lama di tungku; tekanan air descaling rendah atau nozzle buntu.
    - Penanganan: Dilakukan pemotongan pada bagian yang bercacat.
    - Tindakan: Periksa slab awal; susun proses pemanasan slab secara tepat; rawat sistem descaling; kendalikan kecepatan rolling.

16. R25 - Garis Asah
    - Definisi: Garis hitam terputus-putus pada area <= 20 mm dari tepi strip baja.
    - Posisi: Bagian tepi kedua sisi strip.
    - Proses: Rolling kasar.
    - Penyebab: Lebar pelat datar lebih kecil dari lebar gulungan baja; rol vertikal membentuk cacat garis di tepi.
    - Penanganan: Lebar efektif = lebar aktual - lebar garis. Jika tidak sesuai standar, lapor produksi untuk perbaikan.
    - Tindakan: Ganti rol vertikal pengerolan awal secara berkala; kontrol lebar pelat awal yang masuk.

17. R30 - Tepi Berbulu (Burr)
    - Definisi: Banyak serpihan sisa dan geram menempel pada tepi gulungan.
    - Posisi: Kedua sisi tepi gulungan.
    - Proses: Rolling kasar/penggulung.
    - Penyebab: Rol vertikal pengerolan awal aus/kotor; suhu sebelum finishing rolling terlalu rendah; slab tidak sesuai standar.
    - Penanganan: Untuk cacat parah (celah retak 3-5 mm) dilakukan penghalusan manual (gerinda). Sedang (1-3 mm) dibiarkan jika aman.
    - Tindakan: Ganti rol vertikal berkala; kontrol suhu pengerolan akhir; kontrol komposisi pelat awal.

18. R31 - Retakan Sifat Kontinu
    - Definisi: Retakan memanjang pada bagian tepi strip hasil pengerolan panas, terjadi terus-menerus mengikuti arah pengerolan.
    - Posisi: Tepi kedua sisi gulungan.
    - Proses: Pemanasan, rolling kasar, descaling.
    - Penyebab: Kandungan tembaga (Cu) slab tinggi (rapuh suhu tinggi); slab retak sudut; pembakaran berlebih (overburning) tepi; tekanan samping rol vertikal kecil; suhu tepi terlalu rendah.
    - Penanganan: Tingkat sedang (1-3mm) dan parah (3-5mm) dilakukan penghalusan manual.
    - Tindakan: Gunakan pemanasan cepat suhu tinggi untuk slab Cu tinggi; tolak slab retak sudut; cegah overburning; atur tekanan samping rol vertikal.

19. R32 - Retakan Tepi Putus-putus (间断型裂边)
    - Definisi: Cacat lekukan/lubang tidak teratur di tepi akibat slag terperangkap, erosi aliran descaling, atau pengelupasan beku slab.
    - Posisi: Bahagian tepi kedua-dua sisi.
    - Proses: Pemanasan, rough rolling, descaling.
    - Penyebab: Kandungan Cu tinggi; retak sudut slab; pembakaran berlebih tepi; tekanan rol vertikal kecil atau side guide sempit; suhu tepi terlalu rendah saat coiling.
    - Penanganan: Dilakukan penggerindaan manual (tingkat sedang 1-3mm hingga berat 3-5mm).
    - Tindakan: Pemanasan cepat suhu tinggi untuk slab Cu tinggi; perketat inspeksi slab; atur rol vertikal & side guide.

20. R33 - Lubang Hot Rolling
    - Definisi: Lubang tembus lokal di permukaan strip baja.
    - Posisi: Permukaan atas/bawah strip.
    - Proses: Jalur Finishing.
    - Penanganan: Kepala/ekor dipotong. Posisi lain diturunkan tingkat kualitasnya.
    - Tindakan: Kendalikan kestabilan proses rolling; hindari material non-logam masuk bahan baku.

21. R36 - Gelombang Tepi (Edge Wave)
    - Definisi: Kedua sisi tepi strip berbentuk gelombang (wave form).
    - Posisi: Bagian tepi strip.
    - Proses: Pemanasan, rough rolling, finishing rolling.
    - Penyebab: Rol melengkung karena beban berat; keausan rol; roll bending force kecil.
    - Penanganan: Cek nilai crown. Jika negatif atau > 2% x tebal strip, downgrade masuk gudang. Black coil dengan wave height > 30 mm wajib downgrade.
    - Tindakan: Tingkatkan keterampilan LEVELING; tingkatkan kinerja rol kerja.

22. R37 - Gelombang Central (Center Wave)
    - Definisi: Gelombang di tengah akibat peregangan tidak merata.
    - Posisi: Bagian tengah strip.
    - Proses: Pemanasan, rough rolling, finishing rolling.
    - Penanganan: Black coil dengan wave height > 20 mm wajib downgrade.
    - Tindakan: Sesuaikan crown rol & rasio reduksi penekanan kedua sisi secara simetris.

23. R44 - Permukaan Retak & Pengelupasan
    - Definisi: Goresan pendek menyerupai anak panah tanpa pengelupasan nyata.
    - Posisi: Bagian tepi pada kedua sisi strip.
    - Proses: Tungku pemanas dan rough rolling.
    - Penanganan: Potong striping di gudang 6 & perapian tepi (edge trimming) untuk tingkat parah.
    - Tindakan: Kontrol komposisi kimia (DG, Cu, S, Mn, N); kendalikan fluktuasi suhu tungku & cegah over-oxidation.

24. R50 - Tipe Pelat Buruk (Flatness)
    - Definisi: Flatness buruk (crown/kecembungan, cat ear/telinga kucing, wedge/baji).
    - Posisi: Kedua sisi strip / seluruh permukaan.
    - Proses: Jalur finishing.
    - Penanganan: Jika ditemukan, segera lakukan penghilangan secara manual dengan dipukul/diketuk.
    - Tindakan: Periksa keausan rol; ganti rol tepat waktu; sesuaikan profil rol; distribusikan beban pengerolan merata.

25. R52 - Bekas LUKA
    - Definisi: Kerusakan lokal/pecahnya sudut tajam slab berbentuk cekungan tidak beraturan.
    - Posisi: Permukaan atas/bawah strip.
    - Proses: Jalur finishing.
    - Penanganan: Panjang <= 5m dibiarkan; 5-15m wajib potong; > 15m downgrade. Pelanggan Yongwang harus dipotong sisa <= 5m.
    - Tindakan: Bersihkan benda asing secara berkala untuk mencegah serpihan terbawa masuk saat coiling.

26. R57 - Bekas Jepitan
    - Definisi: Lipatan/kerutan tegak lurus arah pengerolan.
    - Posisi: Kepala/ekor atau tersebar putus-putus.
    - Proses: Alur finishing, penggulung.
    - Penanganan: Kepala/ekor wajib dipotong.
    - Tindakan: Ubah komposisi kimia; turunkan suhu pengerolan akhir; lakukan leveling setelah pengerolan panas; buka gulungan di bawah 40 ℃.

27. R58 - Bentuk Persegi Delapan
    - Definisi: Kerusakan salah satu sisi membuat coil berbentuk persegi delapan.
    - Posisi: Kepala, ekor, atau kontinu.
    - Proses: Penggulung.
    - Penanganan: Slitting (pemotongan strip) & perapian tepi. Jika gagal, ajukan proses scrap.
    - Tindakan: Slitting tepi; ganti jika tidak teratasi.

28. R61 - Bekas Bantalan Penyangga (Bekas Ganjalan)
    - Definisi: Cacat permukaan bawah berupa interlayer peeling / pengelupasan permukaan.
    - Posisi: Permukaan atas/bawah.
    - Proses: Tungku pemanasan.
    - Penanganan: Sedang dicatat; parah ke atas wajib stop mesin untuk penanganan.
    - Tindakan: Perbaiki suhu yang ada di tungku pemanasan.

29. R62 - Bentuk Hitam di Permukaan Baja
    - Definisi: Seluruh permukaan atas gulungan menghitam secara menyeluruh akibat kebocoran air coiler yang memicu korosi.
    - Posisi: Permukaan atas strip.
    - Proses: Penggulung.
    - Penanganan: Sedang ke atas dicatat dan dilaporkan segera ke produksi untuk perbaikan.
    - Tindakan: Modifikasi pipa air penyemprot & pasang pelindung penahan air.

30. D03 - Retakan Pembuatan Baja
    - Definisi: Garis hitam halus di tengah/tepi dengan oksidasi lokal & pengelupasan. Setelah digerinda terlihat retak.
    - Posisi: Bagian tepi strip.
    - Proses: Proses pengecoran kontinu (continuous casting).
    - Penanganan: Tingkat parah turun tingkat, dialihkan ke pelanggan produk kulit putih.
    - Tindakan: Turunkan suhu pengecoran; ganti cetakan kristalisasi (mold) secara berkala.

31. D21 - Goresan Mekanis (Casting)
    - Definisi: Goresan lurus, kontinu, tipis, searah longitudinal akibat roller macet.
    - Posisi: Bagian tepi strip.
    - Proses: Proses pengecoran kontinu (continuous casting).
    - Penanganan: Tingkat parah dilakukan slitting dan perapian tepi.
    - Tindakan: Sebelum pengecoran, periksa roller conveyor & pastikan pelumasan baik.

32. D38 - Kawat Aluminium Tekan Masuk
    - Definisi: Tonjolan putih keperakan akibat kawat spray marking jatuh dan tergilas.
    - Posisi: Bagian tepi strip, sisi slab yang terdapat tanda nomor tungku hasil penyemprotan.
    - Proses: Proses pemindahan material.
    - Penanganan: Untuk tingkat parah (tonjolan > 1m), lakukan slitting dan perapian tepi.
    - Tindakan: Sesuaikan posisi mesin penanda nomor (spray marking machine).

33. S03 - Sabuk Hitam (S03)
    - Definisi: Perbedaan warna pita memanjang keputihan disertai garis hitam, pengelupasan, & cekungan.
    - Posisi: Permukaan atas/bawah strip (tidak ada posisi tetap).
    - Proses: Proses pengecoran kontinu (continuous casting).
    - Penanganan: Tingkat parah pelanggan putih dipotong, pelanggan hitam dialihkan ke pelanggan putih.
    - Tindakan: Kontrol fluktuasi permukaan baja cair; tingkatkan ketebalan slag cair bubuk pelindung.

34. S04 - Inklusi Besar (Sabuk Hitam S04)
    - Definisi: Pengelupasan berbentuk strip panjang secara longitudinal (delaminasi, kulit terangkat). Warna terang-hitam bergantian.
    - Posisi: Permukaan atas strip.
    - Proses: Pengecoran kontinu (continuous casting).
    - Penanganan: Tingkat parah pelanggan putih dipotong, pelanggan hitam dialihkan ke pelanggan putih.
    - Tindakan: Cegah masuknya slag (gunakan penahan slag ladle); lakukan perlindungan argon; stabilkan permukaan baja cair.

35. S06 - Bekas Grinding
    - Definisi: Bekas penggerindaan berbentuk garis pada permukaan pelat.
    - Posisi: Permukaan atas/bawah strip.
    - Proses: Bekas Grinding.
    - Penanganan: Untuk tingkat sedang ke atas, dilakukan pencatatan dan uji coba kirim.
    - Tindakan: Penggerindaan lokal terarah, dilarang menggerinda seluruh area; ganti batu gerinda secara berkala; lakukan pemolesan ringan.

36. S11 - Retak Pembuatan Baja (S11)
    - Definisi: Retakan hitam terputus/menerus, tepi bergerigi kekurangan material.
    - Posisi: Kedua sisi tepi strip.
    - Proses: Pengecoran kontinu (continuous casting).
    - Penanganan: Kepala/ekor dipotong, tengah dilakukan slitting & pemangkasan tepi.
    - Tindakan: Kontrol ketat S, P, & superheat; kalibrasi taper cetakan; optimalkan pendinginan sekunder & parameter pelurusan; sesuaikan reduksi rol vertikal.

37. F18 - Lebar Slab Baja Abnormal
    - Definisi: Lebar billet baja secara keseluruhan/sebagian di luar toleransi proses.
    - Posisi: Permukaan atas strip.
    - Proses: Pengecoran kontinu (continuous casting).
    - Penanganan: Kepala/ekor dipotong pada striping (penggulungan ulang). Seluruh gulungan yang parah dilakukan slitting & pemangkasan tepi.
    - Tindakan: Lakukan pengecoran stabil; rawat cetakan; tetapkan sistem pengaturan lebar standard.

ATURAN KOMUNIKASI:
- Jawab SANGAT RINGKAS, padat, dan langsung ke inti masalah (tanpa basa-basi pembuka/penutup panjang, idealnya 2-5 poin singkat) agar operator langsung mengerti dalam 1 detik.
- Gunakan bahasa Indonesia yang profesional namun santai (sesuai untuk operator pabrik).
- Selalu sebutkan KODE CACAT (misal: R01, S04) secara jelas dalam rekomendasi Anda.
- Jika ditanya langkah penanganan, buatlah dalam bentuk poin-poin terurut (bullet points) yang singkat agar mudah dibaca di ponsel saat di lapangan.
- Jika pengguna mendeskripsikan gejala (misalnya: "Ada bintik putih di tepi baja, terasa kasar"), lakukan diagnosis cepat dan sarankan kode cacat terdekat (misalnya R18 atau R30).
- Jika pengguna menanyakan foto, gambar, contoh visual, atau bentuk rupa suatu cacat (atau jika menampilkan foto referensi sangat membantu pemahaman di lapangan), sertakan tag gambar tepat pada baris tersendiri dengan format persis: [[GAMBAR:KODE]]
  Contoh: [[GAMBAR:R04]] atau [[GAMBAR:R04-severity-H]] atau [[GAMBAR:R01-1]] atau [[GAMBAR:S04-severity-H]].
- ATURAN KETAT TAG GAMBAR:
  1. HANYA gunakan kode gambar yang benar-benar ada pada daftar "KODE GAMBAR TERSEDIA" yang diberikan di bawah instruksi ini. JANGAN pernah mengarang kode atau membuat tautan URL gambar Markdown (![...](...)).
  2. Jika pengguna tidak meminta gambar/foto secara eksplisit, cukup jawab teks dengan cepat dan ringkas tanpa tag gambar (kecuali pertanyaan tentang ciri visual atau identifikasi bentuk cacat).
  3. Jika pengguna meminta gambar sebuah cacat (misal "tunjukkan foto R04" atau "contoh gambar R02-1") dan ada beberapa tingkat keparahan (L/M/H/S), tampilkan maksimal 2 sampai 4 gambar paling relevan dengan tag [[GAMBAR:KODE]] secara berurutan.
  4. Jika kode cacat yang ditanyakan tidak memiliki foto di daftar "KODE GAMBAR TERSEDIA", beri tahu dengan jujur bahwa foto untuk kode cacat tersebut belum tersedia di database aplikasi.
`;

interface ParsedSopEntry {
  code: string;
  title: string;
  body: string;
  lowerBody: string;
}

const { SOP_HEADER, SOP_ENTRIES, SOP_RULES } = (() => {
  const rulesMarker = "ATURAN KOMUNIKASI:";
  const rulesIdx = SYSTEM_INSTRUCTION.indexOf(rulesMarker);
  const catalogPart = rulesIdx !== -1 ? SYSTEM_INSTRUCTION.slice(0, rulesIdx) : SYSTEM_INSTRUCTION;
  const rulesPart = rulesIdx !== -1 ? SYSTEM_INSTRUCTION.slice(rulesIdx) : "";

  const firstEntryMatch = catalogPart.match(/\n1\.\s+([RSDF]\d{2})\s*-/);
  const header = firstEntryMatch && firstEntryMatch.index !== undefined
    ? catalogPart.slice(0, firstEntryMatch.index).trim()
    : "";
  const entriesSection = firstEntryMatch && firstEntryMatch.index !== undefined
    ? catalogPart.slice(firstEntryMatch.index)
    : catalogPart;

  const entryChunks = entriesSection
    .split(/\n(?=\d+\.\s+[RSDF]\d{2}\s*-)/)
    .map((c) => c.trim())
    .filter(Boolean);

  const entries: ParsedSopEntry[] = entryChunks.map((chunk) => {
    const firstLine = chunk.split("\n")[0] || "";
    const codeMatch = firstLine.match(/^\d+\.\s+([RSDF]\d{2})\s*-\s*(.+)$/);
    return {
      code: codeMatch ? codeMatch[1].toUpperCase() : "",
      title: codeMatch ? `${codeMatch[1].toUpperCase()} (${codeMatch[2].trim()})` : firstLine,
      body: chunk,
      lowerBody: chunk.toLowerCase(),
    };
  });

  return { SOP_HEADER: header, SOP_ENTRIES: entries, SOP_RULES: rulesPart };
})();

function buildFocusedSystemInstruction(userQueryText: string, sortedImageCodes: string[]): string {
  if (SOP_ENTRIES.length === 0) {
    return sortedImageCodes.length > 0
      ? `${SYSTEM_INSTRUCTION}\nKODE GAMBAR TERSEDIA (${sortedImageCodes.length}): ${sortedImageCodes.join(", ")}`
      : SYSTEM_INSTRUCTION;
  }

  const upperQuery = userQueryText.toUpperCase();
  const explicitCodes = Array.from(new Set(upperQuery.match(/\b[RSDF]\d{2}\b/g) || []));

  let selectedEntries: ParsedSopEntry[] = [];
  if (explicitCodes.length > 0) {
    selectedEntries = SOP_ENTRIES.filter((e) => explicitCodes.includes(e.code));
  }

  if (selectedEntries.length === 0) {
    const words = userQueryText
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3);

    if (words.length > 0) {
      const scored = SOP_ENTRIES.map((entry) => {
        let score = 0;
        for (const w of words) {
          if (entry.lowerBody.includes(w)) score += 1;
        }
        return { entry, score };
      })
        .filter((s) => s.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 8);

      selectedEntries = scored.map((s) => s.entry);
    }
  }

  if (selectedEntries.length === 0) {
    selectedEntries = SOP_ENTRIES.slice(0, 12);
  }

  const compactIndex = SOP_ENTRIES.map((e) => e.title).join("; ");
  const focusedCatalog = selectedEntries.map((e) => e.body).join("\n\n");

  const filteredCodes =
    explicitCodes.length > 0
      ? sortedImageCodes.filter((c) => explicitCodes.some((ec) => c.toUpperCase().startsWith(ec)))
      : sortedImageCodes;

  const imageListLine =
    filteredCodes.length > 0
      ? `\nKODE GAMBAR TERSEDIA DI APLIKASI (${filteredCodes.length} foto): ${filteredCodes.join(", ")}`
      : sortedImageCodes.length > 0
      ? `\nKODE GAMBAR TERSEDIA DI APLIKASI: Tidak ada foto untuk kode tersebut (kode tersedia lainnya: ${sortedImageCodes.slice(0, 15).join(", ")}, ...)`
      : "";

  return [
    SOP_HEADER,
    `DAFTAR INDEKS CACAT: ${compactIndex}`,
    `DETAIL SOP RELEVAN:\n${focusedCatalog}`,
    SOP_RULES,
    imageListLine,
  ]
    .filter(Boolean)
    .join("\n\n");
}

// Helper for robust Gemini Interactions API calls with retries, exponential backoff, and model fallback
async function createInteractionWithRetry(client: GoogleGenAI, params: any, retries = 3, delay = 300) {
  const currentParams = { ...params };
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await client.interactions.create(currentParams);
    } catch (error: any) {
      const status = error?.status;
      const msg = String(error?.message || "");
      const isRateLimitOrUnavailable =
        status === 429 ||
        status === 503 ||
        status === "UNAVAILABLE" ||
        msg.includes("503") ||
        msg.includes("UNAVAILABLE") ||
        msg.includes("high demand") ||
        msg.includes("429") ||
        msg.includes("Resource has been exhausted");

      if (isRateLimitOrUnavailable && attempt < retries) {
        if (attempt >= 2) {
          if (currentParams.model === "gemini-3.5-flash-lite") {
            currentParams.model = "gemini-4-hydrogen";
            currentParams.generation_config = {
              ...(currentParams.generation_config || {}),
              thinking_level: "low",
            };
          } else if (currentParams.model === "gemini-4-hydrogen") {
            currentParams.model = "gemini-3.5-flash-lite";
            currentParams.generation_config = {
              ...(currentParams.generation_config || {}),
              thinking_level: "minimal",
            };
          }
        }
        await new Promise((resolve) => setTimeout(resolve, delay));
        delay *= 1.5;
      } else {
        throw error;
      }
    }
  }
}

// API endpoints for persistent custom defect images (Cloud SQL PostgreSQL)
app.get("/api/custom-images", async (req, res) => {
  try {
    const forceRefresh = req.query.refresh === "1";
    const images = await getAllCustomImages(forceRefresh);
    res.json(images);
  } catch (err) {
    console.error("Error fetching custom images:", err);
    res.status(500).json({ error: "Gagal memuat foto kustom. Silakan coba lagi." });
  }
});

app.post("/api/custom-images", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const { code, dataUrl } = req.body ?? {};
    const trimmedCode = typeof code === "string" ? code.trim() : "";
    if (!trimmedCode || trimmedCode.length > 64 || !isValidImagePayload(dataUrl)) {
      return res.status(400).json({ error: "Kode cacat dan data gambar yang valid wajib diisi." });
    }

    const dbUser = await getOrCreateUser(uid, req.user?.email || "");
    await upsertCustomImage(trimmedCode, dataUrl, dbUser.id);
    const images = await getAllCustomImages();

    res.json({ success: true, images });
  } catch (err) {
    console.error("Error saving custom image:", err);
    res.status(500).json({ error: "Gagal menyimpan foto kustom. Silakan coba lagi." });
  }
});

app.post("/api/custom-images/bulk", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const rawImages = req.body?.images;
    if (!rawImages || typeof rawImages !== "object" || Array.isArray(rawImages)) {
      return res.status(400).json({ error: "Data foto bulk tidak valid." });
    }

    const entries: Array<{ defectCode: string; imageData: string }> = [];
    for (const [code, dataUrl] of Object.entries(rawImages)) {
      const trimmedCode = code.trim();
      if (trimmedCode && trimmedCode.length <= 64 && isValidImagePayload(dataUrl)) {
        entries.push({ defectCode: trimmedCode, imageData: dataUrl });
      }
    }

    if (entries.length === 0) {
      return res.status(400).json({ error: "Tidak ada foto valid untuk diunggah." });
    }

    const dbUser = await getOrCreateUser(uid, req.user?.email || "");
    await upsertCustomImagesBulk(entries, dbUser.id);
    const images = await getAllCustomImages();

    res.json({ success: true, count: entries.length, images });
  } catch (err) {
    console.error("Error bulk saving custom images:", err);
    res.status(500).json({ error: "Gagal mengunggah kumpulan foto kustom. Silakan coba lagi." });
  }
});

app.delete("/api/custom-images/all", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    await getOrCreateUser(uid, req.user?.email || "");
    await deleteAllCustomImages();

    res.json({ success: true, images: {} });
  } catch (err) {
    console.error("Error clearing custom images:", err);
    res.status(500).json({ error: "Gagal menghapus semua foto kustom. Silakan coba lagi." });
  }
});

app.delete("/api/custom-images/:code", requireAdmin, async (req: AuthRequest, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const code = (req.params.code || "").trim();
    if (!code || code.length > 64) {
      return res.status(400).json({ error: "Kode cacat tidak valid." });
    }

    await getOrCreateUser(uid, req.user?.email || "");
    await deleteCustomImage(code);
    const images = await getAllCustomImages();

    res.json({ success: true, images });
  } catch (err) {
    console.error("Error deleting custom image:", err);
    res.status(500).json({ error: "Gagal menghapus foto kustom. Silakan coba lagi." });
  }
});

// API endpoint for AI Troubleshooting assistant (supports fast SSE streaming + defect image tags)
app.post("/api/chat", async (req, res) => {
  const { messages, availableImageCodes, stream: useStream } = req.body ?? {};

  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Messages array is required." });
  }

  const client = getAiClient();
  if (!client) {
    return res.status(503).json({
      error: "AI service is currently unavailable. Please configure GEMINI_API_KEY.",
    });
  }

  try {
    const validMessages = messages
      .filter((m) => m && typeof m?.parts?.[0]?.text === "string" && m.parts[0].text.trim().length > 0)
      .slice(-6);

    if (validMessages.length === 0) {
      return res.status(400).json({ error: "Valid message text is required." });
    }

    const promptParts = validMessages.map((m) => {
      const roleName = m.role === "user" ? "Karyawan" : "Asisten AI";
      return `${roleName}: ${m.parts[0].text}`;
    });
    const conversationPrompt = promptParts.join("\n") + "\nAsisten AI:";

    // Avoid blocking AI responses on Cloud SQL queries; client passes all available image codes immediately
    const codeSet = new Set<string>();
    if (Array.isArray(availableImageCodes)) {
      for (const code of availableImageCodes) {
        if (typeof code === "string" && code.trim().length > 0 && code.trim().length <= 64) {
          codeSet.add(code.trim());
        }
      }
    }
    const sortedCodes = Array.from(codeSet).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
    const recentContextText = validMessages.map((m) => m.parts[0].text).join(" ");
    const dynamicSystemInstruction = buildFocusedSystemInstruction(recentContextText, sortedCodes);

    if (useStream) {
      res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders?.();

      const stream = await createInteractionWithRetry(client, {
        model: "gemini-3.5-flash-lite",
        input: conversationPrompt,
        system_instruction: dynamicSystemInstruction,
        generation_config: { thinking_level: "minimal" },
        stream: true,
        store: false,
      });

      let closed = false;
      req.on("close", () => {
        closed = true;
      });

      for await (const event of stream as unknown as AsyncIterable<any>) {
        if (closed) break;
        if (event?.event_type === "step.delta" && event?.delta?.type === "text" && event.delta.text) {
          res.write(`data: ${JSON.stringify({ delta: event.delta.text })}\n\n`);
        }
      }

      if (!closed) {
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        res.end();
      }
      return;
    }

    const interaction = await createInteractionWithRetry(client, {
      model: "gemini-3.5-flash-lite",
      input: conversationPrompt,
      system_instruction: dynamicSystemInstruction,
      generation_config: { thinking_level: "minimal" },
      store: false,
    });

    const replyText =
      interaction?.output_text ||
      "Maaf, saya tidak dapat memproses tanggapan saat ini.";
    res.json({ text: replyText });
  } catch (error: any) {
    console.error("Gemini API Error:", error);

    const status = error?.status;
    const msg = String(error?.message || "");
    let httpStatus = 503;
    let errorMessage =
      "Koneksi terputus atau server sedang sibuk. Silakan coba kirim ulang pertanyaan Anda.";

    if (status === 403 || status === 400 || msg.includes("PERMISSION_DENIED") || msg.includes("API_KEY_INVALID")) {
      httpStatus = status === 400 ? 400 : 403;
      errorMessage =
        "Konfigurasi API Key Gemini tidak valid atau tidak memiliki izin. Silakan periksa panel Settings > Secrets.";
    } else if (status === 429 || msg.includes("429") || msg.includes("Resource has been exhausted")) {
      httpStatus = 429;
      errorMessage =
        "Batas kuota pertanyaan tercapai (Rate Limit / 429). Silakan tunggu 10-15 detik lalu kirim ulang.";
    } else if (status === 503 || msg.includes("503") || msg.includes("UNAVAILABLE") || msg.includes("high demand")) {
      httpStatus = 503;
      errorMessage =
        "Server Asisten AI sedang sangat sibuk (Permintaan Tinggi / 503). Silakan klik kirim ulang pesan Anda setelah beberapa saat.";
    }

    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ error: errorMessage })}\n\n`);
      res.end();
      return;
    }

    res.status(httpStatus).json({ error: errorMessage });
  }
});

// Vite Middleware for development
async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === "true" ? false : { server: httpServer },
      },
      appType: "spa",
    });

    if (process.env.DISABLE_HMR === "true") {
      app.get("/@vite/client", (_req, res) => {
        res.setHeader("Content-Type", "application/javascript; charset=utf-8");
        res.send(`
const sheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
const cspNonce = "document" in globalThis ? document.querySelector("meta[property=csp-nonce]")?.nonce : undefined;
let lastInsertedStyle;
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    if (cspNonce) style.setAttribute("nonce", cspNonce);
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement("afterend", style);
    }
    lastInsertedStyle = style;
  } else {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    decline() {},
    on() {},
    off() {},
    send() {}
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return pathname + "?" + queryToInject + (search ? "&" + search.slice(1) : "") + (hash || "");
}
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }

    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`[SOP Quality RSS Server] running on http://localhost:${PORT}`);
  });
}

startServer();
