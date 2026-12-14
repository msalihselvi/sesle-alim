/* Ekran ve telefonda saklama. Hesap cekirdek.js'te. */
(() => {
"use strict";
const C = Cekirdek, $ = id => document.getElementById(id);
const ANAHTAR = "sesle-alim-v1";
const ORNEK = "Ahmet'ten iki yüz kilo sarı üç yüz seksenden";

/* --- veri: her kayıtta kimlik, zaman, silindi (masaüstü sürümle aynı) --- */
const bosVeri = () => ({alimlar: [], saticilar: {}, cinsler: null, ogrenilen: {}, isletme: "", defterKod: "", cihazAdi: ""});
let veri = bosVeri(), kilitli = false;
function yukle() {
  try {
    const ham = localStorage.getItem(ANAHTAR);
    if (ham) veri = Object.assign(bosVeri(), JSON.parse(ham));
  } catch (e) {
    kilitli = true;   // okunamayan verinin üstüne yazma
    $("durum").textContent = "Telefondaki kayıtlar okunamadı; yeni kayıt saklanmaz.";
  }
}
function sakla() {
  if (kilitli) return false;
  let tamam = false;
  try { localStorage.setItem(ANAHTAR, JSON.stringify(veri)); tamam = true; }
  catch (e) { /* depolama yazılamadı */ }
  if (tamam) gonder();   // ortak defter açıksa değişenleri buluta yaz
  return tamam;
}
/* liste = (kullanıcının ya da başlangıç) + düzeltmelerden öğrenilenler */
function cinsler() {
  const temel = veri.cinsler && Object.keys(veri.cinsler).length ? veri.cinsler : C.VARSAYILAN_CINSLER;
  const sonuc = Object.fromEntries(Object.entries(temel).map(([ad, es]) => [ad, [...es]]));
  for (const [ad, es] of Object.entries(veri.ogrenilen || {}))
    sonuc[ad] = [...new Set([...(sonuc[ad] || []), ...es])];
  return sonuc;
}
const kimlik = () => crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
const simdi = () => new Date().toISOString();
const yerelGun = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const el = (etiket, ozellik = {}, ...cocuk) => {
  const e = Object.assign(document.createElement(etiket), ozellik);
  e.append(...cocuk);
  return e;
};

/* --- taslak --- */
let duzeltilen = null, cumleMetni = "";
const ALANLAR = [["satici", "Kişi"], ["cins", "Cins"], ["kg", "Kg"], ["fiyat", "Fiyat (TL/kg)"]];

function kalemKutusu(deger) {
  const kutu = el("div", {className: "kalem"});
  if (deger.yeniCins) kutu.dataset.yeniCins = deger.cins;
  const tutar = el("div", {className: "tutar"});
  const girdi = {};
  const hesapla = () => {
    const k = C.oku(girdi.kg.value), f = C.oku(girdi.fiyat.value);
    tutar.textContent = k === null || f === null ? "" : C.yaz(k * f) + " TL";
  };
  const alanlar = ALANLAR.map(([ad, baslik]) => {
    girdi[ad] = el("input", {value: deger[ad], name: ad, autocomplete: "off"});
    if (ad === "kg" || ad === "fiyat") { girdi[ad].inputMode = "decimal"; girdi[ad].oninput = hesapla; }
    if (ad === "satici") girdi[ad].setAttribute("list", "sListe");
    if (ad === "cins") girdi[ad].setAttribute("list", "cListe");
    const etiket = el("label", {textContent: baslik});
    if (ad === "satici") etiket.dataset.kisi = "1";
    return el("div", {}, etiket, girdi[ad]);
  });
  kutu.append(el("div", {className: "satir"}, alanlar[0], alanlar[1]),
              el("div", {className: "satir"}, alanlar[2], alanlar[3]), tutar);
  // alış mı satış mı cümleden gelir; yanlışsa tek dokunuşla değişir
  const turDugme = el("button", {type: "button"});
  const turYaz = tur => {
    kutu.dataset.tur = tur;
    kutu.querySelector("[data-kisi]").textContent = tur === "satis" ? "Alıcı" : "Satıcı";
    turDugme.className = "tur " + tur;
    turDugme.textContent = tur === "satis" ? "SATIŞ" : "ALIŞ";
  };
  turDugme.onclick = () => turYaz(kutu.dataset.tur === "satis" ? "alis" : "satis");
  kutu.prepend(turDugme);
  turYaz(deger.tur || "alis");
  hesapla();
  return kutu;
}

function veriListesi(id, adlar) {
  const d = $(id) || document.body.appendChild(el("datalist", {id}));
  d.replaceChildren(...adlar.map(a => el("option", {value: a})));
}

function taslakAc(satirlar, uyarilar) {
  veriListesi("sListe", Object.keys(veri.saticilar));
  veriListesi("cListe", Object.keys(cinsler()));
  $("kalemler").replaceChildren(...satirlar.map(kalemKutusu));
  $("uyari").textContent = uyarilar.join("\n");
  $("taslak").classList.remove("gizli");
}

function taslakKapat() {
  duzeltilen = null;
  $("taslak").classList.add("gizli");
  $("kalemler").replaceChildren();
}

const kutuya = n => n === null ? "" : C.yaz(n, 3);

function cikar() {
  clearTimeout(bekleme);
  const cumle = $("cumle").value.trim();
  if (!cumle) return;
  const kalemler = C.coz(cumle, Object.keys(veri.saticilar), cinsler());
  if (!kalemler.length) {
    $("durum").textContent = `Cümleden bir şey çıkmadı. Ör. ${ORNEK}`;
    return;
  }
  duzeltilen = null; cumleMetni = cumle;
  const uyarilar = [];
  for (const k of kalemler)
    for (const u of [...k.uyarilar, ...(k.yeniCins ? [`Yeni cins: ${k.cins}. Aslında başka bir cinsse düzeltin, öğrenirim.`] : []), ...(k.yeni ? [`Yeni kişi: ${k.satici} (onaylayınca kaydedilir)`] : [])])
      if (!uyarilar.includes(u)) uyarilar.push(u);
  taslakAc(kalemler.map(k => ({satici: k.satici, cins: k.cins, kg: kutuya(k.kg),
    fiyat: k.fiyat === null ? "" : C.yaz(k.fiyat), yeniCins: k.yeniCins, tur: k.tur})), uyarilar);
  $("durum").textContent = `Anlaşılan: “${cumle}”`;
  $("cumle").value = "";
  $("cumle").blur();
}

function onayla() {
  const saticilar = {...veri.saticilar}, hatalar = [], yeni = [], ogren = [];
  const eski = veri.alimlar.find(a => a.kimlik === duzeltilen);
  [...$("kalemler").children].forEach((kutu, sira) => {
    const al = ad => kutu.querySelector(`[name=${ad}]`).value.trim();
    let satici = al("satici").replace(/\s+/g, " "), cins = al("cins");
    const gram = Math.round((C.oku(al("kg")) || 0) * 1000), fiyat = Math.round((C.oku(al("fiyat")) || 0) * 100);
    const yok = [["kişi", !satici], ["cins", !cins], ["kg", gram <= 0], ["fiyat", fiyat <= 0]].filter(x => x[1]).map(x => x[0]);
    if (yok.length) { hatalar.push(`${sira + 1}. satırda eksik ya da geçersiz: ${yok.join(", ")}`); return; }
    const kayitli = Object.keys(saticilar).find(x => C.katla(x) === C.katla(satici));
    if (kayitli) satici = kayitli; else saticilar[satici] = "";
    const es = Object.entries(cinsler()).find(([ad, l]) => [ad, ...l].some(x => C.katla(x) === C.katla(cins)));
    cins = es ? es[0] : C.baslik(cins);
    // öğren: tanınmayan söz hangi cinse düzeltildiyse bir dahaki sefere o
    const soylenen = kutu.dataset.yeniCins || "";
    if (soylenen && C.katla(soylenen) !== C.katla(cins)) ogren.push([cins, soylenen.toLocaleLowerCase("tr")]);
    else if (!es) ogren.push([cins, cins.toLocaleLowerCase("tr")]);
    const alan = {tur: kutu.dataset.tur, satici, cins, gram, fiyat, cumle: cumleMetni, guncelleme: simdi()};
    if (eski && !yeni.length) yeni.push({...eski, ...alan});
    else {
      const d = new Date();
      yeni.push({kimlik: kimlik(), olusturma: simdi(), silindi: false, islendi: false, cihaz: veri.cihazAdi || "",
        tarih: eski ? eski.tarih : yerelGun(d),
        saat: eski ? eski.saat : d.toTimeString().slice(0, 5), ...alan});
    }
  });
  if (hatalar.length || !yeni.length) { $("uyari").textContent = hatalar.join("\n"); return; }
  const once = JSON.stringify(veri);
  veri.saticilar = saticilar;
  veri.ogrenilen = veri.ogrenilen || {};
  for (const [ad, soz] of ogren)
    veri.ogrenilen[ad] = [...new Set([...(veri.ogrenilen[ad] || []), soz])];
  veri.alimlar = veri.alimlar.filter(a => !yeni.some(y => y.kimlik === a.kimlik)).concat(yeni);
  if (!sakla()) {
    veri = JSON.parse(once);
    $("uyari").textContent = "Kaydedilemedi: telefon depolamaya izin vermiyor.";
    return;
  }
  taslakKapat();
  $("tarih").value = yeni[0].tarih;
  ciz();
  $("durum").textContent = "Kaydedildi. Sıradaki…";
}

/* --- liste --- */
let secili = null;
let islenenGoster = false;   // "işledim" işaretlenenler varsayılan olarak gizli
const gunHepsi = () => veri.alimlar.filter(a => !a.silindi && a.tarih === $("tarih").value);
const gunun = () => gunHepsi().filter(a => islenenGoster || !a.islendi)
  .sort((a, b) => (a.saat + a.olusturma).localeCompare(b.saat + b.olusturma));

function ciz() {
  const gun = gunun();
  if (!gun.some(a => a.kimlik === secili)) secili = null;
  const sec = gun.find(a => a.kimlik === secili);
  const liste = $("liste");
  liste.replaceChildren();
  for (const a of gun) {
    const dugme = el("button", {className: "kayit " + C.turu(a)},
      el("span", {className: "ust"}, el("span", {textContent: a.satici}),
         el("span", {textContent: C.tlYaz(C.tutarKurus(a)) + " TL"})),
      el("small", {textContent: `${C.turu(a) === "satis" ? "Satış" : "Alış"} · ${a.saat} · ${a.cins} · ${C.kgYaz(a.gram)} kg × ${C.tlYaz(a.fiyat)}${a.cihaz ? " · " + a.cihaz : ""}`}));
    dugme.onclick = () => { secili = secili === a.kimlik ? null : a.kimlik; ciz(); };
    // gün sonunda bilgisayara geçirilenler "işledim" ile listeden kalkar
    const isle = el("input", {type: "checkbox", checked: !!a.islendi});
    isle.setAttribute("aria-label", "İşledim");
    isle.onchange = () => { a.islendi = isle.checked; a.guncelleme = simdi(); sakla(); ciz(); };
    liste.append(el("div", {className: "kayitSatir"}, el("label", {className: "isle"}, isle, el("span", {textContent: "İşledim"})), dugme));
    if (a.kimlik === secili) {
      const duzelt = el("button", {textContent: "Düzelt"});
      duzelt.onclick = () => {
        duzeltilen = a.kimlik; cumleMetni = a.cumle;
        taslakAc([{satici: a.satici, cins: a.cins, kg: C.kgYaz(a.gram), fiyat: C.tlYaz(a.fiyat), tur: C.turu(a)}], []);
        $("durum").textContent = "Kayıt düzeltiliyor; Onayla ile değişir.";
        scrollTo({top: 0, behavior: "smooth"});
      };
      const sil = el("button", {textContent: "Sil"});
      sil.onclick = () => {
        if (sil.textContent === "Sil") { sil.textContent = "Eminim, sil"; return; }
        a.silindi = true; a.guncelleme = simdi();
        if (duzeltilen === a.kimlik) taslakKapat();
        sakla(); ciz();
      };
      liste.append(el("div", {className: "satir eylem"}, duzelt, sil));
    }
  }
  // seçili kayıt varsa çıktı yalnız o satıcının fişi
  const cikti = sec ? gun.filter(a => a.satici === sec.satici) : gun;
  const islenen = gunHepsi().filter(a => a.islendi).length;
  if (!gun.length) liste.append(el("p", {className: "soluk", textContent: islenen && !islenenGoster ? "Hepsi işlendi ✓" : "Bu günde işlem yok."}));
  const dugmeIslenen = $("islenenDugme");
  dugmeIslenen.classList.toggle("gizli", !islenen);
  dugmeIslenen.textContent = islenenGoster ? "İşlenenleri gizle" : `İşlenenleri göster (${islenen})`;
  const ozet = [];
  for (const [tur, ad] of [["alis", "Alış"], ["satis", "Satış"]]) {
    const l = cikti.filter(x => C.turu(x) === tur);
    if (!l.length) continue;
    const t = C.toplam(l);
    ozet.push(el("div", {className: "ozet " + tur},
      el("b", {textContent: `${ad}: ${C.kgYaz(t.gram)} kg · ${C.tlYaz(t.kurus)} TL`}),
      el("small", {textContent: [...t.cinsler].map(([c, [g]]) => `${c} ${C.kgYaz(g)} kg`).join(" · ")})));
  }
  if (sec && ozet.length) ozet.unshift(el("p", {className: "soluk", textContent: sec.satici}));
  $("toplam").replaceChildren(...ozet);
  $("paylas").classList.toggle("gizli", !cikti.length);
  if (cikti.length) {
    const adlar = new Set(cikti.map(a => a.satici));
    const no = adlar.size === 1 ? C.whatsappNo(veri.saticilar[cikti[0].satici]) : "";
    const metin = C.whatsappMetni(cikti, $("tarih").value, veri.isletme);
    $("wa").href = `https://wa.me/${no}?text=${encodeURIComponent(metin)}`;
    $("kopyala").onclick = () => navigator.clipboard.writeText(metin)
      .then(() => { $("kopyala").textContent = "Kopyalandı"; setTimeout(() => $("kopyala").textContent = "Metni kopyala", 1500); })
      .catch(() => alert(metin));
  }
}

/* --- ses: tarayıcıda telefonun tanıyıcısı, iPhone ana ekranında klavye mikrofonu --- */
const Tanima = window.SpeechRecognition || window.webkitSpeechRecognition;
const klavyeIpucu = "Klavyedeki 🎤 tuşuyla söyleyebilirsiniz.";

/* iPhone'da ana ekrandan açılınca tanıyıcı ikinci konuşmada ses almıyor
   (sayfayı yenilemek de çözmedi). Orada ikinciden sonra klavyenin mikrofonu;
   susunca kg ve fiyat tamamsa kayıt kendiliğinden çıkar. */
let bekleme = 0;
function klavyeyle() {

  $("cumle").value = "";
  $("cumle").focus();
  $("durum").textContent = "Klavyedeki 🎤 tuşuna dokunup söyleyin; susunca kayıt çıkar.";
}
$("cumle").addEventListener("input", () => {
  clearTimeout(bekleme);

  bekleme = setTimeout(() => {
    const kalemler = C.coz($("cumle").value, Object.keys(veri.saticilar), cinsler());
    if (kalemler.length && kalemler.every(k => k.kg !== null && k.fiyat !== null)) cikar();
  }, 3500);
});

let oturum = null;
function dinle() {
  const mik = $("mik"), t = new Tanima();
  t.lang = "tr-TR"; t.interimResults = true; t.continuous = false;
  let hata = "", metin = "", sayac = 0;
  const sure = (ms, is_) => { clearTimeout(sayac); sayac = setTimeout(is_, ms); };
  const bitir = () => {
    if (oturum !== o) return;
    oturum = null; clearTimeout(sayac);
    t.onresult = t.onerror = t.onend = null;
    try { t.abort(); } catch (e) {}          // mikrofonu bırak
    mik.textContent = "🎤 Konuş"; mik.classList.remove("dinliyor");
    if (metin.trim()) { $("cumle").value = metin.trim(); cikar(); }
    else $("durum").textContent = (hata && hata !== "no-speech" && hata !== "aborted"
      ? "Mikrofon açılamadı. " : "Ses duyulmadı, tekrar deneyin. ") + klavyeIpucu;
  };
  const dur = () => {
    try { t.stop(); } catch (e) {}
    sure(1500, bitir);                       // "bitti" gelmezse kendimiz bitir
  };
  const o = {dur, bitir};
  t.onresult = e => {
    metin = [...e.results].map(r => r[0].transcript).join(" ");
    $("cumle").value = metin;
    sure(e.results[e.results.length - 1].isFinal ? 600 : 2500, dur);
  };
  t.onerror = e => { hata = e.error; sure(300, bitir); };
  t.onend = bitir;
  try { t.start(); }
  catch (e) { $("durum").textContent = "Mikrofon açılamadı. " + klavyeIpucu; return; }
  oturum = o;
  $("cumle").value = "";
  mik.textContent = "■ Bitir"; mik.classList.add("dinliyor");
  $("durum").textContent = "Dinliyorum…";
  sure(9000, dur);                           // hiç ses gelmezse
}

if (Tanima || navigator.standalone) {
  $("mik").classList.remove("gizli");
  // ana ekranda tanıyıcı açılış başına bir kez çalışıyor; sonrası klavyeden
  let sesKullanildi = false;
  $("mik").onclick = () => {
    if (oturum) return oturum.dur();
    if (!Tanima || (navigator.standalone && sesKullanildi)) return klavyeyle();
    sesKullanildi = true;
    dinle();
  };
  document.addEventListener("visibilitychange", () => { if (document.hidden && oturum) oturum.bitir(); });
} else $("durum").textContent = "Cümleyi yazın ya da klavyedeki 🎤 tuşuyla söyleyin.";

/* --- ortak defter: telefonlar ve bilgisayar aynı kodla katılır (Firebase) ---
   Web ayarları gizli değildir; erişimi defter kodu ve Firestore kuralları korur.
   Cari Defteri'nin projesi kullanılır, kayıtlar ayrı "sesleAlim" koleksiyonuna yazılır. */
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyD2pvWo0g9-k2lM5H1X41dF1O-aqE2992Q",
  authDomain: "cari-defteri.firebaseapp.com",
  projectId: "cari-defteri",
  storageBucket: "cari-defteri.firebasestorage.app",
  messagingSenderId: "658401193436",
  appId: "1:658401193436:web:db5498a28847594d22f319"
};
const FB_SURUM = "10.14.1";
const KOD_HARF = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const kodTemiz = k => String(k || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const kodGoster = k => (kodTemiz(k).match(/.{1,4}/g) || []).join("-");
const yeniKod = () => [...crypto.getRandomValues(new Uint32Array(24))].map(n => KOD_HARF[n % KOD_HARF.length]).join("");
const bulut = {db: null, abone: null, son: {}, durum: "kapali", hata: "", nesil: 0};

const betikler = {};
const betikYukle = src => betikler[src] || (betikler[src] = new Promise((ok, red) => {
  const s = el("script", {src});
  s.onload = ok; s.onerror = () => { delete betikler[src]; red(new Error("internet")); };
  document.head.append(s);
}));
async function dbHazirla() {
  const t = n => `https://www.gstatic.com/firebasejs/${FB_SURUM}/firebase-${n}-compat.js`;
  await betikYukle(t("app")); await betikYukle(t("auth")); await betikYukle(t("firestore"));
  if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
  const db = firebase.firestore();
  try { await db.enablePersistence({synchronizeTabs: true}); } catch (e) { /* çevrimdışı önbellek yoksa da olur */ }
  await firebase.auth().signInAnonymously();
  return db;
}
const kayitlarRef = () => bulut.db.collection("sesleAlim").doc(kodTemiz(veri.defterKod)).collection("kayitlar");

function durumYaz() {
  const e = $("bulutDurum");
  if (!e) return;
  const hataMetni = {"permission-denied": "Firebase kuralları sesleAlim koleksiyonuna izin vermiyor (kuralların eklenmesi gerekiyor).",
    "internet": "İnternet yok; bağlanınca eşitlenir."}[bulut.hata] || `Bağlanamadı (${bulut.hata}).`;
  e.textContent = !veri.defterKod ? "Ortak defter kapalı: kayıtlar yalnız bu cihazda."
    : bulut.durum === "acik" ? "Bağlı: kayıtlar ortak defterle eşitleniyor."
    : bulut.durum === "hata" ? hataMetni : "Bağlanıyor…";
  $("kodKutu").classList.toggle("gizli", !veri.defterKod);
  $("kodYok").classList.toggle("gizli", !!veri.defterKod);
  $("kodYazi").textContent = kodGoster(veri.defterKod);
}

/* yerelde olup bulutta olmayan ya da yeni olan kayıtları yazar */
function gonder() {
  if (bulut.durum !== "acik" || !bulut.db || !veri.defterKod) return;
  const bekleyen = veri.alimlar.filter(a => bulut.son[a.kimlik] !== JSON.stringify(a));
  const ref = kayitlarRef(), ts = firebase.firestore.FieldValue.serverTimestamp();
  for (let i = 0; i < bekleyen.length; i += 400) {
    const parca = bekleyen.slice(i, i + 400), toplu = bulut.db.batch();
    for (const a of parca) { const j = JSON.stringify(a); bulut.son[a.kimlik] = j; toplu.set(ref.doc(a.kimlik), {veri: JSON.parse(j), t: ts}); }
    toplu.commit().catch(e => {
      parca.forEach(a => delete bulut.son[a.kimlik]);   // sonra yeniden denensin
      bulut.durum = "hata"; bulut.hata = e.code || "yazma"; durumYaz();
    });
  }
}
/* gelen kayıt yerelden yeniyse (guncelleme) onu alır */
function uzaktanAl(snap) {
  const yerel = new Map(veri.alimlar.map(a => [a.kimlik, a]));
  let degisti = false;
  for (const d of snap.docChanges()) {
    if (d.type === "removed") continue;
    const u = (d.doc.data() || {}).veri;
    if (!u || !u.kimlik || !Number.isFinite(u.gram) || !Number.isFinite(u.fiyat) || typeof u.satici !== "string") continue;
    const y = yerel.get(u.kimlik);
    if (!y || String(u.guncelleme) > String(y.guncelleme)) {
      yerel.set(u.kimlik, u); bulut.son[u.kimlik] = JSON.stringify(u); degisti = true;
      if (!veri.saticilar[u.satici] && !u.silindi) veri.saticilar[u.satici] = "";   // gelen kişiyi tanı
    }
  }
  if (!degisti) return;
  veri.alimlar = [...yerel.values()];
  sakla(); ciz();
}
async function baglan() {
  if (bulut.abone) { bulut.abone(); bulut.abone = null; }
  const nesil = ++bulut.nesil;
  bulut.son = {}; bulut.hata = "";
  if (!veri.defterKod) { bulut.durum = "kapali"; durumYaz(); return; }
  bulut.durum = "baglaniyor"; durumYaz();
  try {
    bulut.db = bulut.db || await dbHazirla();
    if (nesil !== bulut.nesil) return;
    bulut.durum = "acik";
    bulut.abone = kayitlarRef().onSnapshot(snap => {
      if (nesil !== bulut.nesil) return;
      bulut.durum = "acik"; bulut.hata = "";
      uzaktanAl(snap); gonder(); durumYaz();
    }, e => { bulut.durum = "hata"; bulut.hata = e.code || "okuma"; durumYaz(); });
  } catch (e) {
    if (nesil !== bulut.nesil) return;
    bulut.durum = "hata"; bulut.hata = e.message === "internet" ? "internet" : (e.code || "baglanti"); durumYaz();
  }
}
function defterAyarla(kod) {
  veri.defterKod = kod; sakla(); baglan(); ayarAc();
}
$("yeniDefter").onclick = () => defterAyarla(yeniKod());
$("katil").onclick = () => {
  const kod = kodTemiz($("katilKod").value);
  if (kod.length !== 24) { alert("Kod 24 harf/rakam olmalı (örn. ABCD-EFGH-…)."); return; }
  defterAyarla(kod);
};
$("ayril").onclick = () => { if (confirm("Ortak defterden ayrılınsın mı? Bu cihazdaki kayıtlar silinmez.")) defterAyarla(""); };
$("kodKopya").onclick = () => navigator.clipboard.writeText(kodGoster(veri.defterKod))
  .then(() => { $("kodKopya").textContent = "Kopyalandı"; setTimeout(() => $("kodKopya").textContent = "Kodu kopyala", 1500); })
  .catch(() => alert(kodGoster(veri.defterKod)));
addEventListener("online", () => { if (veri.defterKod && bulut.durum !== "acik") baglan(); });

/* --- ayarlar ve yedek --- */
function ayarAc() {
  $("isletme").value = veri.isletme;
  $("cihazAdi").value = veri.cihazAdi || "";
  durumYaz();
  $("cinsler").value = Object.entries(cinsler()).map(([ad, es]) => `${ad}: ${es.join(", ")}`).join("\n");
  $("saticilar").value = Object.keys(veri.saticilar).sort((a, b) => a.localeCompare(b, "tr"))
    .map(ad => veri.saticilar[ad] ? `${ad} ; ${veri.saticilar[ad]}` : ad).join("\n");
  if (!$("ayar").open) $("ayar").showModal();
}
function ayarKaydet() {
  veri.isletme = $("isletme").value.trim();
  veri.cihazAdi = $("cihazAdi").value.trim();
  const c = {}, s = {};
  for (const satir of $("cinsler").value.split("\n")) {
    const [ad, ...es] = satir.split(":");
    if (ad.trim()) c[ad.trim()] = es.join(":").split(",").map(x => x.trim()).filter(Boolean);
  }
  for (const satir of $("saticilar").value.split("\n")) {
    const [ad, ...tel] = satir.split(";");
    const temiz = ad.trim().replace(/\s+/g, " ");
    if (temiz) s[temiz] = tel.join(";").trim();
  }
  veri.cinsler = Object.keys(c).length ? c : null;
  veri.ogrenilen = {};          // ayar kutusu öğrenilenleri de içeriyor
  veri.saticilar = s;
  sakla(); $("ayar").close(); ciz();
}
async function yedekAl() {
  const ad = `sesle-alim-${yerelGun(new Date())}.sesalim`;
  const dosya = new File([JSON.stringify(veri)], ad, {type: "application/octet-stream"});
  if (navigator.canShare && navigator.canShare({files: [dosya]})) {
    try { await navigator.share({files: [dosya]}); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  const a = el("a", {href: URL.createObjectURL(dosya), download: ad});
  document.body.append(a); a.click(); a.remove();
}
/* yedek yükle = birleştir: aynı kimlikte yeni olan kalır */
async function yedekYukle(girdi) {
  const dosya = girdi.files[0];
  girdi.value = "";
  if (!dosya) return;
  try {
    const y = JSON.parse(await dosya.text());
    if (!Array.isArray(y.alimlar)) throw new Error("biçim");
    const hepsi = new Map(veri.alimlar.map(a => [a.kimlik, a]));
    for (const a of y.alimlar) {
      if (!a.kimlik || !Number.isFinite(a.gram) || !Number.isFinite(a.fiyat) || typeof a.satici !== "string") continue;
      const var_ = hepsi.get(a.kimlik);
      if (!var_ || String(a.guncelleme) > String(var_.guncelleme)) hepsi.set(a.kimlik, a);
    }
    veri.alimlar = [...hepsi.values()];
    veri.saticilar = {...(y.saticilar || {}), ...veri.saticilar};
    veri.cinsler = veri.cinsler || y.cinsler || null;
    veri.ogrenilen = {...(y.ogrenilen || {}), ...veri.ogrenilen};
    veri.isletme = veri.isletme || y.isletme || "";
    sakla(); $("ayar").close(); ciz();
    $("durum").textContent = "Yedek yüklendi.";
  } catch (e) { alert("Bu dosya bir Sesle Alım yedeği değil."); }
}


$("onayla").onclick = onayla;
$("vazgec").onclick = () => { taslakKapat(); $("durum").textContent = "Söyleyin ya da yazın."; };
$("cumle").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); cikar(); } };
$("ayarAc").onclick = ayarAc;
$("ayarKapat").onclick = () => $("ayar").close();
$("ayarKaydet").onclick = ayarKaydet;
$("yedekAl").onclick = yedekAl;
$("yedekDosya").onchange = e => yedekYukle(e.target);
$("tarih").onchange = () => { secili = null; ciz(); };
$("islenenDugme").onclick = () => { islenenGoster = !islenenGoster; ciz(); };

yukle();
$("tarih").value = yerelGun(new Date());
ciz();
baglan();
/* iPhone Kestirmesi: dikte edilen cümle adresin # kısmında gelir
   (# kısmı sunucuya gönderilmez). */
function adrestenAl() {
  if (!location.hash.startsWith("#s=")) return;
  let cumle = location.hash.slice(3);
  try { cumle = decodeURIComponent(cumle); } catch (e) {}
  history.replaceState(null, "", location.pathname);   // yenilemede tekrarlanmasın
  $("cumle").value = cumle;
  cikar();
}
adrestenAl();
addEventListener("hashchange", adrestenAl);
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
})();
