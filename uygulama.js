/* Ekran ve telefonda saklama. Hesap cekirdek.js'te. */
(() => {
"use strict";
const C = Cekirdek, $ = id => document.getElementById(id);
const ANAHTAR = "sesle-alim-v1";
const SURUM = "v3";
const ORNEK = "Ahmet'ten iki yüz kilo sarı üç yüz seksenden";

/* --- veri: her kayıtta kimlik, zaman, silindi (masaüstü sürümle aynı) --- */
const bosVeri = () => ({alimlar: [], saticilar: {}, cinsler: null, isletme: ""});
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
  try { localStorage.setItem(ANAHTAR, JSON.stringify(veri)); return true; }
  catch (e) { return false; }
}
const cinsler = () => veri.cinsler && Object.keys(veri.cinsler).length ? veri.cinsler : C.VARSAYILAN_CINSLER;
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
const ALANLAR = [["satici", "Satıcı"], ["cins", "Cins"], ["kg", "Kg"], ["fiyat", "Fiyat (TL/kg)"]];

function kalemKutusu(deger) {
  const kutu = el("div", {className: "kalem"});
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
    return el("div", {}, el("label", {textContent: baslik}), girdi[ad]);
  });
  kutu.append(el("div", {className: "satir"}, alanlar[0], alanlar[1]),
              el("div", {className: "satir"}, alanlar[2], alanlar[3]), tutar);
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
  const cumle = $("cumle").value.trim();
  if (!cumle) return;
  const kalemler = C.ayristir(cumle, Object.keys(veri.saticilar), cinsler());
  if (!kalemler.length) {
    $("durum").textContent = `Cümleden bir şey çıkmadı. Ör. ${ORNEK}`;
    return;
  }
  duzeltilen = null; cumleMetni = cumle;
  const uyarilar = [];
  for (const k of kalemler)
    for (const u of [...k.uyarilar, ...(k.yeni ? [`Yeni satıcı: ${k.satici} (onaylayınca kaydedilir)`] : [])])
      if (!uyarilar.includes(u)) uyarilar.push(u);
  taslakAc(kalemler.map(k => ({satici: k.satici, cins: k.cins, kg: kutuya(k.kg),
    fiyat: k.fiyat === null ? "" : C.yaz(k.fiyat)})), uyarilar);
  $("durum").textContent = `Anlaşılan: “${cumle}”`;
  $("cumle").value = "";
  $("cumle").blur();
}

