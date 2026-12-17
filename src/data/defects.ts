import { Defect } from "../types";
import { staticImages, getStaticImage } from "./staticImages";

const baseDefectsData: Defect[] = [
  {
    "code": "R01",
    "name": "Kelebaran Buruk",
    "definition": "Cacat kelebaran pita baja akibat fluktuasi ukuran batangan baja (slab) atau kontrol alat pengaturan penyepit (side guide/edger) yang tidak tepat selama proses Hot Rolling.",
    "process": "Hot Rolling (Penggulungan Panas)",
    "position": "Keseluruhan, bagian kepala/ekor, atau parsial pada pita baja.",
    "causes": [
      "Batangan baja lebar, sempit, atau berfluktuasi.",
      "Dalam proses Hot Rolling, kontrol dari alat pengaturan penyepitnya tidak tepat.",
      "Lebar slab berfluktuasi atau melebihi standar.",
      "Suhu pemanasan atau suhu strip baja tidak merata sehingga perubahan suhu selama proses rolling terlalu besar.",
      "Pengaturan tekanan samping rol vertikal tidak sesuai.",
      "Pengaturan tegangan pada unit finishing rolling dan coiler tidak sesuai, sehingga terjadi penarikan strip baja yang berlebihan.",
      "Alat pengukur lebar memiliki kesalahan pengukuran yang besar.",
      "Saat proses pemotongan tepi, pengaturan mesin gunting tepi menyimpang terlalu besar sehingga memengaruhi lebar strip baja."
    ],
    "handling": "Lebar aktual pelat baja atau strip baja yang diukur tidak boleh melebihi nilai toleransi yang ditetapkan dalam standar. Apabila melebihi batas toleransi, produk harus diklasifikasikan ulang. Periksa data hasil pengukuran lebar aktual sebelum slab masuk ke tungku pemanas hot rolling. Apabila lebar slab masih berada dalam batas kontrol, terlalu lebar atau terlalu sempit hingga menyebabkan turun tingkat, maka tanggung jawab ditetapkan sebagai R01 (Hot Rolling).\n\nKelebaran dikontrol 0 ~ +12mm (berdasarkan standar kontrol kelebaran). Khusus pelanggan Taiwan Ye Lien (Yu) tidak boleh lewat dari permintaan standar kontrol kelebaran 0 ~ +10mm, dan bila melewati kelebarannya maka turun tingkat.\n\nKeseluruhan merata sangat lebar atau kesempitan dirubah spesifikasi, ditentukan tetap menjadi level 1. Kelebaran bagian parsial abnormal melebihi 20m dilakukan penurunan level kelebaran.\n\nKalau kelebaran maks dan kelebaran min pita baja selisihnya lebih besar dari 20mm, maka dijadikan diturunkan level sebagai kelebaran buruk, tidak perlu mengubah spesifikasi.\n\n--- Aturan Penentuan Kode Tanggung Jawab Cacat Kelebaran ---\n\n• R01 (Kelebaran Tidak Normal Hot Rolling): Temukan data lebar yang diukur saat inspeksi, kelebaran baja dalam laporan baja hitam, sebelum menggulung panas ke dalam tungku. Jika terjadi cacat seperti ini maka yang bertanggung jawab adalah bagian Hot Rolling sebagai kode R01.\n\n• F16-1 (Lebar Pelat Baja Tidak Mencukupi): Temukan tabel ringkasan ukuran pembuatan baja, laporan abnormal, dan data lebar pengukuran sebelum digulung panas ke dalam tungku. Lebar pelat baja lebih rendah dari batas standar, strip baja sempit pada pengerolan lebar penuh tanpa tekanan samping -> Tanggung jawab Pembuatan Baja (F16-1).\n\n• F16-2 (Ketebalan Baja Abnormal): Mengecek ukuran pembuatan baja, tabel ringkasan laporan abnormal, dan data ketebalan aktual sebelum masuk tungku. Sisa stok billet / billet gurinda dibersihkan dengan ketebalan ≤ 196mm, diregangkan saat hot rolling tetapi lebar pengerolan tidak mencukupi sehingga sempit & terdegradasi -> Tanggung jawab Pembuatan Baja (F16-2).\n\n• F18 (Baja Kelebaran Tidak Normal Dibeberapa Bagian): Lebar sempitnya gulungan baja terjadi pada saat selama hot rolling, dan periksa adakah rolling kasar, roll yang bergulir, roll lebar slab baja (mesin vertikal tabel kurva kelebaran, baja yang bergulir selama produksi berbasis tabel kurva). Jika posisi yang sesuai tidak normal, jika terjadi baja seperti ini maka yang bertanggung jawab Di pembuatan baja sebagai kode F18, seperti dalam penilaian normal tanggung jawab R01.",
    "actions": [
      "Perkuat akurasi kontrol batangan baja dan perkuat kemahiran dalam operasi Hot Rolling.",
      "Memperketat pemeriksaan dan penerimaan kualitas slab.",
      "Memastikan suhu pemanasan slab merata, memperkuat pengendalian pendinginan strip baja pada lini rolling, serta menjaga suhu rolling tetap seragam.",
      "Mengatur tekanan samping rol vertikal secara tepat.",
      "Mengatur tegangan pada unit finishing rolling dan coiler secara tepat.",
      "Melakukan kalibrasi alat pengukur lebar untuk mengurangi kesalahan pengukuran."
    ],
    "subCodes": [
      {
        "code": "R01-1",
        "name": "Kelebaran keseluruhan lebar",
        "imageUrl": "/assets/aistudio/20261217_055116_d3c4c014.png",
      },
      {
        "code": "R01-2",
        "name": "Kelebaran keseluruhan sempit",
      },
      {
        "code": "R01-3",
        "name": "Kelebaran kepala ekor sebagian lebar",
      },
      {
        "code": "F16-1",
        "name": "Kelebaran Baja Tidak Mencukupi (Tanggung Jawab Pembuatan Baja)"
      },
      {
        "code": "F16-2",
        "name": "Ketebalan Baja Tidak Mencukupi (Tanggung Jawab Pembuatan Baja)"
      },
      {
        "code": "F18",
        "name": "Baja Kelebaran Tidak Normal Dibeberapa Bagian (Pembuatan Baja)"
      }
    ]
  },
  {
    "code": "R02",
    "name": "Kerusakan Tepi",
    "definition": "Pada tepi strip baja terdapat cekungan berbentuk titik, lipatan, bekas goresan mengilap, tekukan/koyakan, atau tonjolan ke dalam akibat gesekan/benturan pada proses penggulungan.",
    "process": "Penggulung / Coiler",
    "position": "Kedua sisi tepi (edge) strip baja.",
    "causes": [
      "Celah pandu penggulungan (coiler guide) terlalu sempit, sehingga terjadi gesekan berat pada tepi strip baja saat bergeser.",
      "Penggulung macet/tidak berputar lancar atau terdapat benturan fisik pada meja rol/outlet.",
      "Bentuk tepi tidak teratur atau terjadi gesekan antar-gulungan pada jalur pengangkatan."
    ],
    "handling": "",
    "actions": [
      "Melakukan pemeriksaan dan penyesuaian celah pandu gulung (coiler guide) secara berkala.",
      "Memperkuat pengendalian bentuk plat pada proses finishing rolling serta meyakinkan perputaran rol penggulung lancar.",
      "Lakukan pemisahan perlakuan antara Coil Putih dan Coil Hitam sesuai ambang batas kedalaman kecacatan.",
      "Untuk kecacatan R02-1(S), R02-2(S), dan R02-3(S) yang parah/menipis, kirim ke area perbaikan atau mesin pemotong tepi (slitting)."
    ],
    "standardsTable": {
      "title": "Standar Kontrol & Kriteria Penilaian Cacat R02 (Kerusakan Tepi)",
      "headers": [
        "Sub-Kode Cacat",
        "Kriteria Deskripsi & Ukuran Kedalaman Cacat",
        "Tingkat Keparahan",
        "Keputusan Penanganan & Aturan Coil"
      ],
      "rows": [
        [
          "R02-1",
          "Kerusakan pinggir tergores saat mengilap, tidak bermasalah besar",
          "Ringan (L)",
          "Tidak Turun Tingkat (Boleh Masuk Gudang)"
        ],
        [
          "R02-1",
          "Kerusakan pinggir tergores lebih dalam < 0,5 mm",
          "Sedang (M)",
          "Coil Putih: Masuk Gudang | Coil Hitam: Turun Tingkat (Tidak Boleh Masuk Gudang)"
        ],
        [
          "R02-1",
          "Kerusakan pinggir sangat parah berkelanjutan dengan kedalaman > 0,5 mm",
          "Parah (H)",
          "Turun Tingkat Dua"
        ],
        [
          "R02-1",
          "Kerusakan pinggir sangat parah, pinggiran coil menipis / tidak sesuai ukuran tebal",
          "Sangat Parah (S)",
          "Turun Tingkat (Kirim ke Area Slitting / Potong Samping)"
        ],
        [
          "R02-2",
          "Kerusakan pinggir membengkok seperti gelombang ringan, tidak terlalu bengkok",
          "Sedang (M)",
          "Boleh Masuk Gudang"
        ],
        [
          "R02-2",
          "Kerusakan pinggir tergores seperti koyak dengan kedalaman < 2 mm",
          "Parah (H)",
          "Coil Putih: Masuk Gudang | Coil Hitam: Turun Tingkat (Tidak Boleh Masuk Gudang)"
        ],
        [
          "R02-2",
          "Kerusakan pinggir sangat parah (bengkok berat / koyak kedalaman > 3 mm)",
          "Sangat Parah (S)",
          "Turun Tingkat & Letakkan di Tempat Perbaikan"
        ],
        [
          "R02-3",
          "Kerusakan pinggir seperti bintikan kilat dengan kedalaman < 1 mm",
          "Ringan (L)",
          "Diperbolehkan Masuk Gudang"
        ],
        [
          "R02-3",
          "Kerusakan pinggir seperti bintikan kilat dengan kedalaman 1–2 mm",
          "Sedang (M)",
          "Coil Putih: Masuk Gudang | Coil Hitam (jika dalam 2 putaran): Letakkan di Tempat Perbaikan"
        ],
        [
          "R02-3",
          "Kerusakan pinggir menonjol ke dalam dengan kedalaman > 2 mm",
          "Parah (H)",
          "Turun Tingkat (Turun Level)"
        ],
        [
          "R02-3",
          "Kerusakan pinggir menonjol ke dalam dengan kedalaman > 3 mm",
          "Sangat Parah (S)",
          "Turun Tingkat (Tidak Bisa Diperbaiki Lagi)"
        ]
      ]
    },
    "severities": {
      "L": {
        "description": "Tingkat Ringan (R02-1 & R02-3):\n• R02-1: Tergores mengilap, tidak bermasalah besar -> Masuk gudang.\n• R02-3: Bintik kilat kedalaman < 1 mm -> Masuk gudang."
      },
      "M": {
        "description": "Tingkat Sedang (R02-1, R02-2, R02-3):\n• R02-1: Goresan terkerok kedalaman < 0,5 mm -> Coil putih masuk gudang, coil hitam turun tingkat.\n• R02-2: Bengkok gelombang tidak terlalu parah -> Masuk gudang.\n• R02-3: Bintik kilat kedalaman 1–2 mm -> Coil putih masuk gudang, coil hitam (dalam 2 putaran) diletakkan di tempat perbaikan."
      },
      "H": {
        "description": "Tingkat Parah (R02-1, R02-2, R02-3):\n• R02-1: Tergores parah kedalaman > 0,5 mm -> Turun tingkat dua.\n• R02-2: Tergores koyak kedalaman < 2 mm -> Coil putih masuk gudang, coil hitam turun tingkat.\n• R02-3: Tepi menonjol ke dalam kedalaman > 2 mm -> Turun tingkat."
      },
      "S": {
        "description": "Tingkat Sangat Parah (R02-1, R02-2, R02-3):\n• R02-1: Tepi coil menipis tidak sesuai tebal standar -> Turun tingkat.\n• R02-2: Bengkok berat / koyak kedalaman > 3 mm -> Turun tingkat & letakkan di tempat perbaikan.\n• R02-3: Tepi menonjol ke dalam kedalaman > 3 mm -> Turun tingkat (tidak bisa diperbaiki)."
      }
    },
    "subCodes": [
      {
        "code": "R02-1",
        "name": "Sisi Samping Terkikis / Goresan Mengilap",
        "severities": {
          "L": {
            "description": "Tingkat Ringan: Kerusakan pinggir tergores mengilap, tidak bermasalah besar -> Tidak perlu turun tingkat (masuk gudang)."
          },
          "M": {
            "description": "Tingkat Sedang: Kerusakan pinggir tergores lebih dalam < 0,5 mm -> Coil putih diperbolehkan masuk gudang, coil hitam tidak diperbolehkan masuk gudang (turun tingkat)."
          },
          "H": {
            "description": "Tingkat Parah: Kerusakan pinggir sangat parah dengan kedalaman > 0,5 mm -> Wajib turun tingkat dua."
          },
          "S": {
            "description": "Tingkat Sangat Parah: Kerusakan pinggir sangat parah seperti pinggiran coil menipis tidak sesuai ukuran tebalnya -> Harus turun tingkat."
          }
        }
      },
      {
        "code": "R02-2",
        "name": "Sisi Samping Melengkung / Tergores Koyak",
        "severities": {
          "M": {
            "description": "Tingkat Menengah / Sedang: Kerusakan pinggir yang membengkok seperti gelombang tidak terlalu membengkok -> Diperbolehkan masuk gudang."
          },
          "H": {
            "description": "Tingkat Parah: Kerusakan pinggir yang tergores seperti koyak dan kedalaman < 2 mm -> Coil putih diperbolehkan masuk gudang, coil hitam tidak diperbolehkan masuk gudang (turun tingkat)."
          },
          "S": {
            "description": "Tingkat Sangat Parah: Kerusakan pinggir sangat parah seperti bengkok, kerusakan pinggir koyak kedalaman > 3 mm -> Harus diletakkan di tempat perbaikan / turun tingkat."
          }
        }
      },
      {
        "code": "R02-3",
        "name": "Serabut Tepi / Cacat Bintik Kilat & Menonjol Ke Dalam",
        "severities": {
          "L": {
            "description": "Tingkat Ringan: Kerusakan pinggir seperti bintikan kilat dengan kedalaman < 1 mm -> Diperbolehkan masuk gudang."
          },
          "M": {
            "description": "Tingkat Menengah / Sedang: Kerusakan pinggir seperti bintikan kilat dengan kedalaman 1–2 mm -> Coil putih diperbolehkan masuk gudang, coil hitam jika kerusakan dalam 2 putaran harus diletakkan di tempat perbaikan."
          },
          "H": {
            "description": "Tingkat Parah: Kerusakan pinggir yang menonjol ke dalam dengan kedalaman > 2 mm -> Harus diturunkan level (turun tingkat)."
          },
          "S": {
            "description": "Tingkat Sangat Parah: Kerusakan pinggir yang menonjol ke dalam dengan kedalaman > 3 mm -> Harus diturunkan level (turun tingkat, tidak bisa diperbaiki lagi)."
          }
        }
      }
    ]
  },
  {
    "code": "R03",
    "name": "Ketebalan Buruk",
    "definition": "Cacat ketebalan pada roll baja akibat perbedaan suhu yang terlalu besar antara kepala dan ekor baja keluar dari oven, ketidaktepatan keseimbangan sistem gulungan akhir atau kerangka, serta ketegangan saat menggulung yang terlalu besar.",
    "process": "Finishing / Hot Rolling",
    "position": "Bagian kepala, ekor, atau sebagian pada roll baja.",
    "causes": [
      "Perbedaan suhu terlalu besar antara kepala dan ekor baja keluar dari oven.",
      "Keseimbangan antara sistem gulungan akhir atau kerangka tidak tepat.",
      "Ketegangan saat menggulung terlalu besar.",
      "Terjadi segregasi komposisi kimia yang parah pada slab, atau terdapat perbedaan komposisi kimia yang besar pada baja.",
      "Suhu pemanasan slab atau suhu strip baja tidak merata sehingga jejak hitam menjadi parah dan menyebabkan perubahan suhu rolling yang besar.",
      "Ketebalan material masuk dari proses roller kasar mengalami variasi yang besar.",
      "Roll mengalami keausan yang parah atau desain profil roll tidak sesuai.",
      "Tingkat bantalan roll terlalu besar.",
      "Pengaturan kecepatan rolling, tegangan, atau reduksi pada setiap stand finishing rolling tidak sesuai.",
      "Alat pengukur ketebalan memiliki kesalahan pengukuran yang besar.",
      "Sistem pengendalian ketebalan otomatis mengalami gangguan atau tidak bekerja dengan normal."
    ],
    "handling": "Standar Kontrol Ketebalan:\n• Ketebalan roll baja 0–6mm dikontrol ±0.05mm.\n• Ketebalan roll baja > 6mm dikontrol ±0.1mm, untuk memuaskan permintaan dari pelanggan.\n\nKriteria Penilaian & Penanganan:\n• Seluruh roll terlalu tebal atau terlalu tipis: dilakukan perubahan spesifikasi.\n• Ukuran bagian parsial melebihi kisaran pengontrolan: diproses dengan turun tingkat 2.\n• Apabila tidak bisa memuaskan permintaan dari pelanggan maka turun tingkat.\n• Ketebalan Hot Rolling yang menurun dan setelah pencucian asam yang turun tingkat disebut Y03.\n• Apabila terdapat konflik antara ketentuan standar dan persyaratan pelanggan untuk ketebalan, maka persyaratan pelanggan adalah dasar utama untuk penilaian.",
    "actions": [
      "Memperkuat kontrol suhu baja pada oven.",
      "Meningkatkan kemampuan dalam pengoperasian Hot Rolling.",
      "Cacat dengan tingkat keparahan kategori 'Serius' atau lebih tinggi harus ditangani dengan turun tingkat. Cacat pada 30 meter bagian kepala dan ekor coil harus menjadi fokus pengendalian. Apabila ditemukan, wajib segera menginformasikan kepada lini produksi untuk penanganan.",
      "Memastikan komposisi kimia slab seragam.",
      "Mengontrol suhu pemanasan secara ketat agar tetap merata. Periksa kondisi nozzle air bertekanan tinggi untuk descaling serta nozzle air pendingin antar stand, termasuk sudut penyemprotan dan kemungkinan penyumbatan, untuk memastikan pendinginan strip baja berlangsung merata.",
      "Mengendalikan ketebalan pada proses rough rolling secara tepat guna mengurangi fluktuasi ketebalan.",
      "Memeriksa tingkat keausan roll, menggunakan profil roll yang sesuai, serta melakukan penggantian roll secara berkala.",
      "Memperkuat pemeriksaan sebelum pemasangan roll untuk memastikan keovalan (ovality) bantalan roll memenuhi standar yang ditetapkan."
    ],
    "subCodes": [
      {
        "code": "R03-1",
        "name": "Keseluruhan tebal",
      },
      {
        "code": "R03-2",
        "name": "Keseluruhan sempit",
      },
      {
        "code": "R03-3",
        "name": "Ketebalan kepala ekor sebagian abnormal",
      }
    ]
  },
  {
    "code": "R04",
    "name": "Kerusakan Transportasi",
    "definition": "Penyok akibat benturan adalah cacat berupa kerusakan akibat benturan yang muncul pada permukaan, ujung, atau sisi strip baja maupun pelat baja, dengan tingkat kedalaman dan ukuran yang bervariasi serta bentuk yang tidak beraturan.",
    "process": "Crane dan rell berjalan",
    "position": "Bagian tepi pada gulungan.",
    "causes": [
      "Besi gantung crane terjepit dan terjadi kecatatan, gulungan baja tertabrak, jatuh dan bagian sisi tepinya naik atau robek."
    ],
    "handling": "Dilakukan pemeriksaan secara visual, dan kedalaman penyok akibat benturan dapat diukur menggunakan alat ukur yang sesuai. Bekas benturan pada tepi strip baja dinilai berdasarkan standar cacat retak tepi. Penyok akibat benturan pada permukaan pelat/strip baja dinilai berdasarkan standar cacat kerusakan tepi.",
    "actions": [
      "Perkuat kemampuan pengoperasian dan manajemen crane, memperbaiki peralatan, dan pengoperasian dengan terampil."
    ],
    "severities": {
      "L": {
        "description": "Tingkat ringan: saat tertabrak maka tidak ada robek, tidak ada lipatan, kedalaman <1mm, hanya lecet kecil yang bisa keluar dengan baja hitam."
      },
      "M": {
        "description": "Tingkat sedang: bagian tingkat menengah ada yang terlipat, tetapi bagian yang dilipat <45°, dengan endapan logam, kedalaman ≤ 2mm, perlu menginformasikan departemen yang bertanggung jawab untuk dipoles, pada prinsipnya, setelah dipoles dan kirim ke HAPL untuk pencucian asam, bisa sebagian kecil dijadikan baja hitam."
      },
      "H": {
        "description": "Tingkat parah: tingkat serius bagian tabrakan kenampakan bagian terlipat, sudut sisi bagian luar gulungan terlipat > 45°, atau robek. Jika terjadi pada dalam atau luar coil, maka harus diberitahukan kepada bagian departemen yang bertanggung jawab, posisi tengah dipoles, setelah dipoles kirim ke HAPL untuk pencucian asam."
      },
      "S": {
        "description": "Tingkat sangat parah: tingkat parah bagian tabrakan serius ada terlihat jelas robekannya, kedalaman robek > 2mm, terjadi pada bagian dalam dan luar lingkaran maka memberitahu departemen yang bertanggung jawab untuk dipotong, posisi tengah dipoles, setelah dipoles kirim ke HAPL untuk pencucian asam. Jika tidak dapat dipulihkan pada tingkat sedang atau di atas, atau jika ada kerusakan tepi setelah perbaikan, maka harus turun tingkat, dan setelah turun tingkat kirim ke HAPL untuk pencucian asam, Kecatatan yang tingkat menengah atau atas harus diberitahukan kepada departemen yang bertanggung jawab dan berikan surat peringatan."
      }
    }
  },
  {
    "code": "R05",
    "name": "Cembung, Skoliosis",
    "definition": "Ujung atas dan bawah coil baja tidak sejajar, sehingga pada tampilan luar terlihat tonjolan (bagian menonjol) di area tertentu.",
    "process": "Penggulung",
    "position": "Kedua posisi baja gulungan.",
    "causes": [
      "Penggulungan yang buruk, perbedaan jumlah pemotongan di kedua sisi besar, ketidaksejajaran strip baja, kumparan yang tidak dapat diperbaiki, buka terlalu besar atau pusat tidak sejajar, tidak ada ketegangan di pelat, saat gulung balik gulungan tidak sejajar."
    ],
    "handling": "Baja hitam kontrol pengiriman standar cembung ≤ 50mm, Pada kedua sisi ada cembung ≤ 40mm, jika dalam toleransi maka dapat langsung pengiriman baja hitam, hanya lingkaran dalam dan luar yang dapat diperbaiki maka dapat pengiriman baja hitam, sisanya di luar toleransi maka turun tingkat dan kirim ke HAPL untuk pencucian asam.\n\nPabrik pencucian asam melebihi kisaran yang sesuai dalam tabel, bagi yang dapat diperbaiki maka setelah perbaiki tidak turun tingkat dan bisa tingkat 1 masuk ke gudang, melebihi ruang lingkup tersebut dan cembung melebihi 200 mm maka langsung turun tingkat masuk gudang, lebih dari 200mm di tempat perbaikan untuk diperiksa kembali dan beritahu kepada kepala bagian. Cembung yang melebihi standar diperlukan untuk menginformasikan ke bagian produksi.",
    "actions": [
      "Meningkatkan kemampuan kontrol pembukaan SG dan pusat kalibrasi."
    ],
    "standardsTable": {
      "title": "Pengontrolan Pencucian Asam di HAPL",
      "headers": [
        "Posisi Cembung Pada Gulungan Baja",
        "Gulungan Putih / 200S",
        "Gulungan Hitam"
      ],
      "rows": [
        [
          "Hanya dalam 5 putaran (termasuk putaran ke 5)",
          "Dalam 80mm",
          "Dalam 50mm"
        ],
        [
          "Hanya dalam 3 putaran (termasuk putaran ke 3)",
          "Dalam 80mm",
          "Dalam 50mm"
        ],
        [
          "Bagian dalam lebih dari 5 putaran",
          "Dalam 70mm",
          "Dalam 50mm"
        ],
        [
          "Bagian luar lebih dari 3 putaran",
          "Dalam 70mm",
          "Dalam 50mm"
        ],
        [
          "Cembung kedua sisi tepi",
          "Dalam 40mm",
          "Dalam 40mm"
        ]
      ]
    },
    "severities": {
      "L": {
        "description": "Ringan: Cembung ≤ 50mm (satu sisi) atau ≤ 40mm (kedua sisi). Jika dalam toleransi atau hanya lingkaran dalam/luar dapat diperbaiki, dapat langsung pengiriman baja hitam."
      },
      "M": {
        "description": "Sedang: Cembung di luar toleransi baja hitam tetapi masih dalam kisaran standar tabel pengontrolan HAPL. Bagi yang dapat diperbaiki, setelah diperbaiki tidak turun tingkat (bisa tingkat 1 masuk gudang)."
      },
      "H": {
        "description": "Parah: Melebihi kisaran tabel HAPL tetapi cembung ≤ 200mm. Turun tingkat dan kirim ke HAPL untuk pencucian asam, serta beritahu bagian produksi."
      },
      "S": {
        "description": "Sangat Parah: Cembung melebihi 200mm. Langsung turun tingkat masuk gudang, berada di tempat perbaikan untuk diperiksa kembali, dan wajib memberitahukan kepada kepala bagian dan bagian produksi."
      }
    }
  },
  {
    "code": "R06",
    "name": "Roll Baja Longgar",
    "definition": "Coil baja tergulung longgar, sehingga terdapat celah yang terlihat jelas di antara lapisan-lapisan gulungan. Cacat ini disebut coil longgar.",
    "process": "Penggulung",
    "position": "Bagian tepi pada baja.",
    "causes": [
      "Ketegangan yang tidak sesuai selama penggulungan, suhu yang terlalu tinggi selama penggulungan (jika suhu terlalu tinggi, cincin bagian dalam akan longgar), kecepatan penjepit tidak tepat, serta tegangan tidak memadai setelah penggulungan akhir di ujung strip, sehingga saat diangkat tali packing akan putus."
    ],
    "handling": "Lakukan pemeriksaan secara visual terhadap kelonggaran antar lapisan coil. Gulungan yang mengalami kelonggaran sedang/parah perlu dipotong atau dikirim ke HAPL untuk pencucian asam. Setiap kelonggaran yang signifikan wajib dilaporkan ke bagian produksi untuk tindakan pencegahan.",
    "actions": [
      "Kendalikan proses melingkar dengan ketat.",
      "Sesuai dengan standar packing yang baik."
    ],
    "severities": {
      "L": {
        "description": "Tingkat Ringan: Kelonggaran sangat minimal, tidak ada celah berarti antar lapisan."
      },
      "M": {
        "description": "Tingkat Sedang: Ada celah terlihat di antara lapisan. Bagian dalam dan luar putaran yang bisa dipotong dapat dikirim sebagai baja hitam (jika tidak bisa dipotong, kirim ke HAPL untuk pencucian asam). Laporan dari HAPL wajib diteruskan ke bagian produksi untuk pencegahan. Jika terdapat 2 gulungan atau lebih, langsung turun tingkat."
      },
      "H": {
        "description": "Tingkat Parah: Kelonggaran antar lapisan terlihat serius secara visual -> turun tingkat. Bila bagian dalam dan luar putaran setelah dipotong dapat dikirim sebagai baja hitam (jika tidak bisa dipotong, kirim ke HAPL untuk pencucian asam). Di HAPL pencucian asam, bagian dalam dan luar 3 putaran tidak masalah, selain itu turun tingkat dan beritahukan bagian produksi mengenai tingkat kecatatan."
      },
      "S": {
        "description": "Tingkat Sangat Parah: Keseluruhan gulungan mengalami longgar -> turun tingkat dan beritahukan ke bagian produksi untuk pencegahan. Gulungan diletakkan di tempat perbaikan untuk pemeriksaan dan konfirmasi selanjutnya."
      }
    }
  },
  {
    "code": "R07",
    "name": "Bekas Jepitan",
    "definition": "Kerutan terjadi pada penggulungan finishing, lipatan terjadi setelah penggulungan selesai, atau beban berlebih dapat menciptakan tanda pada permukaan. Kebanyakan terjadi karena bentuk strip baja yang buruk, bagian tengahnya bergelombang atau tepi, ketebalan bagian dari strip baja tidak seragam, dan tidak diatur dengan benar.",
    "process": "Penggulungan Finishing / Coiler",
    "position": "Permukaan atas dan bawah strip baja, terutama bagian tengah atau tepi.",
    "causes": [
      "Kerutan terjadi pada penggulungan finishing, lipatan terjadi setelah penggulungan selesai, atau beban berlebih menciptakan tanda pada permukaan.",
      "Bentuk strip baja yang buruk, bagian tengahnya bergelombang atau tepi.",
      "Ketebalan bagian dari strip baja tidak seragam dan tidak diatur dengan benar."
    ],
    "handling": "Hal ini tidak diperbolehkan, wajib memberitahu kepada bagian produksi untuk melakukan pemotongan dari kepala dan ekor, setelah dipotong dan tidak ada kecatatan lain dapat dikirim sebagai baja hitam, jika muncul di tengah gulungan maka turun tingkat dan ditangani pemotongan bagian garis asah dan kirim ke HAPL untuk pencucian asam.",
    "actions": [
      "Menyesuaikan antar bentuk pelat dengan baik.",
      "Menyesuaikan metode dan pendinginan kecepatan HSB sehingga tekanan pada penggulungan finishing berkurang."
    ],
    "severities": {
      "H": {
        "description": "Tingkat Parah: Muncul pada bagian kepala atau ekor. Tidak diperbolehkan, wajib memberitahu bagian produksi untuk pemotongan. Setelah dipotong dan tidak ada kecatatan lain dapat dikirim sebagai baja hitam."
      },
      "S": {
        "description": "Tingkat Sangat Parah: Muncul di posisi tengah gulungan -> turun tingkat dan ditangani pemotongan bagian garis asah serta kirim ke HAPL untuk pencucian asam."
      }
    }
  },
  {
    "code": "R08",
    "name": "Ekor Buruk",
    "definition": "Gelombang tengah dan samping di pelat bagian ekor yang parah, berguling dan pecah di bagian F7-8, suhu lempengan ekor terlalu rendah, dan rusak saat gulungan selesai.",
    "process": "Finishing / Penggulung",
    "position": "Bagian ekor pelat/strip baja.",
    "causes": [
      "Ekor bagian tengah, gelombang bagian tepi sangat parah, terguling dan pecah (F7-8).",
      "Batangan baja yang dikeluarkan suhunya terlalu rendah dan menyebabkan keretakan ketika melalui gulungan mesin."
    ],
    "handling": "• Tingkat Ringan: Bisa dilihat dengan jelas oleh mata dan ada gelombang bagian tengah pada cacat, tidak turun tingkat dan dapat dikirim sebagai kulit hitam.\n• Tingkat Parah atau di atasnya: Terlihat jelas gelombang tengah dan kerutan, berlubang, hancur, dan terlipat. Perlu memberitahukan bagian produksi untuk dipotong. Jika bagian produksi tidak dapat memotongnya, perlu turun tingkat dan kirim ke tempat yang bisa digulung kembali dan dipotong kecacatannya (tidak dapat dikirim sebagai kulit hitam). Catat hasilnya di \"Tabel Record Pemeriksaan Alat Gulung Baja Hot Rolling\".",
    "actions": [
      "Tingkatkan kemampuan kontrol pelat.",
      "Tingkatkan jumlah pemotongan gunting bagian ekor.",
      "Naikkan kecepatan pelat bagian ekor dan hindari penurunan suhu."
    ],
    "severities": {
      "L": {
        "description": "Bisa dilihat dengan jelas oleh mata dan ada gelombang bagian tengah pada cacat, tidak turun tingkat dan dapat dikirim sebagai kulit hitam."
      },
      "H": {
        "description": "Terlihat jelas gelombang tengah dan kerutan, berlubang, hancur, dan terlipat. Perlu memberitahukan bagian produksi untuk dipotong."
      },
      "S": {
        "description": "Jika bagian produksi tidak dapat memotongnya -> Perlu turun tingkat dan kirim ke tempat yang bisa digulung kembali dan dipotong kecacatannya (tidak dapat dikirim sebagai kulit hitam). Catat hasilnya di 'Tabel Record Pemeriksaan Alat Gulung Baja Hot Rolling'."
      }
    }
  },
  {
    "code": "R09",
    "name": "Lipatan",
    "definition": "Kontrol level yang buruk menghasilkan gelombang besar di bagian kepala dan ekor, melipat karena F7-8 bergulir, bentuk strip baja yang buruk, kontrol yang tidak tepat dari tegangan kumparan, kecepatan pelat terlalu tinggi dan kontrol yang tidak tepat dari pengulungan.",
    "process": "Finishing / Penggulung",
    "position": "Bagian kepala, ekor, atau tengah strip baja.",
    "causes": [
      "Kontrol level yang buruk menghasilkan gelombang besar di bagian kepala dan ekor.",
      "Melipat karena F7-8 bergulir, serta bentuk strip baja yang buruk.",
      "Kontrol tidak tepat dari tegangan kumparan, kecepatan pelat terlalu tinggi, dan kontrol tidak tepat dari pengulungan."
    ],
    "handling": "Hal ini tidak diperbolehkan untuk terjadi. Ada yang sangat parah. Hanya bagian kepala dan ekor setelah dipotong dapat dikirim sebagai baja hitam. Jika di posisi bagian tengah terjadi dan dari bagian produksi tidak dapat potong maka turun tingkat. Kirim ke bagian tempat gulung kembali dan bagian cacatnya dipotong. Terjadinya kecacatan lipatan mesti tepat waktu beritahu ke bagian produksi untuk pencengahan.",
    "actions": [
      "Tingkatkan kemampuan kontrol leveling.",
      "Atur kecepatan strip baja yang sesuai dan tegangan yang tepat."
    ],
    "severities": {
      "H": {
        "description": "Tingkat Parah: Lipatan terjadi di bagian kepala atau ekor. Wajib dipotong; setelah dipotong dan bebas cacat lain dapat dikirim sebagai baja hitam."
      },
      "S": {
        "description": "Tingkat Sangat Parah: Lipatan terjadi di posisi bagian tengah dan tidak dapat dipotong lini produksi -> turun tingkat. Kirim ke bagian tempat gulung kembali (re-coiling) untuk dipotong bagian cacatnya, serta beritahu bagian produksi tepat waktu untuk pencegahan."
      }
    }
  },
  {
    "code": "R10",
    "name": "Bekas Gerigi",
    "definition": "Permukaan strip baja secara lokal terdapat cekungan, bekas gerigi, atau abrasi akibat gesekan, kelonggaran gulungan, atau penyusunan kecepatan conveyor yang tidak seimbang.",
    "process": "Penggulung / Meja Inspeksi",
    "position": "Bagian tepi strip baja pada ujung kepala, ekor, atau bagian dalam coil baja.",
    "causes": [
      "Gulungan baja bagian dalam gulungan menyusut dan bergeser karena kelonggaran dan dengan demikian menyebabkan cacat.",
      "Kecepatan melewati pelat tidak dapat dicocokkan dengan kecepatan penggulungan baja (biasanya kecepatan strip kurang dari kecepatan konveyor).",
      "Gesekan antara pelat baja dan pelat baja selama proses manufaktur.",
      "Pelat baja dalam kontak dengan benda asing.",
      "Roller konveyor tidak berputar."
    ],
    "handling": "Kriteria Penilaian & Penanganan:\n• Bagi yang tingkat ringan dan sedang dicatat saja dan tidak perlu turun tingkat, serta butuh beritahu kepada bagian produksi untuk pencegahan dan dapat dikirim sebagai kulit hitam.\n• Bagi yang tingkat parah atau lebih serius maka perlu turun tingkat. Beritahukan kepada bagian produksi untuk pencegahan, kirim ke HAPL untuk pencucian asam.\n\nAturan Khusus Pelanggan YWI:\n• Khusus pelanggan YWI, R10 semua tingkat H dan dikontrol secara ketat.\n• Wajib memotong bagian ekor 3 lingkaran setelah melakukan inspeksi. Jika R10 masih ada, maka lanjutkan pemotongan sampai R10 hilang.",
    "actions": [
      "Perhatikan bahwa kecepatan jalur produksi dicocokkan dan kecepatan strip baja dipertimbangkan.",
      "Tegangan penggulungan harus lebih besar dari tegangan untuk pembukaan gulungan.",
      "Perhatikan kemulusan permukaan roller."
    ],
    "severities": {
      "L": {
        "description": "Tingkat Ringan: Warna ada sedikit berbeda. Dicatat saja dan tidak perlu turun tingkat, beritahukan bagian produksi untuk pencegahan, dapat dikirim sebagai kulit hitam."
      },
      "M": {
        "description": "Tingkat Sedang: Warna terlihat jelas berbeda tetapi tidak jelas berkarat. Dicatat saja dan tidak perlu turun tingkat, beritahukan bagian produksi untuk pencegahan, dapat dikirim sebagai kulit hitam."
      },
      "H": {
        "description": "Tingkat Parah / Lebih Serius: Keparahan karat kecil, mengelupas permukaan papan, akumulasi material, bagian bekas bergerigi yang besar, atau terasa parah dengan tangan yang sebagian besar mengandung karat -> Perlu turun tingkat. Beritahukan bagian produksi untuk pencegahan, kirim ke HAPL untuk pencucian asam. (Khusus YWI: Semua R10 wajib dikontrol sebagai tingkat H, potong bagian ekor 3 lingkaran, jika masih ada lanjutkan pemotongan sampai R10 hilang)."
      }
    }
  },
  {
    "code": "R11",
    "name": "Goresan Hot Rolling",
    "definition": "Goresan atau abrasi mekanis pada permukaan strip baja akibat gesekan, ketidaksesuaian kecepatan roller/conveyor, peralatan rusak, atau pengerokan benda asing keras.",
    "process": "Finishing / Hot Rolling",
    "position": "Permukaan atas dan bawah strip baja (sepanjang atau tegak lurus arah rolling).",
    "causes": [
      "Bagian dari roll yang mengantar strip baja tidak bergulung, kecepatan strip baja tidak dapat disesuaikan, mengakibatkan tergelincirnya roller dan strip baja (biasanya kecepatan strip lebih besar dari kecepatan konveyor).",
      "Goresan tegak lurus dengan arah rolling biasanya datang ketika coiler dihapus, atau ketika mengeluarkan gulungan baja dan meletakkan ke barisan gulungan.",
      "Peralatan rusak menyebabkan kontak dengan permukaan strip.",
      "Pelat yang membersihkan air bersentuhan dengan permukaan strip baja terlalu ketat.",
      "Dalam proses produksi, pelat baja ada masuk benda asing keras.",
      "Ketegangan penggulungan roda terluka karena ada gesekan dari roda dan strip baja.",
      "Pada peralatan jalur rol kerja, pelat pemandu samping, pelat pelindung, dan peralatan lainnya terdapat sudut tajam."
    ],
    "handling": "SOP Penanganan Cacat R11 (Goresan):\n\n• Tingkat 1 (Pengiriman Normal / Tingkat 1):\n  - Goresan Sedang (M) yang tidak terasa saat disentuh dan panjang goresan ≤ 10% dari panjang gulungan -> Catat kualitas, tidak perlu turun tingkat.\n\n• Tingkat 2 (Penurunan Tingkat / Evaluasi QC):\n  - Goresan Sedang (M) dengan panjang > 10% dari panjang gulungan. Jika terjadi pada ≥ 5 gulungan dalam satu shift -> Lakukan penurunan tingkat.\n  - Goresan Parah (H) yang terasa disentuh atau berkarat dengan total panjang > 15 meter -> Lakukan penurunan tingkat.\n  - Goresan Sangat Parah (S) yang sangat dalam atau padat dengan total panjang > 10 meter -> Lakukan penurunan tingkat.\n\n--- TINDAKAN PERBAIKAN & PENCEGAHAN QM ---\nUntuk mencegah terjadinya cacat R11, tarik kepala untuk mengonfirmasi persyaratan:\n1. Pemeriksaan kecacatan R11 pada shift dipastikan sama seriusnya dengan jumlah meter yang terdegradasi, dan langsung degradasi, tanpa perlu menarik kepala untuk mengonfirmasi.\n2. Persyaratan untuk menarik kepala dari goresan di kepala:\n   - Derajat tercapai, tetapi jumlah meter yang terdegradasi tidak tercapai. (Perlu untuk memastikan apakah meteran bagian layar konsisten dengan meteran gulungan sebenarnya).\n   - Bentuk dugaan goresan di kepala harus dikonfirmasi. (Konfirmasi perbedaan bentuk cacat).\n   - Konfirmasikan tingkat goresan di kepala. (Konfirmasikan tingkat dan jumlah meter).\n   * Dalam tiga kasus di atas, jika 3 gulungan terjadi sesekali atau terus menerus, penggeser harus dikonfirmasi.\n3. Dalam kondisi produksi normal, tidak ada R11 dibagian inspeksi layar, dan setiap shift perlu menarik 1 gulungan kepala secara normal untuk memastikan kualitas permukaan.\n4. Ketika R11 terjadi, tingkat sebenarnya yang dapat dikonfirmasi oleh inspeksi harus memanggil untuk inspeksi dan dikonfirmasi tingkat kecacatan.\n5. Untuk yang dicurigai dan yang tidak dapat dikonfirmasi, letak tempat pendinginan dan kualitas permukaan pengawetan harus diatur.\n6. Bentuk cacat R11 dan bentuk fisik yang telah dikonfirmasi oleh foreman yang disebutkan di atas, Kumpulkan semua gambarnya dan jadikan sebagai materi pelatihan PPT.",
    "actions": [
      "Sesuaikan kecepatan gulungan mesin pada konveyor dan sesuaikan dengan strip bajanya.",
      "Sesuaikan jarak antara pelat pembersih air dengan permukaan strip baja.",
      "Periksa dan ganti/poles gulungan mesin yang aus atau rusak.",
      "Pastikan semua permukaan peralatan yang bersentuhan dengan strip baja halus dan tidak bermata tajam.",
      "QM Preventif 1: Jika pemeriksaan R11 pada shift dipastikan sama seriusnya dengan meter terdegradasi, langsung lakukan degradasi tanpa perlu tarik kepala.",
      "QM Preventif 2: Tarik kepala dari goresan di kepala jika: (a) Derajat tercapai tapi meter terdegradasi belum tercapai; (b) Bentuk dugaan goresan di kepala perlu dikonfirmasi; (c) Konfirmasi tingkat & jumlah meter. Jika 3 gulungan terjadi sesekali/kontinu, konfirmasi penggeser.",
      "QM Preventif 3: Dalam kondisi produksi normal tanpa R11 di layar, setiap shift wajib menarik 1 gulungan kepala secara normal untuk memastikan kualitas permukaan.",
      "QM Preventif 4: Saat R11 terjadi, panggil tim inspeksi untuk mengonfirmasi tingkat kecacatan sebenarnya.",
      "QM Preventif 5: Untuk lokasi mencurigakan / belum pasti, atur tempat pendinginan dan kualitas permukaan pengawetan (pickling).",
      "QM Preventif 6: Kumpulkan seluruh foto bentuk cacat R11 fisik yang dikonfirmasi foreman sebagai materi pelatihan PPT."
    ],
    "standardsTable": {
      "title": "Standar Kontrol & Tingkatan Cacat R11 (Goresan)",
      "headers": [
        "Tingkat Kecacatan",
        "Standar Kontrol",
        "Tingkatan"
      ],
      "rows": [
        [
          "R11 (Goresan) / Sedang (M)",
          "Permukaan atas dan bawah terdapat goresan yang terputus-putus atau berlanjut, terlihat jelas dengan mata, tidak terasa saat disentuh, dan panjang goresan tidak melebihi 10% dari panjang gulungan.",
          "Tingkat 1"
        ],
        [
          "R11 (Goresan) / Sedang (M)",
          "Permukaan atas dan bawah terdapat goresan yang terputus-putus atau berlanjut, terlihat jelas dengan mata, tidak terasa saat disentuh, dan panjang goresan melebihi 10% dari panjang gulungan. Jika terjadi pada 5 gulungan atau lebih dalam satu shift, lakukan penurunan tingkat.",
          "Tingkat 2"
        ],
        [
          "R11 (Goresan) / Parah (H)",
          "Permukaan atas dan bawah terdapat goresan parah yang berlanjut atau terputus-putus, terasa saat disentuh atau masih terdapat karat setelah pengamplasan. Total panjang goresan melebihi 15 meter, lakukan penurunan tingkat.",
          "Tingkat 2"
        ],
        [
          "R11 (Goresan) / Sangat Parah (S)",
          "Permukaan atas dan bawah terdapat goresan yang sangat dalam, sangat terasa saat disentuh, atau tersebar padat di seluruh permukaan. Total panjang goresan melebihi 10 meter, lakukan penurunan tingkat.",
          "Tingkat 2"
        ]
      ]
    },
    "severities": {
      "M": {
        "description": "• Tingkat 1: Permukaan atas dan bawah terdapat goresan yang terputus-putus atau berlanjut, terlihat jelas dengan mata, tidak terasa saat disentuh, dan panjang goresan tidak melebihi 10% dari panjang gulungan.\n• Tingkat 2: Goresan terputus-putus/berlanjut > 10% dari panjang gulungan. Jika terjadi pada 5 gulungan atau lebih dalam satu shift -> Lakukan penurunan tingkat."
      },
      "H": {
        "description": "Tingkat 2: Permukaan atas dan bawah terdapat goresan parah yang berlanjut atau terputus-putus, terasa saat disentuh atau masih terdapat karat setelah pengamplasan. Total panjang goresan melebihi 15 meter -> Lakukan penurunan tingkat."
      },
      "S": {
        "description": "Tingkat 2: Permukaan atas dan bawah terdapat goresan yang sangat dalam, sangat terasa saat disentuh, atau tersebar padat di seluruh permukaan. Total panjang goresan melebihi 10 meter -> Lakukan penurunan tingkat."
      }
    }
  },
  {
    "code": "R13",
    "name": "Bekas Roll",
    "definition": "Cacat berbentuk tonjolan atau bekas pada permukaan strip baja yang tersebar secara berkala akibat kerusakan pada gulungan mesin.",
    "process": "Finishing / Hot Rolling",
    "position": "Permukaan atas dan bawah strip baja.",
    "causes": [
      "Gulungan mesin F1 sampai F8 dan permukaan gulungan mesin lainnya rusak.",
      "Saat berguling menyebabkan permukaan strip baja ada yang timbul/menonjol.",
      "Gulungan mesin F8 yang menimbulkan kecatatan berkelanjutan dengan jarak: 2030mm.",
      "Terdapat benda asing yang menempel pada permukaan roll."
    ],
    "handling": "Kriteria Penilaian & Penanganan:\n• Ketika terjadi bekas roll, wajib memberitahukan kepada bagian produksi untuk pencegahan.\n• Tingkat Ringan (L): Terlihat jelas dan tidak terasa saat disentuh dengan tangan -> Dicatat saja, tidak perlu turun tingkat, dapat dikirim sebagai kulit hitam.\n• Tingkat Sedang (M): Tidak terasa saat disentuh dengan tangan dan terlihat jelas -> Dicatat saja, tidak perlu turun tingkat. Catatan: Mulai dari tingkat sedang ke atas tidak dapat dikirim sebagai kulit hitam, melainkan dikirim ke HAPL untuk pencucian asam.\n• Tingkat Parah (H): Terlihat jelas dan terasa saat disentuh dengan tangan -> Wajib turun tingkat, kirim ke HAPL untuk pencucian asam.\n• Tingkat Sangat Parah (S): Bekas roll sangat parah/menonjol, berulang secara intensif atau merusak struktur permukaan -> Wajib turun tingkat / diversi / dinyatakan afkir (scrap), serta wajib segera menghentikan lini dan mengganti roll.\n• Catatan Tambahan: Bentuk titik kecil dan mengkilat R13 dapat masuk gudang tingkat 1.",
    "actions": [
      "Ganti gulungan mesin.",
      "Kurangi benda asing di tempat produksi.",
      "Melakukan pemeriksaan kualitas permukaan roll secara berkala dan pembersihan rutin."
    ],
    "severities": {
      "L": {
        "description": "Tingkat Ringan: Terlihat jelas dan tidak terasa saat disentuh dengan tangan -> Dicatat saja dan tidak perlu turun tingkat, dapat dikirim sebagai kulit hitam."
      },
      "M": {
        "description": "Tingkat Sedang: Tidak terasa saat disentuh dengan tangan dan terlihat jelas -> Dicatat saja, tidak perlu turun tingkat. Mulai dari tingkat sedang ke atas tidak dapat dikirim sebagai kulit hitam, melainkan dikirim ke HAPL untuk pencucian asam."
      },
      "H": {
        "description": "Tingkat Parah: Terlihat jelas dan terasa saat disentuh dengan tangan -> Wajib turun tingkat, kirim ke HAPL untuk pencucian asam. (Perlu pemberitahuan bagian produksi untuk pencegahan)."
      },
      "S": {
        "description": "Tingkat Sangat Parah: Bekas roll sangat parah/menonjol, terus-menerus merusak permukaan strip baja -> Wajib turun tingkat / diversi / afkir (scrap), segera hentikan lini dan ganti roll."
      }
    }
  },
  {
    "code": "R18",
    "name": "Rolling Objek Asing",
    "definition": "Pada bagian lokal permukaan strip baja terdapat benda asing seperti kawat tepi, serpihan besi dari peralatan, bahan tahan api furnace, atau benda asing lainnya yang jatuh dan tertekan saat pengerolan.",
    "process": "Finishing / Furnace",
    "position": "Permukaan atas dan bawah strip baja.",
    "causes": [
      "Ada bahan yang jatuh ke slab baja di furnace, benda asing lainnya jatuh di permukaan batangan baja dan digulung.",
      "Akibat getaran pada stand rolling selama proses produksi, benda asing di antara stand jatuh dan tertekan ke permukaan strip baja."
    ],
    "handling": "Penanganan Standar (Umum):\n• Pada bagian kepala di bawah 15m: Perlu dicatat.\n• Bagian kepala di atas 15m sampai 17m: Harus masuk ke tempat perbaikan untuk potong R18 sampai batas diameter.\n• Bagian kepala di atas 17m: Perlu masuk ke tempat penggulungan ulang (striping) untuk potong cacat R18.\n• Bagian ekor terjadi kecatatan rolling benda asing: Perlu dipotong, catat kualitasnya tanpa turun tingkat, setelah dipotong dapat dikirim tingkat 1 masuk gudang.\n\nAturan Khusus Pelanggan YWI:\n• Pada bagian kepala di bawah 5m: Perlu dicatat JYQC.\n• Bagian kepala di atas 5m sampai 7m: Harus masuk ke tempat perbaikan untuk potong R18 sampai batas diameter.\n• Bagian kepala di atas 7m: Perlu masuk ke tempat penggulungan ulang (striping) untuk potong cacat R18.\n• Bagian ekor terjadi kecatatan rolling benda asing: Perlu dipotong, catat kualitasnya tanpa turun tingkat, setelah dipotong dapat dikirim tingkat 1 masuk gudang.",
    "actions": [
      "Meningkatkan stabilitas bahan tahan api pada furnace.",
      "Meningkatkan kontrol dan cara penanganan strip baja untuk mencegah munculnya benda asing.",
      "Melakukan pemeriksaan dan pembersihan kondisi peralatan secara berkala.",
      "Mengontrol bentuk pelat dengan baik untuk mengurangi getaran selama proses produksi."
    ],
    "severities": {
      "M": {
        "description": "Tingkat Sedang: Terlihat oleh mata dengan jelas, tidak ada bentuk yang melengkung ke dalam dengan jelas."
      },
      "H": {
        "description": "Tingkat Parah / Serius:\n• Parah: Terlihat oleh mata dengan jelas, terdapat bentuk yang melengkung ke dalam.\n• Serius: Terlihat oleh mata dengan jelas, terdapat bentuk yang melengkung ke dalam yang besar.\n-> Penanganan potong meter pada kepala/ekor sesuai aturan standar (<15m catat, 15-17m potong di area perbaikan, >17m potong di striping/penggulungan ulang) dan aturan khusus YWI (<5m catat JYQC, 5-7m potong area perbaikan, >7m potong di striping)."
      }
    }
  },
  {
    "code": "R19",
    "name": "Rolling Kulit Besi Oksida",
    "definition": "Selama pengerolan panas, kondisi oven yang buruk, pembersihan kerak air bertekanan tinggi kurang sempurna, pemanasan berlebih, atau keausan/kerusakan gulungan mesin menyebabkan kulit besi oksida tertekan masuk ke permukaan strip baja.",
    "process": "Oven / Rolling Kasar / Finishing",
    "position": "Permukaan atas dan bawah strip baja (dapat menutupi seluruh panjang dan lebar, atau di sepanjang strip baja sempit).",
    "causes": [
      "Kondisi oven yang buruk, tidak menghilangkan kulit yang berkarat (cacat dapat menutupi seluruh panjang dan lebar strip baja).",
      "Pengaturan yang tidak benar dari tangki air tekanan tinggi, tidak tersusun dengan benar saat keluar dari oven (cacat muncul sepanjang strip baja sempit).",
      "Batangan baja dipoles terlalu dalam.",
      "Kontrol tekanan tungku pemanas tidak tepat, waktu pemanasan terlalu lama, atau suhu terlalu tinggi.",
      "Keterlambatan dari mesin yang menyebabkan baja dingin saat berada di konveyor.",
      "Penggunaan gulungan mesin terlalu lama sehingga timbul kerusakan parah pada gulungan mesin, atau bahan gulungan mesin buruk.",
      "Keausan bagian tepi rol kerja terlalu besar atau pendinginan rol kurang efektif."
    ],
    "handling": "Kriteria Penilaian & Penanganan:\n• Tingkat Sedang: Bagian permukaannya sedikit bersisik 2 lapis -> Tidak turun tingkat, dicatat saja. Wajib memberitahukan kepada bagian produksi untuk pencegahan dan dapat dikirim sebagai kulit hitam.\n• Tingkat Parah: Terlihat dengan mata bersisik 2 lapis >50% karat pada permukaan atau dipoles, sebagian besar berkarat mulai 300 bagian tepi, atau setelah dipoles bagian lengkungan ke dalamnya mengandung karat dengan luas sangat besar -> Wajib turun tingkat, beritahukan kepada bagian produksi untuk pencegahan, dan kirim ke HAPL untuk pencucian asam.",
    "actions": [
      "Kontrol pemanasan waktu dan perubahan suhu di oven (dianjurkan perlakuan pendinginan oven ketika waktu pemanasan terlalu lama).",
      "Sebelum penggunaan mesin dibuka, pastikan air tekanan tinggi untuk menghilangkan karat mengalir dengan lancar.",
      "Menambahkan beberapa kali proses pembersihan karat agar hasil lebih sempurna (perhatikan risiko pendinginan terlalu cepat yang membuat mesin sulit meratakan, tanda getaran, ekor buruk, atau motor trip).",
      "Kontrol yang tepat dari tekanan tungku atau jumlah oksigen.",
      "Ketika batangan baja dipoles, disarankan pada bagian terakhir dari penggilingan.",
      "Gunakan gulungan kimia dan gulungan mesin yang berkualitas lebih baik serta tingkatkan pelumas gulungan mesin."
    ],
    "severities": {
      "M": {
        "description": "Tingkat Sedang: Bagian permukaannya sedikit bersisik 2 lapis -> Tidak turun tingkat, dicatat saja, beritahukan bagian produksi untuk pencegahan, dapat dikirim sebagai kulit hitam."
      },
      "H": {
        "description": "Tingkat Parah:\n• Terlihat dengan mata bersisik 2 lapis >50% karat pada permukaan atau dipoles, atau sebagian besar berkarat mulai 300 bagian tepi.\n• Setelah dipoles, bagian lengkungan ke dalamnya mengandung karat dengan luas sangat besar.\n-> Wajib turun tingkat, beritahukan bagian produksi untuk pencegahan, kirim ke HAPL untuk pencucian asam."
      }
    }
  },
  {
    "code": "R20",
    "name": "Bekas Pengelupasan Kulit Oksida",
    "definition": "Kerak atau skala oksida besi yang tertekan masuk dan terkelupas membentuk lubang atau garis pengelupasan akibat nosel descaling tersumbat atau skala oksida yang terlalu tebal selama penggulungan panas.",
    "process": "Tungku Pemanas / Descaling / Hot Rolling",
    "position": "Permukaan atas dan bawah strip baja.",
    "causes": [
      "Satu atau lebih nozel tersumbat (pembersihan karat tidak bagus).",
      "Skala oksida yang terlalu tebal selama penggulungan panas.",
      "Permukaan pelat awal terdapat retakan memanjang yang parah.",
      "Waktu berada di bagian suhu tinggi tungku pemanas terlalu lama sehingga kerak sulit dibersihkan."
    ],
    "handling": "Standar Manajemen & Kriteria Penilaian Cacat R20\n\nR20-2 (Bentuk Putih Berkelanjutan/Mirip S03 dan Pengelupasan/Lubang Kecil Garis Hitam Tegak Lurus Teratur)\nTerdapat garis-garis hitam berskala besar yang berbentuk secara teratur pada kerak oksida. Foto tampilan layar inspeksi dan kirim ke grup umpan balik untuk bagian produksi untuk melakukan perbaikan, serta catat keterangan sebagai R20-2.\n\nR20-4 (Skala Besar pada Layar Inspeksi)\nCacat muncul pada layar berupa garis hitam atau bentuk pengelupasan putih. Foto bagian layar, kirim ke grup umpan balik bagian produksi untuk perbaikan, dan catat keterangan sebagai R20-4.\n\nKetentuan Umum & Tugas Rutin Harian\nSelain kondisi kriteria di atas, kecacatan R20 lainnya HANYA DICATAT dan TIDAK TURUN TINGKAT. Karyawan dan petugas inspeksi layar wajib melakukan pengecekan harian terhadap gulungan baja yang diturunkan tingkatnya akibat kerak oksida serta menyimpan foto perbandingan sebagai data akumulasi untuk mengoptimalkan standar penilaian R20 di masa mendatang.",
    "actions": [
      "Kontrol waktu dan suhu tungku, tingkatkan pembuangan karat.",
      "Petugas inspeksi layar mengecek kriteria tingkatan cacat untuk tindakan penurunan tingkat.",
      "Jika tingkat Parah (H), lakukan penurunan tingkat, foto layar & kirim ke grup produksi.",
      "Jika muncul skala besar pada layar (>10% panjang gulungan), tetapkan tingkat Parah (H), lakukan penurunan tingkat, foto layar & kirim ke grup produksi.",
      "Untuk kondisi di luar kriteria penurunan tingkat, catat kecacatan tanpa penurunan tingkat.",
      "Karyawan & petugas inspeksi layar harian wajib mengecek gulungan yang diturunkan tingkatnya akibat kerak oksida putih (kulit putih) & menyimpan foto perbandingan untuk akumulasi data optimasi standar R20."
    ],
    "standardsTable": {
      "title": "Standar Kontrol & Kriteria Penilaian Cacat R20 (Inspeksi Layar)",
      "headers": [
        "Kode Cacat",
        "Bentuk Cacat & Ukuran Standar",
        "Tingkat Keparahan",
        "Keputusan Penanganan"
      ],
      "rows": [
        [
          "R20-2",
          "Bentuk putih berkelanjutan / mirip S03 + pengelupasan/lubang kecil: Panjang ≤ 5,0 m terdapat 5 bagian atau lebih (≥ 5 bagian)",
          "Sedang (M)",
          "Turun Tingkat (Downgrade)"
        ],
        [
          "R20-2",
          "Bentuk putih berkelanjutan / mirip S03 + pengelupasan/lubang kecil: Panjang > 5,0 m s/d ≤ 10,0 m terdapat 2 bagian atau lebih (≥ 2 bagian)",
          "Parah (H)",
          "Turun Tingkat (Downgrade)"
        ],
        [
          "R20-2",
          "Bentuk putih berkelanjutan / mirip S03 + pengelupasan/lubang kecil: Panjang > 10,0 m",
          "Sangat Parah / Serius (S)",
          "Langsung Turun Tingkat (Downgrade)"
        ],
        [
          "R20-2",
          "Garis hitam berskala besar yang berbentuk teratur: Total panjang > 10% dari panjang gulungan. Foto layar & kirim ke grup",
          "Parah (H)",
          "Turun Tingkat (Downgrade)"
        ],
        [
          "R20-4",
          "Cacat muncul di layar berupa garis hitam / bentuk putih pengelupasan kulit: Panjang keseluruhan ≤ 10% dari panjang gulungan",
          "Sedang (M)",
          "Hanya Dicatat & Dipantau (Tidak Turun Tingkat)"
        ],
        [
          "R20-4",
          "Cacat muncul skala besar di layar berupa garis hitam / bentuk putih pengelupasan kulit: Panjang berkelanjutan > 10% s/d ≤ 20% panjang gulungan. Foto layar & kirim ke grup",
          "Parah (H)",
          "Turun Tingkat (Downgrade)"
        ],
        [
          "R20-4",
          "Cacat muncul sangat masif di layar berupa garis hitam / bentuk putih pengelupasan kulit: Panjang berkelanjutan > 20% panjang gulungan. Foto layar & kirim ke grup",
          "Sangat Parah / Serius (S)",
          "Langsung Turun Tingkat (Downgrade)"
        ],
        [
          "Ketentuan Umum",
          "Di luar kriteria ambang batas penurunan tingkat di atas",
          "Ringan / Sedang",
          "Hanya Dicatat, Tidak Turun Tingkat"
        ]
      ]
    },
    "severities": {
      "M": {
        "description": "Tingkat Sedang (R20-2 & R20-4):\n• R20-2: Bentuk putih berkelanjutan / mirip S03 dengan pengelupasan/lubang kecil, panjang ≤ 5,0 m jika terdapat 5 bagian atau lebih (≥ 5 bagian) -> Turun tingkat.\n• R20-4: Cacat muncul pada layar berupa garis hitam/pengelupasan putih dengan panjang keseluruhan ≤ 10% -> Hanya dicatat & dipantau."
      },
      "H": {
        "description": "Tingkat Parah (R20-2 & R20-4):\n• R20-2: Panjang > 5,0 m s/d ≤ 10,0 m terdapat 2 bagian atau lebih (≥ 2 bagian) -> Turun tingkat.\n• R20-2: Garis hitam tegak lurus teratur dengan total panjang > 10% -> Turun tingkat, foto layar & kirim ke grup umpan balik produksi.\n• R20-4: Cacat muncul skala besar pada layar (> 10% s/d ≤ 20% panjang gulungan) -> Turun tingkat, foto layar & kirim ke grup umpan balik produksi."
      },
      "S": {
        "description": "Tingkat Serius / Sangat Parah (R20-2 & R20-4):\n• R20-2: Panjang kecacatan > 10,0 m -> Langsung turun tingkat.\n• R20-4: Cacat muncul sangat masif pada layar (> 20% panjang gulungan) -> Langsung turun tingkat, foto layar & kirim ke grup umpan balik produksi."
      }
    },
    "subCodes": [
      {
        "code": "R20-2",
        "name": "Bekas Pengelupasan Kulit Oksidasi Berkelanjutan / Garis Hitam Teratur",
        "description": "Bentuk putih berkelanjutan/mirip S03 disertai pengelupasan/lubang kecil, atau garis-garis hitam tegak lurus teratur pada kerak oksida.",
        "severities": {
          "M": {
            "description": "Panjang kecacatan ≤ 5,0 m terdapat ≥ 5 bagian -> Turun tingkat."
          },
          "H": {
            "description": "Panjang kecacatan > 5,0 m s/d ≤ 10,0 m terdapat ≥ 2 bagian, ATAU garis hitam teratur dengan total panjang > 10% -> Turun tingkat, foto layar & kirim ke grup produksi."
          },
          "S": {
            "description": "Panjang kecacatan > 10,0 m -> LANGSUNG TURUN TINGKAT."
          }
        }
      },
      {
        "code": "R20-4",
        "name": "Bekas Pengelupasan Kulit Oksidasi Skala Besar (Layar Inspeksi)",
        "description": "Cacat muncul secara skala besar pada layar inspeksi berupa garis hitam atau bentuk pengelupasan kulit putih.",
        "severities": {
          "M": {
            "description": "Panjang keseluruhan ≤ 10% dari panjang gulungan baja -> Hanya dicatat & dipantau untuk pencegahan (tidak turun tingkat)."
          },
          "H": {
            "description": "Panjang keseluruhan berkelanjutan > 10% s/d ≤ 20% dari panjang gulungan baja -> Turun tingkat, foto bagian layar & kirim ke grup untuk perbaikan bagian produksi, catat R20-4."
          },
          "S": {
            "description": "Panjang keseluruhan berkelanjutan > 20% dari panjang gulungan baja -> Langsung turun tingkat, foto bagian layar & kirim ke grup untuk perbaikan bagian produksi, catat R20-4."
          }
        }
      }
    ]
  },
  {
    "code": "R23",
    "name": "Objek Lampiran",
    "definition": "Cacat berupa bagian yang melengkung ke dalam (cekungan) secara berkelanjutan atau terputus pada permukaan strip baja akibat lembaran logam/benda asing yang melekat pada gulungan mesin, pemotong buruk, atau kerusakan gulungan finishing.",
    "process": "Finishing / Hot Rolling",
    "position": "Permukaan atas dan bawah strip baja.",
    "causes": [
      "Setelah ekor buruk, lembaran logam atau benda asing melekat pada permukaan gulungan mesin atau permukaan gulungan mesin lainnya dan permukaan strip baja, terdapat bagian yang melengkung ke dalam secara berkelanjutan.",
      "Alat pemotong buruk dan melekat sisa kotoran.",
      "Gulungan mesin ada yang rusak.",
      "Penundaan bergulir.",
      "Bentuk batangan baja yang buruk dan kerusakan pada gulungan finishing."
    ],
    "handling": "Kriteria Penilaian & Penanganan:\n• Tingkat Sedang (M): Terlihat jelas saat dilihat dengan mata dan terdapat bagian yang melengkung ke dalam, tidak terasa jelas saat dipegang dengan tangan -> Perlu dicatat dan tidak turun tingkat, beritahu kepada bagian produksi untuk pencegahan, dapat dikirim sebagai kulit hitam.\n• Tingkat Parah (H): Terlihat jelas dengan mata, ada yang melengkung ke dalam dan terasa lebih dalam saat dipegang dengan tangan -> Perlu turun tingkat, beritahu bagian produksi untuk pencegahan, tidak bisa dikirim sebagai kulit hitam, kirim ke HAPL untuk pencucian asam.\n• Tingkat Serius (S): Terdapat bagian melengkung yang besar dan sangat dalam serta muncul di area yang luas -> Perlu turun tingkat, beritahu bagian produksi untuk pencegahan, tidak bisa dikirim sebagai kulit hitam, kirim ke HAPL untuk pencucian asam.",
    "actions": [
      "Ganti gulungan mesin dan periksa kondisi gulungan mesin secara berkala.",
      "Lakukan pemolesan pada saat tidak ada penggantian gulungan mesin.",
      "Perbaiki pisau pemotong untuk membuatnya lebih tajam dan lebih mudah untuk memotong kepala dan ekor strip baja.",
      "Sesuaikan leveling untuk membuat bentuk strip baja yang baik."
    ],
    "severities": {
      "M": {
        "description": "Tingkat Sedang: Terlihat jelas saat dilihat dengan mata dan terdapat bagian yang melengkung ke dalam, tidak terasa jelas saat dipegang dengan tangan -> Perlu dicatat dan tidak turun tingkat, beritahukan bagian produksi untuk pencegahan, dapat dikirim sebagai kulit hitam."
      },
      "H": {
        "description": "Tingkat Parah: Terlihat jelas dengan mata, ada yang melengkung ke dalam dan terasa lebih dalam saat dipegang dengan tangan -> Wajib turun tingkat, beritahukan bagian produksi untuk pencegahan, tidak dapat dikirim sebagai kulit hitam, kirim ke HAPL untuk pencucian asam."
      },
      "S": {
        "description": "Tingkat Serius: Terdapat bagian melengkung yang besar dan sangat dalam serta muncul di area yang luas -> Wajib turun tingkat, beritahukan bagian produksi untuk pencegahan, tidak dapat dikirim sebagai kulit hitam, kirim ke HAPL untuk pencucian asam."
      }
    }
  },
  {
    "code": "R25",
    "name": "Garis Asah, Bagian Tepi Terlipat, Jahitan",
    "definition": "Bekas berbentuk garis hitam yang terputus-putus pada area dengan jarak kurang dari atau sama dengan 20 mm dari tepi strip baja.",
    "process": "Rolling kasar",
    "position": "Bagian tepi kedua sisi strip baja.",
    "causes": [
      "Lebar pelat baja datar lebih kecil dibanding lebar gulungan baja hasil pengerolan panas. Rol vertikal menyebabkan cacat garis di bagian tepi.",
      "Lebar dari baja datar kurang dari lebar gulungan baja. Gulungan edger menyebabkan kecatatan garis asah."
    ],
    "handling": "Lebar efektif = Lebar aktual - Lebar garis pengukuran. Apabila tidak memenuhi standar, segera lapor ke bagian produksi untuk perbaikan.\n\nPrinsip Penanganan:\nPada prinsipnya, garis asah yang turun tingkat maka tidak dapat dikirim sebagai kulit hitam tetapi kirim ke HAPL untuk pencucian asam. Jika situasi tidak mencukupi maka diperiksa kembali untuk pemastian untuk dikirim sebagai kulit hitam.",
    "actions": [
      "Melakukan penggantian rol vertikal pengerolan awal secara berkala.",
      "Penggantian reguler gulungan vertikal roughing hot-rolled untuk mengontrol pemotongan lebar.",
      "Mengontrol lebar pelat awal yang masuk agar sesuai standar."
    ],
    "standardsTable": {
      "title": "Standar Garis Asah Gulungan Baja Kulit Hitam",
      "headers": [
        "Spesifikasi / Kategori",
        "Standar Lebar Efektif"
      ],
      "rows": [
        [
          "Seri 300 - 1028",
          "Lebar efektif 1003mm (di bawahnya turun tingkat)"
        ],
        [
          "Seri 300 - 1248 / 1250",
          "Lebar efektif 1223mm (di bawahnya turun tingkat)"
        ],
        [
          "Seri 300 - 1278 / 1280",
          "Lebar efektif 1253mm (di bawahnya turun tingkat)"
        ],
        [
          "Seri 300 - 1530",
          "Lebar efektif 1502mm (di bawahnya turun tingkat)"
        ],
        [
          "Seri 300 - 1548",
          "Lebar efektif 1525mm (di bawahnya turun tingkat)"
        ],
        [
          "Seri 300 - 1555",
          "Lebar efektif 1532mm (di bawahnya turun tingkat)"
        ],
        [
          "Seri 200 - 1245",
          "Lebar efektif 1222mm (di bawahnya turun tingkat)"
        ],
        [
          "Seri 200 - 1275",
          "Lebar efektif 1252mm (di bawahnya turun tingkat)"
        ]
      ]
    },
    "severities": {
      "M": {
        "description": "Sedang: Garis asah halus tipis di tepi bawah 20 mm. Jika lebar efektif masih memenuhi standar spesifikasi tabel, tidak turun tingkat."
      },
      "H": {
        "description": "Parah: Lebar efektif bagian hitam tidak memenuhi standar (di bawah standar spesifikasi tabel) -> Turun tingkat. Tidak dapat dikirim sebagai kulit hitam tetapi kirim ke HAPL untuk pencucian asam (jika situasi tidak mencukupi, diperiksa kembali untuk pemastian pengiriman kulit hitam)."
      }
    }
  },
  {
    "code": "R30",
    "name": "Tepi Berbulu",
    "definition": "Kualitas permukaan gulungan edger memburuk atau banyak potongan yang menempel, yang disebabkan oleh gesekan dari sisi samping jalur baja, suhu sebelum penggulungan terlalu rendah, dan komposisi pada baja tidak normal.",
    "process": "Rolling Kasar (Edger) / Penggulung",
    "position": "Kedua sisi tepi gulungan baja.",
    "causes": [
      "Kualitas permukaan gulungan edger memburuk atau banyak potongan menempel akibat gesekan dari sisi samping jalur baja.",
      "Suhu sebelum penggulungan terlalu rendah.",
      "Komposisi pada baja tidak normal."
    ],
    "handling": "Tingkat ringan tidak terlalu jelas secara visual, duri ringan bisa dipoles/disikat dengan sikat baja (jumlah sedikit langsung masuk gudang; jumlah banyak disimpan di area pendinginan untuk diperbaiki lalu masuk gudang). Tingkat menengah tidak terlalu jelas secara visual, dicatat dan tidak turun tingkat (dapat dikirim sebagai baja hitam). Tingkat parah terlihat jelas secara visual dan ada sedikit retak -> turun tingkat dan kirim ke HAPL untuk pencucian asam. Jika duri ≥1mm, beritahu bagian produksi untuk dipoles dan dinilai ulang (jika hasil bagus dapat masuk gudang, jika tidak bisa dipoles maka turun tingkat).",
    "actions": [
      "Secara teratur memperbaiki atau mengganti gulungan edger.",
      "Kontrol suhu sebelum selesai menggulung.",
      "Kontrol komposisi pada baja."
    ],
    "severities": {
      "L": {
        "description": "Tingkat Ringan: Tidak terlalu jelas secara visual, duri ringan bisa dipoles/disikat dengan sikat baja. Jumlah sedikit langsung masuk gudang; jumlah banyak disimpan di area pendinginan untuk diperbaiki lalu masuk gudang."
      },
      "M": {
        "description": "Tingkat Sedang: Saat dilihat secara visual tidak terlalu jelas, duri seperti ringan. Dicatat dan tidak turun tingkat, dapat dikirim sebagai baja hitam."
      },
      "H": {
        "description": "Tingkat Parah: Terlihat jelas secara visual, duri ada sedikit retak -> turun tingkat dan kirim ke HAPL untuk pencucian asam. Jika duri ≥1mm, beritahu bagian produksi untuk dipoles dan dinilai ulang (jika bagus masuk gudang, jika tidak bisa dipoles maka turun tingkat)."
      }
    }
  },
  {
    "code": "R31",
    "name": "Retakan Tepi Berkelanjutan",
    "definition": "Retakan tepi yang terjadi secara terpusat dan berkelanjutan setidaknya 5 gulungan/putaran atau lebih pada bagian tepi strip baja.",
    "process": "Pemanasan, Rolling Kasar, Finishing (Hot Rolling)",
    "position": "Bagian tepi kedua sisi gulungan baja.",
    "causes": [
      "Beban pada gulungan yang berlebihan menyebabkan roll bending dan menghasilkan sejumlah besar potongan tepi dari strip baja.",
      "Permukaan gerinda dari roll tidak cukup, pengaturan compaign/bending tidak bagus.",
      "Komposisi baja tidak normal (B, elemen titik leleh rendah) menyebabkan degradasi termoplastik.",
      "Terjadi setidaknya pada 5 gulungan/putaran secara terpusat dan berkelanjutan."
    ],
    "handling": "Retakan pada sisi pembuatan baja/hot rolling dengan kedalaman ≤ 3mm harus dipoles. Setelah perbaikan, beritahu orang pemeriksaan untuk penilaian ulang: jika hasil bagus maka tingkat 1 masuk gudang & dikirim ke HAPL untuk pencucian asam; jika tidak bagus hasilnya maka turun tingkat & dikirim ke HAPL. Khusus kepala dan ekor yang telah dipotong dapat dikirim sebagai baja hitam. Setelah pencucian asam di HAPL, bagian dalam gulungan 2 meter dan luar gulungan 3 meter tidak dikontrol tetapi dicatat dan tingkat 1 masuk gudang. Retakan yang tidak dapat dipoles: kedalaman ≤ 5mm -> dikirim ke HAPL untuk pencucian asam; kedalaman > 5mm -> dikirim ke tempat mesin yang bisa dipotong bagian tepinya (slitting).",
    "actions": [
      "Tingkatkan kemampuan kontrol leveling.",
      "Tingkatkan penggunaan dan kinerja work roll."
    ],
    "severities": {
      "L": {
        "description": "Tingkat Ringan: Kedalaman retak < 1 mm, dapat dipoles untuk penilaian ulang."
      },
      "M": {
        "description": "Tingkat Sedang: Kedalaman retak 1–3 mm (wajib dipoles & dinilai ulang, jika bagus masuk gudang & HAPL, jika tidak bagus turun tingkat)."
      },
      "H": {
        "description": "Tingkat Parah: Retakan berkelanjutan (≥5 putaran). Kedalaman ≤ 5mm dikirim ke HAPL pencucian asam; kedalaman > 5mm dikirim ke tempat mesin pemotong tepi (slitting)."
      }
    }
  },
  {
    "code": "R32",
    "name": "Retakan Tepi Tidak Berkelanjutan",
    "definition": "Retakan tepi yang terjadi pada satu putaran saja atau tidak berkelanjutan (intermittent) pada bagian tepi strip baja. Untuk baja seri 300, retakan tunggal dengan goresan jelas dikategorikan sebagai masalah hot rolling.",
    "process": "Pemanasan, Rolling Kasar, Finishing (Hot Rolling)",
    "position": "Bagian tepi kedua sisi gulungan baja.",
    "causes": [
      "Beban pengerolan berlebihan menyebabkan roll bending dan potongan tepi.",
      "Permukaan gerinda roll tidak cukup, compaign/bending tidak bagus.",
      "Komposisi baja tidak normal.",
      "Terjadi pada satu putaran saja atau tidak berkelanjutan (intermittent)."
    ],
    "handling": "Retakan dengan kedalaman ≤ 3mm harus dipoles. Setelah perbaikan, beritahu orang pemeriksaan untuk penilaian ulang: jika hasil bagus maka tingkat 1 masuk gudang & dikirim ke HAPL untuk pencucian asam; jika tidak bagus hasilnya maka turun tingkat & dikirim ke HAPL. Khusus kepala dan ekor yang telah dipotong dapat dikirim sebagai baja hitam. Retakan yang tidak dapat dipoles: kedalaman ≤ 5mm -> dikirim ke HAPL untuk pencucian asam; kedalaman > 5mm -> dikirim ke tempat mesin yang bisa dipotong bagian tepinya (slitting).",
    "actions": [
      "Tingkatkan kemampuan kontrol leveling.",
      "Tingkatkan penggunaan dan kinerja work roll."
    ],
    "severities": {
      "L": {
        "description": "Tingkat Ringan: Kedalaman retak tunggal/tidak berkelanjutan < 1 mm."
      },
      "M": {
        "description": "Tingkat Sedang: Kedalaman retak 1–3 mm (wajib dipoles & dinilai ulang)."
      },
      "H": {
        "description": "Tingkat Parah: Kedalaman ≤ 5mm dikirim ke HAPL pencucian asam; kedalaman > 5mm dikirim ke tempat mesin pemotong tepi (slitting)."
      }
    }
  },
  {
    "code": "R33",
    "name": "Lubang Hot Rolling",
    "definition": "Cacat berupa lubang/tembus pada permukaan strip baja akibat keberadaan bahan non-logam dalam bahan baku dan terjadi tabrakan saat pengerolan.",
    "process": "Jalur Finishing / Hot Rolling",
    "position": "Permukaan atas dan bawah strip baja.",
    "causes": [
      "Keberadaan bahan non-logam dalam bahan baku yang menyebabkan bagian dari retak.",
      "Terjadi tabrakan saat pengerolan (bergulir)."
    ],
    "handling": "Record untuk mengecek fisik pada gulungan. Lubang muncul dalam 15 meter bagian kepala dan ekor gulungan -> wajib beritahu kepada bagian produksi untuk dipotong. Setelah dipotong tidak turun tingkat dan dapat dikirim sebagai baja hitam. Jika muncul di tempat lain (bagian tengah gulungan), maka turun tingkat dan dikirim ke HAPL untuk pencucian asam atau ke tempat mesin yang bisa potong bagian tersebut.",
    "actions": [
      "Kontrol stabilitas pengerolan (bergulir)."
    ],
    "severities": {
      "H": {
        "description": "Tingkat Parah: Lubang muncul dalam 15 meter bagian kepala dan ekor. Wajib beritahu bagian produksi untuk dipotong; setelah dipotong tidak turun tingkat dan dapat dikirim sebagai baja hitam."
      },
      "S": {
        "description": "Tingkat Sangat Parah: Lubang muncul di lokasi lain (bagian tengah gulungan). Turun tingkat dan dikirim ke HAPL untuk pencucian asam atau ke tempat mesin yang bisa potong bagian tersebut (slitting)."
      }
    }
  },
  {
    "code": "R36",
    "name": "Gelombang Tepi",
    "definition": "Kondisi di mana kedua sisi tepi strip baja berbentuk gelombang (tidak rata).",
    "process": "Pemanasan, rough rolling, dan finishing rolling",
    "position": "Bagian tepi strip baja.",
    "causes": [
      "Beban pengerolan terlalu berat sehingga rol melengkung, membuat pemotongan/pengurangan tepi terlalu besar.",
      "Permukaan penggilingan gulungan tidak mencukupi atau rusak, keausan pada permukaan rol kerja.",
      "Tenaga / gaya pembengkokan rol (roll bending force) terlalu kecil.",
      "Penyesuaian sistem bending kurang baik."
    ],
    "handling": "Ketinggian gelombang < 30mm maka dicatat dan tidak turun tingkat, beritahukan bagian produksi untuk pencegahan, serta dapat dikirim sebagai kulit hitam. Ketinggian gelombang > 30mm maka turun tingkat dan tidak dapat dikirim sebagai kulit hitam. Ketika gelombang tepi muncul, perlu dipastikan kembali bentuk permukaan gelombang pada strip baja, jika konveksitas/kecembungan negatif atau melebihi 2% x ketebalan maka turun tingkat masuk gudang.",
    "actions": [
      "Meningkatkan keterampilan dan kemampuan kontrol dalam pengendalian LEVELING.",
      "Meningkatkan penggunaan dan kinerja rol kerja (work roll)."
    ],
    "severities": {
      "M": {
        "description": "Tingkat Sedang: Ketinggian gelombang < 30 mm -> Dicatat saja, tidak turun tingkat, beritahukan bagian produksi untuk pencegahan, dan dapat dikirim sebagai kulit hitam."
      },
      "H": {
        "description": "Tingkat Parah: Ketinggian gelombang > 30 mm -> Wajib turun tingkat (downgrade) dan tidak dapat dikirim sebagai kulit hitam. Apabila konveksitas negatif atau > 2% x ketebalan -> Wajib turun tingkat masuk gudang."
      }
    }
  },
  {
    "code": "R37",
    "name": "Gelombang Tengah",
    "definition": "Peregangan yang tidak merata di bagian tengah strip baja menyebabkan gelombang di tengah.",
    "process": "Pemanasan, rough rolling, dan finishing rolling",
    "position": "Bagian tengah strip baja.",
    "causes": [
      "Ketidaksesuaian crown rol (roll crown) dan kerataan penekanan (reduction flatness).",
      "Disebabkan oleh pemutaran/pengaturan gulungan-gulungan mesin yang tidak rata dan tidak sesuai."
    ],
    "handling": "Ketinggian gelombang < 20mm tidak turun tingkat, beritahukan bagian produksi untuk pencegahan dan dapat dikirim sebagai kulit hitam. Ketinggian gelombang > 20mm maka turun tingkat dan tidak bisa dikirim sebagai kulit hitam. Perlu dipastikan kembali bentuk permukaan gelombang pada strip baja, jika konveksitas/kecembungan negatif atau melebihi 2% x ketebalan maka turun tingkat masuk gudang.",
    "actions": [
      "Menyesuaikan crown/kelengkungan rol pengerolan serta rasio reduksi penekanan kedua sisi secara simetris (sesuaikan pemutaran gulungan mesin kedua sisi rata)."
    ],
    "severities": {
      "M": {
        "description": "Tingkat Sedang: Ketinggian gelombang < 20 mm -> Tidak turun tingkat, beritahukan bagian produksi untuk pencegahan dan dapat dikirim sebagai kulit hitam."
      },
      "H": {
        "description": "Tingkat Parah: Ketinggian gelombang > 20 mm -> Wajib turun tingkat (downgrade) dan tidak bisa dikirim sebagai kulit hitam. Apabila konveksitas negatif atau > 2% x ketebalan -> Wajib turun tingkat masuk gudang."
      }
    }
  },
  {
    "code": "R44",
    "name": "Permukaan Retak / Pengelupasan",
    "definition": "Goresan pendek menyerupai anak panah pada permukaan atas/bawah tanpa terkelupasnya kulit secara nyata, atau pengelupasan kecil pada bagian tepi.",
    "process": "Tungku pemanas dan pengerolan kasar",
    "position": "Bagian tepi pada kedua sisi strip baja.",
    "causes": [
      "Sifat termoplastisitas material kurang baik.",
      "Suhu tungku pemanas terlalu tinggi atau waktu pemanasan terlalu lama, memicu retakan mikro."
    ],
    "handling": "Lakukan proses pemotongan striping di gudang 6 dan perapian tepi (edge trimming) untuk tingkat parah.",
    "actions": [
      "Kendalikan komposisi kimia: DG, Cu, S, Mn, N, dan unsur titik leleh rendah.",
      "Kendalikan fluktuasi suhu tungku, suhu setiap zona, serta batasi jumlah oksigen berlebih (over-oxidation)."
    ],
    "severities": {
      "M": {
        "description": "Sedang: Goresan pendek berbentuk garis tanpa karat/inklusi, muncul pada seluruh gulungan (lebar 1/5 keseluruhan)."
      },
      "H": {
        "description": "Parah: Pengelupasan kecil pendek di tepi disertai karat, inklusi terak, terdapat >= 2 titik per meter (Wajib edge trimming)."
      }
    }
  },
  {
    "code": "R50",
    "name": "Tipe Pelat Buruk",
    "definition": "Bentuk kerataan pelat (flatness) tidak baik, dibagi menjadi cacat crown (kecembungan), telinga kucing (cat ear), dan bentuk baji (wedge).",
    "process": "Jalur finishing",
    "position": "Kedua sisi strip baja / seluruh permukaan pelat.",
    "causes": [
      "Rol pengerolan mengalami keausan berat.",
      "Pendinginan rol tidak merata.",
      "Desain bending (roll spring) terlalu besar.",
      "Perangkat bending mengalami gangguan atau operasi terkonsentrasi."
    ],
    "handling": "Jika ditemukan, segera lakukan penghilangan secara manual dengan cara dipukul/diketuk.",
    "actions": [
      "Periksa keausan rol dan ganti rol tepat waktu.",
      "Sesuaikan bentuk/profil rol (roll profile) secara tepat.",
      "Distribusikan beban pengerolan pada setiap stand secara merata.",
      "Susun rencana pengerolan secara rasional."
    ],
    "severities": {
      "L": {
        "description": "R50-1: Perbedaan ketebalan cekung-cembung tepi <= 20 μm."
      },
      "M": {
        "description": "R50-2: Wedge (baji) <= ±25 μm (tebal <= 6.0mm) atau <= ±30 μm (tebal > 6.0mm)."
      },
      "H": {
        "description": "R50-3: Crown 10-60 μm (baja 304) atau 20-70 μm (baja 316). R50-4: Crown negatif."
      }
    },
    "subCodes": [
      {
        "code": "R50-1",
        "name": "Perbedaan ketebalan cekung-cembung pada bagian tepi ≤20 μm",
      },
      {
        "code": "R50-2",
        "name": "Untuk ketebalan ≤6,0 mm, nilai wedge (bentuk baji) ≤±25 μm; untuk ketebalan >6,0 mm, nilai wedge ≤±30 μm",
      },
      {
        "code": "R50-3",
        "name": "Untuk baja 304/304L, nilai crown (kecembungan) 10–60 μm; untuk baja 316, nilai crown 20–70 μm",
      },
      {
        "code": "R50-4",
        "name": "Perbedaan antara titik tertinggi dengan kondisi crown negatif",
      }
    ]
  },
  {
    "code": "R51",
    "name": "Bekas Gesekan",
    "definition": "Cacat goresan atau gesekan pada permukaan atau bagian tepi strip baja akibat keausan parah pada roll kerja pengerolan panas (F1-4) atau gesekan strip baja dengan outlet F8 / meja roller saat proses pengerolan.",
    "process": "Hot Rolling (F1-F4 Work Rolls, F8 Outlet, Roller Table)",
    "position": "Permukaan atas/bawah dan bagian tepi (edge) strip baja.",
    "causes": [
      "Pemeriksaan permukaan menunjukkan tepi berwarna putih tebal disertai pengelupasan, diduga akibat ausnya roll kerja F1-F4 pengerolan panas karena defleksi/deviasi strip baja.",
      "Bentuk kepala strip baja yang buruk menyebabkan gesekan antara strip baja dengan outlet F8 atau meja roller (roller table)."
    ],
    "handling": "SOP Penanganan & Kontrol Cacat R51 (Goresan / Abrasi):\n\n1. Standar Penentuan Cacat R51:\n• Tepi pemeriksaan permukaan menunjukkan garis tebal keputihan yang disertai pengelupasan (diduga akibat ausnya roll kerja F1-F4 karena defleksi strip baja).\n• Bentuk kepala buruk akibat gesekan antara strip baja dengan outlet F8 atau meja roller.\n\n2. Aturan Penanganan Berdasarkan Tingkat Keparahan & Kontrol Kontinu (Batch):\n• Tingkat Ringan (L):\n  - Tingkat 1: Goresan terputus-putus/terus-menerus, tepi permukaan terlihat putih pucat. Catat dan beri tahu lini produksi untuk perbaikan.\n  - Tingkat 2 (Kontrol Batch > 19 gulungan): Jika terjadi secara terus-menerus > 19 gulungan, lakukan proses penurunan tingkat (mulai dari gulungan ke-20).\n\n• Tingkat Sedang (M):\n  - Tingkat 1: Goresan terputus-putus/terus-menerus, tepi permukaan terlihat jelas cerah. Catat dan beri tahu lini produksi untuk perbaikan.\n  - Tingkat 2 (Kontrol Batch > 6 gulungan): Jika terjadi secara terus-menerus > 6 gulungan, lakukan proses penurunan tingkat (mulai dari gulungan ke-7).\n\n• Tingkat Parah (H):\n  - Tingkat 2: Goresan terputus-putus/terus-menerus, tepi permukaan terlihat jelas cerah dengan strip tebal keputihan disertai pengelupasan -> Wajib dilakukan penurunan tingkat (downgrade).",
    "actions": [
      "Periksa dan ganti roll kerja F1-F4 yang aus pada bagian tepi secara berkala.",
      "Optimalkan kelurusan jalur pengerolan untuk mencegah defleksi/deviasi strip baja.",
      "Perbaiki bentuk kepala strip baja dan sesuaikan celah/ketinggian outlet F8 serta meja roller.",
      "Lakukan pemantauan jumlah gulungan berturut-turut untuk mencegah produksi cacat batch (>19 gulungan untuk L, >6 gulungan untuk M)."
    ],
    "standardsTable": {
      "title": "Standar Kontrol & Tingkatan Cacat R51 (Goresan / Abrasi)",
      "headers": [
        "Tingkat Kecacatan",
        "Standar Kontrol",
        "Tingkatan"
      ],
      "rows": [
        [
          "R51 (Goresan) / Ringan (L)",
          "Permukaan atas dan bawah strip baja tergores terputus-putus/terus menerus, tepi pemeriksaan permukaan berwarna putih pucat, dan bentuknya tidak tetap. Catat dan beri tahu peningkatan lini produksi.",
          "Tingkat 1"
        ],
        [
          "R51 (Goresan) / Ringan (L)",
          "Permukaan atas dan bawah strip baja tergores terputus-putus/terus menerus, tepi pemeriksaan permukaan berwarna putih pucat, dan bentuknya tidak tetap. Menurut manajemen batch dan kontrol terus menerus > 19 gulungan, proses penurunan tingkat (downgrade) akan dimulai (mulai dari gulungan ke-20).",
          "Tingkat 2"
        ],
        [
          "R51 (Goresan) / Sedang (M)",
          "Permukaan atas dan bawah dari strip baja tergores terputus-putus/terus menerus, tepi pemeriksaan permukaan jelas cerah, dan bentuknya tidak tetap. Catat dan beri tahu peningkatan lini produksi.",
          "Tingkat 1"
        ],
        [
          "R51 (Goresan) / Sedang (M)",
          "Permukaan atas dan bawah dari strip baja tergores terputus-putus/terus menerus, pemeriksaan permukaan tepi terlihat jelas cerah, dan bentuknya tidak tetap. Menurut manajemen batch dan kontrol terus menerus > 6 gulungan, proses penurunan tingkat (downgrade) akan dimulai (mulai dari gulungan ke-7).",
          "Tingkat 2"
        ],
        [
          "R51 (Goresan) / Parah (H)",
          "Permukaan atas dan bawah tergores terputus-putus/terus menerus, pemeriksaan layar bagian tepi terlihat jelas cerah, strip tebal dengan kulit terkelupas, bentuk cacat tidak tetap, perlu penurunan tingkat.",
          "Tingkat 2"
        ]
      ]
    },
    "severities": {
      "L": {
        "description": "• Tingkat 1: Goresan terputus-putus/terus menerus, tepi terlihat putih pucat. Catat & beri tahu lini produksi.\n• Tingkat 2: Terjadi terus menerus > 19 gulungan -> Mulai penurunan tingkat dari gulungan ke-20."
      },
      "M": {
        "description": "• Tingkat 1: Goresan terputus-putus/terus menerus, tepi terlihat jelas cerah. Catat & beri tahu lini produksi.\n• Tingkat 2: Terjadi terus menerus > 6 gulungan -> Mulai penurunan tingkat dari gulungan ke-7."
      },
      "H": {
        "description": "Tingkat 2: Goresan terputus-putus/terus menerus, tepi terlihat jelas cerah, strip tebal dengan kulit terkelupas -> Wajib penurunan tingkat."
      }
    }
  },
  {
    "code": "R52",
    "name": "Bekas Luka",
    "definition": "Sebagian besar lubang tidak beraturan pada permukaan pelat bagian kepala yang digulung panas (sedikit keseluruhan gulungan atau pelat ekor), bagian permukaan yang atas tidak sama bentuk melengkung ke dalamnya dan biasanya dalam ukuran kacang hijau hingga satu koin dolar.",
    "process": "Jalur finishing",
    "position": "Permukaan atas dan bawah strip baja (terutama bagian kepala).",
    "causes": [
      "Potongan besi atau kerak las dikorek pada pelat dari bagian penggulungan panas terjatuh, tertekan atau terkelupas pada strip baja."
    ],
    "handling": "Penanganan Standar (Umum):\n• Pada bagian kepala di bawah 15m: Perlu dicatat.\n• Bagian kepala di atas 15m sampai 17m: Harus masuk ke tempat perbaikan untuk potong R52 sampai batas diameter.\n• Bagian kepala di atas 17m: Perlu masuk ke tempat penggulungan ulang (striping) untuk potong cacat R52.\n• Bagian ekor terjadi kecacatan rolling benda asing: Perlu dipotong, catat kualitasnya tanpa turun tingkat, setelah dipotong dapat dikirim tingkat 1 masuk gudang.\n\nAturan Khusus Pelanggan YWI:\n• Pada bagian kepala di bawah 5m: Perlu dicatat JYQC.\n• Bagian kepala di atas 5m sampai 7m: Harus masuk ke tempat perbaikan untuk potong R52 sampai batas diameter.\n• Bagian kepala di atas 7m: Perlu masuk ke tempat penggulungan ulang (striping) untuk potong cacat R52.\n• Bagian ekor terjadi kecacatan rolling benda asing: Perlu dipotong, catat kualitasnya tanpa turun tingkat, setelah dipotong dapat dikirim tingkat 1 masuk gudang.",
    "actions": [
      "Bersihkan benda asing secara berkala untuk mencegah serpihan terbawa masuk saat penggulungan (coiling)."
    ],
    "severities": {
      "M": {
        "description": "Secara visual terlihat jelas, tidak ada bentuk yang melengkung dengan jelas."
      },
      "H": {
        "description": "Terlihat jelas, terasa saat dipegang tangan ada yang melengkung ke dalam, diameter lebih besar dari 5mm."
      },
      "S": {
        "description": "Secara visual jelas dan ada yang melengkung ke dalam sangat besar."
      }
    }
  },
  {
    "code": "R57",
    "name": "Bekas Lipatan",
    "definition": "Lipatan atau kerutan yang arahnya tegak lurus atau hampir tegak lurus terhadap arah pengerolan.",
    "process": "Alur finishing, penggulung",
    "position": "Umumnya banyak muncul pada bagian kepala dan ekor, namun dapat tersebar di sepanjang seluruh gulungan.",
    "causes": [
      "Tegangan penggulungan (coiling tension) tidak stabil atau terlalu besar.",
      "Celah wrapper roll tidak normal atau gaya penekanan tidak merata.",
      "Permukaan roller table tidak rata, gulungan terbentur saat dipindahkan.",
      "Ketebalan kepala/ekor berfluktuasi menyebabkan gaya tidak merata."
    ],
    "handling": "Apabila cacat muncul pada bagian kepala dan ekor, harus dilakukan pemotongan.",
    "actions": [
      "Mengubah komposisi kimia (kandungan nitrogen & karbon).",
      "Menurunkan suhu pengerolan akhir atau suhu penggulungan untuk baja lunak rendah karbon.",
      "Lakukan proses leveling (perataan) setelah pengerolan panas.",
      "Kendalikan suhu pembukaan gulungan (uncoiling) di bawah 40 ℃."
    ],
    "severities": {
      "L": {
        "description": "Ringan: Terlihat secara visual ringan dan tidak terasa saat disentuh."
      },
      "M": {
        "description": "Sedang: Jelas visual, agak terasa disentuh. Kepala/ekor 40m dicatat. Panjang > 200m turun 2 tingkat."
      },
      "H": {
        "description": "Parah: Lipatan berat terasa sangat jelas disentuh. Panjang > 20m turun 2 tingkat (Wajib potong)."
      }
    }
  },
  {
    "code": "R58",
    "name": "Bentuk Segi Delapan",
    "definition": "Akibat salah satu sisi gulungan baja mengalami kerusakan, seluruh gulungan berbentuk seperti bentuk persegi delapan.",
    "process": "Penggulung",
    "position": "Kepala dan ekor gulungan baja, atau kontinu sepanjang gulungan.",
    "causes": [
      "Pengendalian tegangan penggulungan yang tidak tepat menyebabkan bagian tepi mengalami gesekan berat dengan side guide dan guide roller."
    ],
    "handling": "Lakukan proses slitting (pemotongan strip) dan perapian tepi. Apabila lini slitting tidak mampu, ajukan permohonan gulungan gagal.",
    "actions": [
      "Lakukan proses slitting dan perapian tepi segera.",
      "Jika slitting gagal menangani, ajukan permohonan scrap (pemusnahan)."
    ],
    "severities": {
      "H": {
        "description": "Parah: Jika ditemukan langsung diturunkan tingkat kualitasnya (Wajib downgrade/slitting)."
      }
    }
  },
  {
    "code": "S03",
    "name": "Sabuk Hitam",
    "definition": "Cacat perbedaan warna berbentuk pita tersebar sepanjang pengerolan. Warna dasar keputihan disertai garis hitam, pengelupasan, dan cekungan lokal.\n\n• Karakteristik: Persegi panjang, biasanya kasar pada 4-6cm, pada kedua sisinya terdapat lapisan yang berbentuk kerutan. Kriteria yang paling penting adalah tingkat keparahannya: sebagian menghitam, mengikuti kecil dan pendek sisiknya. Untuk tingkat ringan, kecacatan dari berbagai posisi dilihat apakah ada warna keputihan atau keabu-abuan.",
    "process": "Proses pengecoran kontinu (continuous casting)",
    "position": "Pada permukaan atas dan bawah strip baja (tidak ada posisi tetap).",
    "causes": [
      "Pada masa pengecoran di tempat, pergerakan pengecorannya terlalu besar.",
      "Melindungi cetakannya meleleh dalam waktu lama, lapisan dalamnya terlalu tipis, menembus karbon ke permukaan baja menyebabkan komposisi karbon tidak teratur. Jadi saat baja ditekan dengan gulungan mesin, komposisinya berbeda.",
      "Kecepatan peleburan bubuk pelindung lambat sehingga lapisan slag cair tipis, menyebabkan penetrasi karbon tidak merata."
    ],
    "handling": "• Kemunculan Berdekatan: Yang muncul kecacatan yang jaraknya dekat dalam 2 kali muncul S03 (dengan jarak selisih < 1 meter) maka dicatat 1 bagian. Penulisan panjang kecacatan yang 2 kali muncul berdekatan S03 adalah dari awal muncul hingga akhir muncul.\n• Penggabungan S03-1 & S03-2: Jika muncul bersamaan S03-1 dengan S03-2 dengan tingkat keparahan yang sama, maka ketentuan turun tingkat ditentukan dengan gabungannya dan dianggap S03-2.\n• Penanganan Kualitas: Tingkat parah pelanggan putih dipotong, dan untuk pelanggan hitam yang parah dialihkan ke pelanggan putih.",
    "actions": [
      "Mengatur cairan baja agar pergerakannya tidak terlalu besar dan menjaga kestabilannya.",
      "Secara bersamaan meningkatkan lapisan cetakan agar lebih tebal, seperti pengaturan SEN.",
      "Gunakan leleh yang rendah / bubuk pelindung titik leleh rendah untuk melindungi cetakan."
    ],
    "severities": {
      "L": {
        "description": "S03-1: Panjang kecacatan ≤ 0.3m s/d ≤ 1.5m ada 20 bagian ke atas -> Turun tingkat.",
      },
      "M": {
        "description": "S03-1: Panjang > 1.5m s/d ≤ 3.0m ada 5 bagian ke atas -> Turun tingkat.",
      },
      "H": {
        "description": "S03-1: Panjang > 3.0m s/d ≤ 5.0m ada 2 bagian ke atas -> Turun tingkat. S03-2: Panjang > 1m s/d ≤ 3m (lebar > 5mm) ada 3 bagian ke atas -> Turun tingkat.",
      },
      "S": {
        "description": "S03-2: Panjang > 3m -> Langsung turun tingkat."
      }
    },
    "subCodes": [
      {
        "code": "S03-1",
        "name": "S03-1 (Kulit Sedikit Terangkat / Lubang Kecil)",
        "description": "Kecacatan tidak terlalu jelas berupa kulitnya sedikit terangkat / lubang kecil dengan garis hitam/putih.",
        "severities": {
          "L": {
            "description": "Panjang kecacatan ≤ 0.3m s/d ≤ 1.5m ada 20 bagian ke atas (termasuk 20 bagian) -> Dianggap turun tingkat."
          },
          "M": {
            "description": "Panjang > 1.5m s/d ≤ 3.0m ada 5 bagian ke atas (termasuk 5 bagian) -> Dianggap turun tingkat."
          },
          "H": {
            "description": "Panjang > 3.0m s/d ≤ 5.0m ada 2 bagian ke atas (termasuk 2 bagian) -> Dianggap turun tingkat."
          }
        }
      },
      {
        "code": "S03-2",
        "name": "S03-2 (Kulit Terangkat / Lubang Kecil Jelas)",
        "description": "Kecacatan kulit terangkat / lubang kecil dengan garis hitam/putih.",
        "severities": {
          "H": {
            "description": "Panjang > 1m s/d ≤ 3m dengan lebar > 5mm ada 3 bagian ke atas (termasuk 3 bagian) -> Dianggap turun tingkat."
          },
          "S": {
            "description": "Panjang > 3m -> Langsung dianggap turun tingkat."
          }
        }
      }
    ]
  },
  {
    "code": "S04",
    "name": "Inklusi Besar",
    "definition": "Pengelupasan berbentuk strip panjang secara longitudinal sepanjang pengerolan (delaminasi, kulit terangkat, kulit terpisah). Permukaan menunjukkan pola warna terang-hitam bergantian.\n\n• Fitur / Karakteristik: Pengelupasan yang besar, berlapisan berskala besar, kerusakan pengelupasan berskala besar. Umumnya panjangnya 30cm hingga 80cm dan lebarnya 2cm sampai 6cm. Biasanya kecacatan mengandung karat dan zat hitam di dalam gulungan baja.",
    "process": "Pengecoran kontinu (continuous casting)",
    "position": "Permukaan atas strip baja.",
    "causes": [
      "Inklusi besar, bekas baja dan re-oksidasi saat pengecoran, bekas pelindung dan lain-lain.",
      "Dalam proses pengecoran kontinu terlibat dalam baja cair.",
      "Umumnya, ada banyak billet kepala dan ekor dan retakan permukaan atau melengkung disebabkan oleh retakan memanjang."
    ],
    "handling": "Kriteria Penilaian & Klasifikasi S04:\n• Tingkat Sedang (M) [LZ & GY]: Tidak ada kulit melengkung dan tidak ada interlayer.\n  - Panjang ≤ 0,5m: > 10 bagian atau lebih -> Turun tingkat\n  - Panjang ≥ 0,5m: 5 bagian atau lebih -> Turun tingkat\n• Tingkat Parah (H) [Interlayer & kulit terangkat strip hitam-terang 0,2m - 0,5m]:\n  - Canai Dingin (LZ): Tebal < 3,5mm (≥1 bagian -> turun tingkat); Tebal ≥ 3,5mm (≥3 bagian -> turun tingkat).\n  - Papan Industri (GY): 5 bagian atau lebih -> Turun tingkat.\n• Tingkat Sangat Serius (S) [LZ & GY]: Interlayer & kulit terangkat strip hitam-terang jelas (panjang > 0,5m). 1 bagian atau lebih -> Turun tingkat.\n• Aturan Khusus S03/S04: Jika muncul kecacatan S03/S04 yang bisa turun tingkat, maka ditulis 'S04 turun tingkat'.",
    "actions": [
      "Cegah masuknya slag: Gunakan penahan slag pada ladle + detektor slag, standarkan sisa baja cair di ladle.",
      "Lakukan perlindungan gas argon secara menyeluruh untuk mengisolasi udara dari oksidasi sekunder.",
      "Gunakan penahan slag tundish dan stabilkan level permukaan baja cair."
    ],
    "severities": {
      "M": {
        "description": "Bentuk Cacat: Tidak ada kulit yang melengkung dan tidak ada interlayer.\nKegunaan: Lembaran canai dingin LZ & Papan industri GY\nCara Mengatasi:\n• Panjang ≤ 0,5 m: > 10 bagian atau lebih turun tingkat\n• Panjang ≥ 0,5 m: 5 bagian atau lebih turun tingkat",
      },
      "H": {
        "description": "Bentuk Cacat: Adanya lapisan berlapis (interlayer) dan kulit terangkat yang terlihat jelas berupa garis strip hitam-terang (panjang 0,2 m – 0,5 m).\nCara Mengatasi:\n• Lembaran canai dingin LZ:\n  - Ketebalan < 3,5 mm: 1 bagian atau lebih turun tingkat\n  - Ketebalan ≥ 3,5 mm: 3 bagian atau lebih turun tingkat\n• Papan industri GY:\n  - 5 bagian atau lebih turun tingkat",
        "imageUrl": "/assets/aistudio/IMG_8095_a24f5948.jpeg",
      },
      "S": {
        "description": "Bentuk Cacat: Cacat memiliki interlayer dan kulit terangkat berupa garis strip hitam-terang yang jelas (panjang > 0,5 m).\nKegunaan: Lembaran canai dingin LZ & Papan industri GY\nCara Mengatasi:\n• 1 bagian atau lebih turun tingkat"
      }
    }
  },
  {
    "code": "S06",
    "name": "Bekas Gerinding",
    "definition": "Bekas penggerindaan berbentuk garis pada permukaan pelat. Di bawah lapisan kulit hitam terlihat garis halus putih.",
    "process": "Bekas Grinding",
    "position": "Permukaan atas dan bawah strip baja.",
    "causes": [
      "Tekanan penggerindaan tidak merata, penggerindaan berlebihan, alat gerinda aus atau salah pilih alat, penggerindaan berulang luas tanpa pemolesan ringan."
    ],
    "handling": "Untuk tingkat cacat sedang ke atas, dilakukan pencatatan dan diuji coba kirim.",
    "actions": [
      "Lakukan penggerindaan lokal terarah pada titik tertentu, dilarang menggerinda seluruh area secara menyeluruh.",
      "Ganti batu gerinda secara berkala, gerinda ringan satu arah dengan mengontrol kedalaman, lalu poles ringan."
    ],
    "severities": {
      "M": {
        "description": "Sedang: Bekas gerinda melintang garis putih yang terlihat jelas namun halus.",
      },
      "H": {
        "description": "Parah: Goresan gerinda dalam yang merusak keseragaman ketebalan permukaan.",
      }
    }
  },
  {
    "code": "S11",
    "name": "Retakan Tepi Baja",
    "definition": "Cacat retak pada bagian tepi strip baja seri 300 akibat proses Pembuatan Baja (Steelmaking / Continuous Casting). Ditentukan berdasarkan standar khusus pemisahan tanggung jawab antara Pembuatan Baja (Steelmaking) dan Pengerolan Panas (Hot Rolling).",
    "process": "Pengecoran Kontinu / Pembuatan Baja (Steelmaking / Continuous Casting)",
    "position": "Kedua sisi tepi strip baja seri 300.",
    "causes": [
      "Prinsip Umum: Selain 6 kondisi khusus Pembuatan Baja, retak tepi secara prinsip ditetapkan sebagai tanggung jawab Pengerolan Panas (Hot Rolling).",
      "Kategori A: Retak tepi pada 1/3 area kepala atau 1/3 area ekor gulungan baja hitam (black coil) yang bersesuaian dengan slab kepala/ekor.",
      "Kategori B: Retak tepi pada 1/3 area kepala/ekor gulungan hitam dari 2 batang slab H saat penggantian nozzle pengecoran kontinu (keterangan 'sebelum/sesudah nozzle' pada tabel data kontinu Indonesia).",
      "Kategori C: Retak tepi seluruh tungku — Komposisi kimia sesuai standar (合格), tetapi dalam 1 tungku terdapat ≥ 3 batang slab dengan retak tepi dua sisi seluruh gulungan (panjang retak ≥ 80% panjang gulungan).",
      "Kategori D: Area retak tepi bersesuaian dengan bagian sudut slab baja yang memiliki cacat parah tetapi tidak diperbaiki/dibersihkan.",
      "Kategori E: Morfologi retak tepi berbentuk takik V (V-shaped notch).",
      "Kategori F: Morfologi retak tepi di mana bagian tepi menonjol ke luar terlebih dahulu kemudian retak/terbelah."
    ],
    "handling": "Standar Penilaian Tanggung Jawab Lini Produksi & SOP Penanganan Cacat S11 (Seri 300):\n\nPendahuluan: Untuk meningkatkan akurasi inspeksi lapangan dalam menentukan lini produksi yang bertanggung jawab atas cacat retak tepi pada baja seri 300, disusun standar penilaian berikut:\n\n1. Prinsip Penentuan Tanggung Jawab Lini Produksi:\n• Prinsip Utama: Secara umum, selain 6 kondisi khusus di bawah ini, seluruh cacat retak tepi dinilai sebagai Retak Tepi Pengerolan Panas (Hot Rolling Edge Crack).\n• Kondisi Retak Tepi Pembuatan Baja (S11 / Steelmaking Edge Crack):\n  A) Retak tepi pada 1/3 area kepala atau ekor gulungan hitam (black coil) yang bersesuaian dengan slab kepala/ekor.\n  B) Retak tepi pada 1/3 area kepala atau ekor gulungan hitam yang bersesuaian dengan 2 batang slab H saat penggantian nozzle pengecoran kontinu (dicatat sebagai 'sebelum nozzle' / 'sesudah nozzle' pada Tabel Data Utama Pengecoran Kontinu Indonesia).\n  C) Retak tepi seluruh tungku: Komposisi kimia memenuhi syarat (合格), tetapi dalam 1 tungku yang sama terdapat ≥ 3 batang slab dengan retak tepi dua sisi yang bersifat seluruh gulungan (total panjang retak ≥ 80% dari panjang gulungan).\n  D) Area retak tepi bersesuaian dengan bagian sudut slab baja yang memiliki cacat parah tetapi belum diperbaiki/dibersihkan.\n  E) Morfologi retak tepi berbentuk takik V (V-shaped notch).\n  F) Morfologi retak tepi di mana bagian tepi menonjol ke luar terlebih dahulu kemudian retak/terbelah.\n\n2. SOP Penanganan Teknis Cacat S11:\n• Kedalaman Retak ≤ 3 mm: Lakukan pemolesan lokal. Setelah diperbaiki, panggil tim inspeksi untuk penilaian ulang: jika hasil polesan baik -> Masuk gudang Tingkat 1 & dikirim ke HAPL untuk pencucian asam; jika hasil kurang baik -> Turun tingkat & dikirim ke HAPL. Khusus potongan kepala dan ekor dapat dikirim sebagai baja hitam.\n• Kedalaman Retak > 3 mm s/d ≤ 5 mm (Tidak Dapat Dipoles): Langsung dikirim ke HAPL untuk proses pencucian asam.\n• Kedalaman Retak > 5 mm (Tidak Dapat Dipoles): Turun tingkat & dikirim ke tempat mesin pemotong tepi (slitting / edge trimming) untuk pemotongan bagian tepi.",
    "actions": [
      "Secara prinsip, tetapkan retak tepi sebagai Pengerolan Panas kecuali memenuhi 6 kondisi kriteria Pembuatan Baja (S11).",
      "Periksa 1/3 area kepala/ekor gulungan hitam yang bersesuaian dengan slab kepala/ekor atau slab H penggantian nozzle.",
      "Verifikasi retak seluruh tungku (≥3 slab dalam 1 tungku dengan retak dua sisi ≥80% panjang gulungan).",
      "Periksa kondisi sudut slab dan identifikasi bentuk morfologi retak (takik V atau menonjol ke luar sebelum retak).",
      "Lakukan pemolesan untuk retak kedalaman ≤3mm; jika kedalaman ≤5mm kirim ke HAPL, jika >5mm kirim ke mesin slitting.",
      "Atur parameter pendinginan sekunder, taper mold, dan kualitas cairan baja (S, P, superheat) di bagian Steelmaking."
    ],
    "standardsTable": {
      "title": "Standar Penilaian Tanggung Jawab Cacat Retak Tepi S11 (Seri 300)",
      "headers": [
        "Kategori Kriteria",
        "Deskripsi Standar Penilaian",
        "Penetapan Tanggung Jawab"
      ],
      "rows": [
        [
          "Kategori A (Head/Tail Slab)",
          "Retak tepi pada 1/3 area kepala atau 1/3 area ekor gulungan baja hitam (black coil) yang bersesuaian dengan slab kepala/ekor",
          "S11 (Pembuatan Baja / Steelmaking)"
        ],
        [
          "Kategori B (Nozzle Change Slab)",
          "Retak tepi pada 1/3 area kepala/ekor gulungan hitam dari 2 batang slab H saat penggantian nozzle (sebelum/sesudah nozzle)",
          "S11 (Pembuatan Baja / Steelmaking)"
        ],
        [
          "Kategori C (Whole Heat Crack)",
          "Komposisi kimia合格 (sesuai standar), tetapi dalam 1 tungku terdapat ≥ 3 batang slab dengan retak tepi dua sisi seluruh gulungan (panjang retak ≥ 80% panjang gulungan)",
          "S11 (Pembuatan Baja / Steelmaking)"
        ],
        [
          "Kategori D (Unprocessed Slab Corner)",
          "Area retak tepi bersesuaian dengan bagian sudut slab baja yang memiliki cacat parah tetapi belum diperbaiki/dibersihkan",
          "S11 (Pembuatan Baja / Steelmaking)"
        ],
        [
          "Kategori E (V-Notch Shape)",
          "Morfologi retak tepi berbentuk takik V (V-shaped notch)",
          "S11 (Pembuatan Baja / Steelmaking)"
        ],
        [
          "Kategori F (Bulging Before Crack)",
          "Morfologi retak tepi di mana bagian tepi menonjol ke luar terlebih dahulu kemudian retak/terbelah",
          "S11 (Pembuatan Baja / Steelmaking)"
        ],
        [
          "Kondisi Lainnya",
          "Retak tepi di luar 6 kondisi kriteria Pembuatan Baja di atas",
          "Retak Tepi Pengerolan Panas (Hot Rolling)"
        ]
      ]
    },
    "severities": {
      "M": {
        "description": "Kedalaman retak ≤ 3mm: Wajib dipoles. Jika hasil polesan baik -> Masuk gudang Tingkat 1 & dikirim ke HAPL pencucian asam; jika kurang baik -> Turun tingkat & dikirim ke HAPL."
      },
      "H": {
        "description": "Kedalaman retak > 3mm s/d ≤ 5mm (tidak dapat dipoles): Kirim ke HAPL untuk proses pencucian asam.",
      },
      "S": {
        "description": "Kedalaman retak > 5mm ATAU retak tepi seluruh tungku (≥3 slab) / takik V / menonjol retak: Turun tingkat & dikirim ke mesin pemotong tepi (slitting / edge trimming)."
      }
    }
  },
  {
    "code": "F16",
    "name": "Kelebaran/Ketebalan Baja Tidak Mencukupi",
    "definition": "Cacat kelebaran atau ketebalan slab (pelat baja) yang tidak memenuhi batas toleransi standar dari bagian Pembuatan Baja, sehingga mengakibatkan pita baja sempit atau terdegradasi (turun tingkat) selama proses pengerolan panas.",
    "process": "Pembuatan Baja (Steelmaking / Continuous Casting)",
    "position": "Slab / strip baja keseluruhan atau bagian tertentu.",
    "causes": [
      "Lebar slab baja di bawah batas standar minimum.",
      "Sisa stok billet / billet gurinda yang dibersihkan memiliki ketebalan slab ≤ 196mm.",
      "Pengerolan lebar penuh tanpa tekanan samping sehingga strip baja menjadi sempit.",
      "Pengerolan pelebaran tidak mencukupi sehingga terjadi pengerolan sempit dan terdegradasi (turun tingkat)."
    ],
    "handling": "Cara Penentuan Tanggung Jawab Kelebaran (F16):\n\n1. F16-1 (Lebar Pelat Baja Tidak Mencukupi):\n① Temukan tabel ringkasan ukuran pembuatan baja, laporan abnormal, dan data lebar pengukuran sebelum digulung panas ke dalam tungku (terutama berdasarkan tabel ringkasan ukuran pembuatan baja dan laporan abnormal; jika tidak ada data, lihat data pengukuran sebelum pengerolan panas masuk ke tungku).\n② Lebar pelat baja (slab) lebih rendah dari batas standar, dan strip baja sempit pada proses pengerolan panas. Tidak ada tekanan pada saat pengerolan lebar penuh, maka Pembuatan Baja bertanggung jawab (F16-1).\n\n2. F16-2 (Ketebalan Baja Abnormal):\n① Mengecek ukuran pembuatan baja, tabel ringkasan laporan abnormal billet, dan data ketebalan yang diukur sebelum pengerolan panas dimasukkan ke dalam tungku (terutama berdasarkan ukuran pembuatan baja dan tabel ringkasan laporan abnormal billet; jika tidak ada data, lihat data pengukuran ketebalan aktual sebelum pengerolan panas masuk ke tungku).\n② Sisa stok billet / billet gurinda dibersihkan dan ketebalan slab ≤ 196mm, slab diregangkan selama proses pengerolan panas. Jika lebar pengerolan tidak mencukupi, sempit, dan terdegradasi (turun tingkat), maka Pembuatan Baja bertanggung jawab (F16-2).",
    "actions": [
      "Memperketat verifikasi ukuran dan ketebalan slab dari pembuatan baja sebelum dimasukkan ke dalam tungku pemanas.",
      "Mengecek tabel ringkasan laporan abnormal billet dan data ketebalan/lebar aktual secara berkala.",
      "Mengoptimalkan pengerolan pelebaran dan kontrol tekanan samping untuk mencegah terjadinya pita baja sempit."
    ],
    "subCodes": [
      {
        "code": "F16-1",
        "name": "F16-1 (Lebar Pelat Baja Tidak Mencukupi)",
        "description": "Temukan tabel ringkasan ukuran pembuatan baja, laporan abnormal, dan data lebar pengukuran sebelum masuk tungku. Lebar pelat baja lebih rendah dari batas standar, strip baja sempit pada pengerolan lebar penuh tanpa tekanan samping -> Tanggung jawab Pembuatan Baja (F16-1)."
      },
      {
        "code": "F16-2",
        "name": "F16-2 (Ketebalan Baja Abnormal)",
        "description": "Mengecek ukuran pembuatan baja, tabel ringkasan laporan abnormal, dan data ketebalan aktual sebelum masuk tungku. Sisa stok billet / billet gurinda dibersihkan dengan ketebalan ≤ 196mm, diregangkan saat hot rolling tetapi lebar pengerolan tidak mencukupi sehingga sempit & terdegradasi -> Tanggung jawab Pembuatan Baja (F16-2)."
      }
    ]
  },
  {
    "code": "F18",
    "name": "Kelebaran Abnormal",
    "definition": "Lebar billet baja secara keseluruhan atau sebagian melebihi batas toleransi proses (terlalu lebar atau terlalu sempit), sehingga ukuran produk akhir tidak memenuhi standar.",
    "process": "Pengecoran kontinu (continuous casting)",
    "position": "Permukaan atas strip baja.",
    "causes": [
      "Pengecoran tidak stabil (perubahan kecepatan penarikan dan fluktuasi superheat).",
      "Taper cetakan tidak sesuai atau menyimpang.",
      "Perubahan lebar online dengan rentang terlalu besar."
    ],
    "handling": "Bagian kepala dan ekor dipotong pada striping (penggulungan ulang). Untuk seluruh gulungan yang cacat parah, dilakukan slitting dan pemangkasan tepi.",
    "actions": [
      "Melakukan pengecoran dalam kondisi stabil.",
      "Meningkatkan perawatan cetakan.",
      "Menetapkan sistem pengaturan perubahan lebar secara standard."
    ]
  },
  {
    "code": "R61",
    "name": "Bekas Bantalan Penyangga",
    "definition": "Cacat muncul pada permukaan bawah, tidak memiliki posisi/bentuk tetap. Terdapat kondisi pengelupasan antar lapisan (interlayer peeling) atau pengelupasan permukaan.",
    "process": "Tungku pemanasan",
    "position": "Permukaan atas dan bawah strip baja.",
    "causes": [
      "Suhu tungku pemanas yang tidak merata atau penyangga tungku menyebabkan pembebanan berlebih lokal."
    ],
    "handling": "Tingkat sedang dicatat & dilaporkan ke produksi. Tingkat parah atau lebih tinggi mewajibkan produksi menghentikan mesin untuk penanganan.",
    "actions": [
      "Memperbaiki dan menstabilkan distribusi suhu yang ada di tungku pemanasan."
    ],
    "severities": {
      "M": {
        "description": "Sedang: Tidak terlihat jelas visual, tanpa pengelupasan. Jika <= 3 titik dicatat, > 3 titik downgrade."
      },
      "H": {
        "description": "Parah: Panjang < 1m: 2-5 titik turun 2 tingkat, >= 5 titik downgrade. Panjang >= 1m: 1-3 titik turun 2 tingkat."
      }
    }
  },
  {
    "code": "R62",
    "name": "Bentuk Hitam di Permukaan Baja",
    "definition": "Seluruh permukaan atas gulungan baja mengalami penghitaman secara menyeluruh.",
    "process": "Penggulung",
    "position": "Permukaan atas strip baja.",
    "causes": [
      "Mesin penggulungan (coiling machine) mengalami kebocoran air yang menyebabkan korosi lokal/menyeluruh."
    ],
    "handling": "Untuk tingkat sedang atau lebih tinggi, dilakukan pencatatan dan pemberitahuan segera kepada lini produksi.",
    "actions": [
      "Melakukan modifikasi pada pipa air penyemprot (spray water pipe) dan memasang pelindung penahan air."
    ],
    "severities": {
      "M": {
        "description": "Sedang: Permukaan mengalami penghitaman lokal yang tidak terlihat terlalu mencolok."
      },
      "H": {
        "description": "Parah: Seluruh permukaan atas gulungan mengalami penghitaman sangat jelas (Downgrade kualitas)."
      }
    }
  },
  {
    "code": "D03",
    "name": "Retakan Pembuatan Baja",
    "definition": "Garis hitam halus di permukaan strip baja, baik di tengah maupun tepi. Terjadi oksidasi lokal penghitaman dan sedikit pengelupasan. Terlihat retakan pada material dasar setelah digerinda.",
    "process": "Proses pengecoran kontinu (continuous casting)",
    "position": "Bagian tepi strip baja.",
    "causes": [
      "Suhu pengecoran terlalu tinggi.",
      "Cetakan kristalisasi (mold) mengalami keausan parah pada tahap akhir pemakaian."
    ],
    "handling": "Gulungan hitam tingkat parah ke atas diturunkan tingkat dan dialihkan ke pelanggan produk kulit putih.",
    "actions": [
      "Menurunkan suhu pengecoran logam cair.",
      "Mengganti cetakan kristalisasi (mold) secara berkala setelah mencapai batas tonase pengerjaan."
    ],
    "severities": {
      "M": {
        "description": "Sedang: Secara visual terlihat garis hitam tanpa pengelupasan, terjadi secara terputus-putus.",
      },
      "H": {
        "description": "Parah: Garis hitam menerus melintasi seluruh permukaan pelat, terdapat pengelupasan lokal, retakan bergerigi.",
      }
    }
  },
  {
    "code": "D21",
    "name": "Goresan Mekanis",
    "definition": "Bekas cekungan memanjang yang lurus, kontinu, tipis, dan panjang searah longitudinal pada bagian tepi. Berupa bekas gesekan murni tanpa oksidasi/retakan material dasar.",
    "process": "Proses pengecoran kontinu (continuous casting)",
    "position": "Bagian tepi strip baja.",
    "causes": [
      "Roller menempel benda asing dan macet (tidak berputar), menggores slab saat melewatinya."
    ],
    "handling": "Untuk tingkat cacat parah, dilakukan proses slitting (pemotongan strip) dan perapian tepi.",
    "actions": [
      "Sebelum proses pengecoran dimulai, periksa roller conveyor dan pastikan pelumasan berjalan dengan baik."
    ],
    "severities": {
      "H": {
        "description": "Parah: Goresan panjang menerus sepanjang pengerolan, panjang > 1 meter, lebar > 0.5 mm.",
      }
    }
  },
  {
    "code": "D38",
    "name": "Kawat Aluminium Tekan Masuk",
    "definition": "Tonjolan berwarna putih keperakan berbentuk titik terputus atau garis pendek di tepi pelat akibat kawat aluminium penanda jatuh dan tergilas masuk.",
    "process": "Proses pemindahan material",
    "position": "Bagian tepi strip baja, sisi slab yang terdapat tanda nomor tungku hasil penyemprotan.",
    "causes": [
      "Posisi penyemprotan nomor pada mesin penanda nomor (spray marking machine) belum disesuaikan dengan benar."
    ],
    "handling": "Untuk tingkat cacat parah, dilakukan proses slitting (pemotongan strip) dan perapian tepi.",
    "actions": [
      "Melakukan penyesuaian posisi dan jarak pada mesin penanda nomor (spray marking machine)."
    ],
    "severities": {
      "H": {
        "description": "Parah: Plat tepi lipat aluminium menonjol terus-menerus, panjang > 1 meter (Wajib slitting).",
      }
    }
  }
];