function onayla() {
  const saticilar = {...veri.saticilar}, hatalar = [], yeni = [];
  const eski = veri.alimlar.find(a => a.kimlik === duzeltilen);
  [...$("kalemler").children].forEach((kutu, sira) => {
    const al = ad => kutu.querySelector(`[name=${ad}]`).value.trim();
    let satici = al("satici").replace(/\s+/g, " "), cins = al("cins");
    const gram = Math.round((C.oku(al("kg")) || 0) * 1000), fiyat = Math.round((C.oku(al("fiyat")) || 0) * 100);
    const yok = [["satıcı", !satici], ["cins", !cins], ["kg", gram <= 0], ["fiyat", fiyat <= 0]].filter(x => x[1]).map(x => x[0]);
    if (yok.length) { hatalar.push(`${sira + 1}. satırda eksik ya da geçersiz: ${yok.join(", ")}`); return; }
    const kayitli = Object.keys(saticilar).find(x => C.katla(x) === C.katla(satici));
    if (kayitli) satici = kayitli; else saticilar[satici] = "";
    const es = Object.entries(cinsler()).find(([ad, l]) => [ad, ...l].some(x => C.katla(x) === C.katla(cins)));
    cins = es ? es[0] : C.baslik(cins);
    const alan = {satici, cins, gram, fiyat, cumle: cumleMetni, guncelleme: simdi()};
    if (eski && !yeni.length) yeni.push({...eski, ...alan});
    else {
      const d = new Date();
      yeni.push({kimlik: kimlik(), olusturma: simdi(), silindi: false,
        tarih: eski ? eski.tarih : yerelGun(d),
        saat: eski ? eski.saat : d.toTimeString().slice(0, 5), ...alan});
    }
  });
  if (hatalar.length || !yeni.length) { $("uyari").textContent = hatalar.join("\n"); return; }
  const once = JSON.stringify(veri);
  veri.saticilar = saticilar;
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
const gunun = () => veri.alimlar.filter(a => !a.silindi && a.tarih === $("tarih").value)
  .sort((a, b) => (a.saat + a.olusturma).localeCompare(b.saat + b.olusturma));

function ciz() {
  const gun = gunun();
  if (!gun.some(a => a.kimlik === secili)) secili = null;
  const sec = gun.find(a => a.kimlik === secili);
  const liste = $("liste");
  liste.replaceChildren();
  for (const a of gun) {
    const dugme = el("button", {className: "kayit"},
      el("span", {className: "ust"}, el("span", {textContent: a.satici}),
         el("span", {textContent: C.tlYaz(C.tutarKurus(a)) + " TL"})),
      el("small", {textContent: `${a.saat} · ${a.cins} · ${C.kgYaz(a.gram)} kg × ${C.tlYaz(a.fiyat)}`}));
    dugme.onclick = () => { secili = secili === a.kimlik ? null : a.kimlik; ciz(); };
    liste.append(dugme);
    if (a.kimlik === secili) {
      const duzelt = el("button", {textContent: "Düzelt"});
      duzelt.onclick = () => {
        duzeltilen = a.kimlik; cumleMetni = a.cumle;
        taslakAc([{satici: a.satici, cins: a.cins, kg: C.kgYaz(a.gram), fiyat: C.tlYaz(a.fiyat)}], []);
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
  const t = C.toplam(cikti);
  if (!gun.length) liste.append(el("p", {className: "soluk", textContent: "Bu günde alım yok."}));
  $("toplam").textContent = gun.length ? `${sec ? sec.satici : "Toplam"}: ${C.kgYaz(t.gram)} kg · ${C.tlYaz(t.kurus)} TL` : "";
  $("kirilim").textContent = [...t.cinsler].map(([c, [g]]) => `${c} ${C.kgYaz(g)} kg`).join(" · ");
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

/* --- ses: telefonun/tarayıcının kendi tanıyıcısı --- */
const Tanima = window.SpeechRecognition || window.webkitSpeechRecognition;
const klavyeIpucu = "Klavyedeki 🎤 tuşuyla söyleyebilirsiniz.";
if (Tanima) {
  // iPhone'da tanıyıcı ikinci kullanımda "bitti" haberini vermeyebiliyor:
  // her konuşma yeni nesneyle açılır ve süre dolunca bizim tarafımızdan kapatılır.
  const mik = $("mik");
  let oturum = null;
  mik.classList.remove("gizli");
  let kacinci = 0;

  function dinle() {
    const t = new Tanima();
    t.lang = "tr-TR"; t.interimResults = true; t.continuous = false;
    let hata = "", metin = "", sayac = 0;
    // geçici tanı: telefonun hangi adımda takıldığını gösterir
    const no = ++kacinci, bas = Date.now(), iz = [];
    const not = ad => {
      iz.push(`${ad} ${((Date.now() - bas) / 1000).toFixed(1)}`);
      $("iz").textContent = `${SURUM} · ${navigator.standalone ? "ana ekran" : "tarayıcı"} · ${no}. konuşma: ${iz.join(", ")}`;
    };
    for (const [olay, ad] of [["onstart", "başladı"], ["onaudiostart", "mikrofon"], ["onspeechstart", "ses"], ["onspeechend", "sustu"]])
      t[olay] = () => not(ad);
    const sure = (ms, is_) => { clearTimeout(sayac); sayac = setTimeout(is_, ms); };
    const bitir = () => {
      if (oturum !== o) return;
      oturum = null; clearTimeout(sayac);
      not(metin.trim() ? "kapandı (yazı var)" : "kapandı (yazı yok)");
      t.onresult = t.onerror = t.onend = null;
      try { t.abort(); } catch (e) {}          // mikrofonu bırak
      mik.textContent = "🎤 Konuş"; mik.classList.remove("dinliyor");
      if (metin.trim()) { $("cumle").value = metin.trim(); cikar(); }
      else $("durum").textContent = (hata && hata !== "no-speech" && hata !== "aborted"
        ? "Mikrofon açılamadı. " : "Ses duyulmadı, tekrar deneyin. ") + klavyeIpucu;
    };
    const dur = () => {
      not("durdur");
      try { t.stop(); } catch (e) {}
      sure(1500, bitir);                       // "bitti" gelmezse kendimiz bitir
    };
    const o = {dur, bitir};
    t.onresult = e => {
      not("yazı");
      metin = [...e.results].map(r => r[0].transcript).join(" ");
      $("cumle").value = metin;
      sure(e.results[e.results.length - 1].isFinal ? 600 : 2500, dur);
    };
    t.onerror = e => { hata = e.error; not("hata:" + e.error); sure(300, bitir); };
    t.onend = () => { not("bitti"); bitir(); };
    try { t.start(); }
    catch (e) { not("açılamadı:" + e.name); $("durum").textContent = "Mikrofon açılamadı. " + klavyeIpucu; return; }
    oturum = o;
    $("cumle").value = "";
    mik.textContent = "■ Bitir"; mik.classList.add("dinliyor");
    $("durum").textContent = "Dinliyorum…";
    sure(9000, dur);                           // hiç ses gelmezse
  }

  mik.onclick = () => oturum ? oturum.dur() : dinle();
  document.addEventListener("visibilitychange", () => { if (document.hidden && oturum) oturum.bitir(); });
} else $("durum").textContent = "Cümleyi yazın ya da klavyedeki 🎤 tuşuyla söyleyin.";

/* --- ayarlar ve yedek --- */
function ayarAc() {
  $("isletme").value = veri.isletme;
  $("cinsler").value = Object.entries(cinsler()).map(([ad, es]) => `${ad}: ${es.join(", ")}`).join("\n");
  $("saticilar").value = Object.keys(veri.saticilar).sort((a, b) => a.localeCompare(b, "tr"))
    .map(ad => veri.saticilar[ad] ? `${ad} ; ${veri.saticilar[ad]}` : ad).join("\n");
  $("ayar").showModal();
}
function ayarKaydet() {
  veri.isletme = $("isletme").value.trim();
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
    veri.isletme = veri.isletme || y.isletme || "";
    sakla(); $("ayar").close(); ciz();
    $("durum").textContent = "Yedek yüklendi.";
  } catch (e) { alert("Bu dosya bir Sesle Alım yedeği değil."); }
}

$("cikar").onclick = cikar;
$("onayla").onclick = onayla;
$("vazgec").onclick = () => { taslakKapat(); $("durum").textContent = "Söyleyin ya da yazın, sonra “Çıkar”."; };
$("cumle").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); cikar(); } };
$("ayarAc").onclick = ayarAc;
$("ayarKapat").onclick = () => $("ayar").close();
$("ayarKaydet").onclick = ayarKaydet;
$("yedekAl").onclick = yedekAl;
$("yedekDosya").onchange = e => yedekYukle(e.target);
$("tarih").onchange = () => { secili = null; ciz(); };

yukle();
$("tarih").value = yerelGun(new Date());
ciz();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
})();