// Helper function to map defect code to appropriate high-quality image
const getImageUrlForCode = (_code: string): string | undefined => {
  return undefined;
};

export const defectsData: Defect[] = baseDefectsData.map(defect => {
  const cleanUrl = (url?: string) => {
    if (!url || typeof url !== "string") return undefined;
    if (url.startsWith('/assets/aistudio/') || url.startsWith('/assets/defect_photos/')) return url;
    if (
      url.startsWith('/assets/') ||
      url.startsWith('/src/assets/') ||
      url.startsWith('assets/') ||
      url.startsWith('src/assets/') ||
      url.includes('static_')
    ) {
      if (!url.startsWith('data:image/') && !url.startsWith('http://') && !url.startsWith('https://')) {
        return undefined;
      }
    }
    return url;
  };

  // Ambil gambar utama dari staticImages kustom jika ada
  const mainImg = cleanUrl(defect.imageUrl) || getStaticImage(defect.code) || staticImages[defect.code] || getImageUrlForCode(defect.code);
  
  // Ambil subCodes dan petakan image kustomnya jika ada
  const subCodes = defect.subCodes?.map(sub => ({
    ...sub,
    imageUrl: cleanUrl(getStaticImage(sub.code) || staticImages[sub.code] || sub.imageUrl) || mainImg
  }));

  // Ambil severities dan petakan image kustomnya jika ada
  const severities = defect.severities ? { ...defect.severities } : undefined;
  if (severities) {
    if (severities.L) {
      severities.L.imageUrl = cleanUrl(getStaticImage(`${defect.code}-severity-L`) || staticImages[`${defect.code}-severity-L`] || severities.L.imageUrl) || mainImg;
    }
    if (severities.M) {
      severities.M.imageUrl = cleanUrl(getStaticImage(`${defect.code}-severity-M`) || staticImages[`${defect.code}-severity-M`] || severities.M.imageUrl) || mainImg;
    }
    if (severities.H) {
      severities.H.imageUrl = cleanUrl(getStaticImage(`${defect.code}-severity-H`) || staticImages[`${defect.code}-severity-H`] || severities.H.imageUrl) || mainImg;
    }
    if (severities.S) {
      severities.S.imageUrl = cleanUrl(getStaticImage(`${defect.code}-severity-S`) || staticImages[`${defect.code}-severity-S`] || severities.S.imageUrl) || mainImg;
    }
  }

  return {
    ...defect,
    imageUrl: mainImg,
    subCodes,
    severities
  };
});
