/* Sesle Alım çekirdeği: sesle_alim/sayi.py + ayristir.py + cikti.py'nin birebir
   JavaScript karşılığı. Ekran/depolama yok. Python ile karşılaştırma:
   tools/web_karsilastir.py */
const Cekirdek = (() => {
"use strict";
const kume = s => new Set(s.split(" "));
const kucult = s => String(s).replace(/İ/g, "i").replace(/I/g, "ı").toLowerCase().replace(/̇/g, "");
const TR = {"ç":"c","ğ":"g","ı":"i","ö":"o","ş":"s","ü":"u","â":"a","î":"i","û":"u"};
const katla = s => kucult(s).replace(/[çğıöşüâîû]/g, c => TR[c]);

/* --- sayılar --- */
const SOZLER = {bir:["bir",1], iki:["bir",2], uc:["bir",3], dort:["bir",4], bes:["bir",5],
  alti:["bir",6], yedi:["bir",7], sekiz:["bir",8], dokuz:["bir",9], on:["onlu",10],
  yirmi:["onlu",20], otuz:["onlu",30], kirk:["onlu",40], elli:["onlu",50], altmis:["onlu",60],
  yetmis:["onlu",70], seksen:["onlu",80], doksan:["onlu",90], dord:["bir",4], yuz:["yuz",100],
  bin:["bin",1000], milyon:["milyon",1000000], sifir:["sifir",0], bucuk:["bucuk",0.5],
  yarim:["yarim",0.5], ceyrek:["yarim",0.25]};
const EKLER = ["","den","dan","ten","tan","e","a","ye","ya","lik","luk","er","ser","de","da"];
const SIRALI = Object.keys(SOZLER).sort((a, b) => b.length - a.length);
const yuvarla = (x, n = 6) => Math.round(x * 10 ** n) / 10 ** n;

function sozlereBol(s) {
  if (!s) return null;
  for (const soz of SIRALI) {
    if (!s.startsWith(soz)) continue;
    const kalan = s.slice(soz.length);
    const alt = sozlereBol(kalan);
    if (alt) return [[soz, ...alt[0]], alt[1]];
    if (EKLER.includes(kalan) && (soz !== "dord" || kalan === "e" || kalan === "a"))
      return [[soz], kalan];
  }
  return null;
}

function rakamOku(s) {
  const say = c => s.split(c).length - 1;
  let t = s;
  if (say(",")) t = say(",") > 1 ? s.replace(/[.,]/g, "") : s.replace(/\./g, "").replace(",", ".");
  else if (say(".")) {
    const p = s.split(".");
    if ((p[0] !== "0" && p.slice(1).every(x => x.length === 3)) || p.length > 2) t = p.join("");
  }
  const n = Number(t);
  return t !== "" && Number.isFinite(n) ? n : NaN;
}

class Grup {
  constructor() { this.toplam = 0; this.kume = 0; this.dolu = new Set(); this.olcek = 0;
    this.bitti = false; this.bos = true; }
  ekle(tur, v) {
    if (tur === "bir") {
      if (this.bitti || this.dolu.has("bir") || this.dolu.has("rakam")) return false;
      this.kume += v; this.dolu.add("bir");
    } else if (tur === "onlu") {
      if (this.bitti || ["bir","onlu","rakam"].some(x => this.dolu.has(x))) return false;
      this.kume += v; this.dolu.add("onlu");
    } else if (tur === "yuz") {
      if (this.dolu.has("yuz") || this.dolu.has("onlu") || this.kume >= 10) return false;
      this.kume = (this.kume || 1) * 100; this.dolu = new Set(["yuz"]); this.bitti = false;
    } else if (tur === "bin" || tur === "milyon") {
      if (this.olcek && this.olcek <= v) return false;
      this.toplam += (this.kume || 1) * v; this.kume = 0; this.dolu = new Set();
      this.olcek = v; this.bitti = false;
    } else if (tur === "rakam") {
      if (!this.bos && (this.bitti || this.dolu.size || !this.olcek || v >= this.olcek)) return false;
      this.kume += v; this.dolu.add("rakam");
    } else if (tur === "bucuk") {
      if (this.bitti) return false;
      if (this.bos || this.kume) this.kume += v; else this.toplam += v * (this.olcek || 1);
      this.bitti = true;
    } else if (tur === "yarim") {
      if (!this.bos) return false;
      this.kume += v; this.bitti = true;
    } else if (tur === "sifir") {
      if (!this.bos) return false;
      this.bitti = true;
    }
    this.bos = false;
    return true;
  }
  get deger() { return yuvarla(this.toplam + this.kume); }
}

const PARCA = /(\d+(?:[.,]\d+)*|\p{L}+|₺)(?:\s?['’‘`´]\s?(\p{L}+))?(\s*[,;.+](?!\d))?/gu;
function kelimeler(metin) {
  return [...String(metin).normalize("NFC").matchAll(PARCA)].map(m => ({
    ham: m[1], ek: m[2] || "", kesme: !!m[2], ayrac: !!m[3], get k() { return katla(this.ham + this.ek); }}));
}
const rakamMi = s => /^\d/.test(s);

function atomlar(w) {
  if (rakamMi(w.ham)) {
    const n = rakamOku(w.ham);
    return Number.isNaN(n) ? null : [[["rakam", n]], katla(w.ek)];
  }
  const bolum = sozlereBol(katla(w.ham));
  if (!bolum) return null;
  let [sozler, ek] = bolum;
  if (w.kesme) { if (ek) return null; ek = katla(w.ek); }
  return [sozler.map(s => SOZLER[s]), ek];
}
const ilkTur = (ks, i) => { const a = i < ks.length ? atomlar(ks[i]) : null; return a ? a[0][0][0] : ""; };

function ondalik(ks, i) {
  let bas = "", grup = null, ek = "", ayrac = false;
  while (i < ks.length) {
    const w = ks[i], atom = atomlar(w);
    if (!atom) break;
    const [al, e] = atom;
    if (rakamMi(w.ham)) {
      if (!grup && !bas && /^\d+$/.test(w.ham)) return [w.ham, i + 1, e, w.ayrac];
      break;
    }
    if (!grup && al.length === 1 && al[0][0] === "sifir") bas += "0";
    else {
      grup = grup || new Grup();
      if (!al.every(([t, v]) => grup.ekle(t, v))) break;
    }
    ek = e; ayrac = w.ayrac; i++;
    if (e || w.ayrac) break;
  }
  if (grup) bas += String(Math.trunc(grup.deger));
  return [bas, i, ek, ayrac];
}

function parcala(metin) {
  const ks = kelimeler(metin), sonuc = [];
  let grup = null, son = ["", false];
  const sayi = (deger, ek, ayrac) => ({sayi: true, deger, ek, ayrac});
  const kapat = () => { if (grup) { sonuc.push(sayi(grup.deger, son[0], son[1])); grup = null; } };
  let i = 0;
  while (i < ks.length) {
    const w = ks[i];
    if (["virgul","nokta"].includes(katla(w.ham)) && grup && !son[0] && i + 1 < ks.length) {
      const [ond, j, ek, ayrac] = ondalik(ks, i + 1);
      if (ond && /^[\d.,]+$/.test(ond)) {
        sonuc.push(sayi(yuvarla(grup.deger + Number("0." + ond.replace(/[.,]/g, ""))), ek, ayrac));
        grup = null; i = j; continue;
      }
    }
    const atom = atomlar(w);
    if (!atom) { kapat(); sonuc.push(w); i++; continue; }
    const [al, ek] = atom;
    al.forEach(([tur, v], n) => {
      grup = grup || new Grup();
      const sonraki = n + 1 < al.length ? al[n + 1][0] : !(ek || w.ayrac) ? ilkTur(ks, i + 1) : "";
      const yeniYuz = tur === "bir" && sonraki === "yuz" && grup.kume > 0;
      if (yeniYuz || !grup.ekle(tur, v)) {
        sonuc.push(sayi(grup.deger, son[0], son[1]));
        grup = new Grup(); grup.ekle(tur, v);
      }
      son = ["", false];
    });
    son = [ek, w.ayrac];
    if (ek || w.ayrac) kapat();
    i++;
  }
  kapat();
  return sonuc;
}

/* --- ayrıştırma --- */
const VARSAYILAN_CINSLER = {
  "Bakır": ["bakır", "kırmızı", "soyma bakır", "kırmızı bakır", "bakır boru", "bakır tel", "bakır bara", "bakır talaşı", "bakır sac", "lama bakır", "berrak bakır"],
  "Sarı": ["sarı", "pirinç", "prinç", "sarı pirinç", "musluk", "vana", "sarı talaş"],
  "Kablo": ["kablo", "bakır kablo", "bakırlı kablo", "alüminyum kablo", "kordon"],
  "Alüminyum": ["alüminyum", "alimünyum", "aliminyum", "alüminyon", "alminyum", "alimunyum", "profil alüminyum", "alüminyum profil", "alüminyum doğrama", "alüminyum jant", "jant", "folyo"],
  "Paslanmaz": ["paslanmaz", "krom", "inox", "paslanmaz çelik"],
  "Demir": ["demir", "hurda demir", "dkp", "profil", "boru", "parça", "sac", "saç", "lama", "köşebent", "putrel", "ray", "inşaat demiri", "nervürlü", "hasır", "teneke", "çelik", "demir talaşı", "ekstra", "karışık hurda"],
  "Döküm": ["döküm", "pik", "font"],
  "Bronz": ["bronz"],
  "Kurşun": ["kurşun"],
  "Akü": ["akü", "akümülatör"],
  "Çinko": ["çinko"],
  "Zamak": ["zamak"],
  "Motor": ["motor", "elektrik motoru", "dinamo", "marş motoru"],
  "Radyatör": ["radyatör", "petek"],
  "Karton": ["karton", "kağıt", "mukavva"],
  "Plastik": ["plastik", "naylon"]};
// biçim sözü: yanında başka metal varsa o geçerli ("bakır boru" → bakır)
const ZAYIF = "profil boru parca sac lama".split(" ");
const zayifMi = ham => ZAYIF.some(z => katla(ham).startsWith(z));
const CEKIM = new Set(["", ..."den dan ten tan i u yi yu e a ye ya in un nin nun dir tir lar ler lardan lerden leri lari si su sindan sundan de da".split(" ")]);
const KILO = kume("kilo kg kilogram kiloluk kilodan kiloya kiloyu kilolik kilo’luk kilogramlik kiloda kile");
const TON = kume("ton tonluk tondan tona tonu tonunu");
const GRAM = kume("gram gr gramlik");
const PARA = kume("lira tl ₺ liradan liraya liralik lirayla liradir tlden tlye turklirasi");
const KILOSU = kume("kilosu kilosunu kilosuna kilosundan kgsi kilosundadir");
const TONU = kume("tonu tonunu tonuna tonundan");
const FIYAT = kume("fiyat fiyati fiyatindan fiyattan birim");
const TOPLAM = kume("toplam toplamda toplami hepsi hepsine hepsini tamami tamamina tamamini komple goturu");
const UNVAN = kume("usta abi agabey amca dayi bey hanim abla kardes hoca haci emmi");
const DOLGU = new Set([...KILO, ...TON, ...GRAM, ...PARA, ...KILOSU, ...FIYAT, ...TOPLAM,
  ..."ve de da ile den dan bir tane adet hurda hurdasi mal aldim aldik alindi alis alim geldi getirdi var yaz kaydet kayit yeni bugun simdi pesin veresiye nakit odedim odendi verdim kurus artik birde sonra icin olarak kadar civari tahmini net brut dara eksi arti satici musteri isim kisi adli isimli gibi su bu sey ee eee tamam evet hesabi hesaba uzerinden tanesi kilogrami virgul nokta iste hani yani falan filan olan cinsi cins malzeme cikti tarttim tartti tarti geliyor gidiyor verdi aldigim tanesinden".split(" ")]);
const EKSIZ = kume("sultan volkan nurten sadan candan fidan aydan mestan bostan kaptan handan nurdan ozden vildan sevdan seyhan birsen gulden suden erden ruhsatan");
const AYRILMA = ["den","dan","ten","tan"];

function baslik(s) {
  return String(s).split(/\s+/).filter(Boolean).map(w => {
    w = kucult(w);
    return ({i: "İ", "ı": "I"}[w[0]] || w[0].toUpperCase()) + w.slice(1);
  }).join(" ");
}
const ekUyar = (k, kok) => k.startsWith(kok) && CEKIM.has(k.slice(kok.length));

/* difflib.SequenceMatcher.ratio karşılığı */
function eslesen(a, b) {
  if (!a || !b) return 0;
  let en = 0, ei = 0, ej = 0, onceki = new Array(b.length + 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    const satir = new Array(b.length + 1).fill(0);
    for (let j = 0; j < b.length; j++)
      if (a[i] === b[j]) {
        const n = satir[j + 1] = onceki[j] + 1;
        if (n > en) { en = n; ei = i - n + 1; ej = j - n + 1; }
      }
    onceki = satir;
  }
  return en ? en + eslesen(a.slice(0, ei), b.slice(0, ej)) + eslesen(a.slice(ei + en), b.slice(ej + en)) : 0;
}
const benzer = (a, b, esik) => (a.length + b.length ? 2 * eslesen(a, b) / (a.length + b.length) : 1) >= esik;

function diziAra(ps, sozler, aranan) {
  const n = aranan.length;
  for (let bas = 0; bas + n <= sozler.length; bas++) {
    const dilim = sozler.slice(bas, bas + n);
    if (dilim[n - 1][0] - dilim[0][0] !== n - 1) continue;
    const uydu = dilim.every(([i, k], sira) => {
      const hedef = aranan[sira], govde = katla(ps[i].ham);
      if (govde === hedef || k === hedef) return true;
      if (sira === n - 1 && (ekUyar(k, hedef) || (hedef.endsWith("t") &&
          k.startsWith(hedef.slice(0, -1) + "d") && CEKIM.has(k.slice(hedef.length))))) return true;
      return hedef.length >= 5 && govde.length >= 5 && benzer(govde, hedef, 0.85);
    });
    if (uydu) return dilim.map(([i]) => i);
  }
  return null;
}

function saticiBul(ps, saticilar, cinsSozleri) {
  const sozler = ps.map((p, i) => [i, p]).filter(([, p]) => !p.sayi).map(([i, p]) => [i, p.k]);
  const adaylar = [];
  for (const ad of saticilar) {
    const parca = String(ad).split(/\s+/).filter(Boolean).map(katla);
    if (!parca.length) continue;
    let govde = parca.filter(x => !UNVAN.has(x));
    if (!govde.length) govde = parca;
    const denemeler = [[4, parca], [3, govde]];
    govde.forEach((x, n) => { if (!cinsSozleri.has(x) && !DOLGU.has(x)) denemeler.push([n === 0 ? 2 : 1, [x]]); });
    for (const [puan, aranan] of denemeler) {
      if (aranan.length === 1 && cinsSozleri.has(aranan[0])) continue;
      const bulunan = diziAra(ps, sozler, aranan);
      if (bulunan) {
        adaylar.push({p: Math.max(puan, aranan.length === govde.length ? 3 : 0), n: bulunan.length, ad, s: bulunan});
        break;
      }
    }
  }
  if (!adaylar.length) return ["", new Set(), []];
  const en = adaylar.reduce((m, a) => a.p > m.p || (a.p === m.p && a.n > m.n) ? a : m);
  const iyiler = adaylar.filter(a => a.p === en.p && a.n === en.n).sort((a, b) => a.s[0] - b.s[0]);
  const {ad, s} = iyiler[0];
  const kullanilan = new Set(s);
  const j = Math.max(...s) + 1;
  if (j < ps.length && !ps[j].sayi && [...UNVAN].some(u => ekUyar(ps[j].k, u))) kullanilan.add(j);
  const uyari = [];
  const kesisir = a => a.s.some(i => kullanilan.has(i));
  const ayniYer = iyiler.filter(kesisir).map(a => a.ad);
  const baska = adaylar.filter(a => !kesisir(a)).map(a => a.ad);
  if (ayniYer.length > 1) uyari.push("Aynı ada uyan birden çok satıcı: " + ayniYer.join(", "));
  else if (en.p < 2) uyari.push(`Satıcı adın bir kısmından bulundu: ${ad}`);
  if (baska.length) uyari.push("Cümlede başka satıcı da var (" + baska.join(", ") + "); her satıcıyı ayrı söyleyin.");
  return [ad, kullanilan, uyari];
}

function ablatifGovde(w) {
  if (w.kesme) return AYRILMA.includes(katla(w.ek)) ? w.ham : null;
  const k = katla(w.ham);
  return k.length >= 6 && AYRILMA.includes(k.slice(-3)) && !EKSIZ.has(k) ? w.ham.slice(0, -3) : null;
}

function yeniAd(ps, dolu) {
  const kumeler = [];
  let k = [];
  ps.forEach((p, i) => {
    if (!p.sayi && !dolu.has(i) && !DOLGU.has(p.k) && !rakamMi(p.ham) && p.ham.length > 1) {
      k.push(i);
      if (p.ayrac || (ablatifGovde(p) !== null && p.kesme)) { kumeler.push(k); k = []; }
    } else if (k.length) { kumeler.push(k); k = []; }
  });
  if (k.length) kumeler.push(k);
  if (!kumeler.length) return ["", new Set()];
  let secilen = kumeler.find(x => ablatifGovde(ps[x[x.length - 1]]) !== null);
  if (!secilen) {
    if (kumeler[0][0] !== 0) return ["", new Set()];
    secilen = kumeler[0];
  }
  secilen = secilen.slice(-3);
  const adlar = secilen.map(i => ps[i].ham);
  const govde = ablatifGovde(ps[secilen[secilen.length - 1]]);
  if (govde) adlar[adlar.length - 1] = govde;
  // "Ahmet abiye", "Mehmet ustadan": sondaki unvan ada karışmasın (cümleden yine çıkarılır)
  const unvanMi = w => { const x = katla(w); return UNVAN.has(x) || [...UNVAN].some(u => ekUyar(x, u)); };
  while (adlar.length > 1 && unvanMi(adlar[adlar.length - 1])) adlar.pop();
  return [baslik(adlar.join(" ")), new Set(secilen)];
}

function cinsBul(ps, cinsler, dolu) {
  const sozluk = [];
  for (const [ad, es] of Object.entries(cinsler))
    for (const s of [ad, ...es]) {
      const parca = katla(s).split(/\s+/).filter(Boolean);
      if (parca.length) sozluk.push([parca, ad]);
    }
  sozluk.sort((a, b) => b[0].length - a[0].length || b[0].join("").length - a[0].join("").length);
  const bulunan = new Map();
  const uygun = i => i < ps.length && !dolu.has(i) && !ps[i].sayi;
  for (const [parca, ad] of sozluk) {
    const n = parca.length;
    for (let i = 0; i + n <= ps.length; i++) {
      if (!parca.every((_, j) => uygun(i + j))) continue;
      const ks = parca.map((_, j) => ps[i + j].k);
      if (parca.slice(0, -1).every((x, j) => ks[j] === x) && ekUyar(ks[n - 1], parca[n - 1])) {
        bulunan.set(i, ad);
        for (let j = 0; j < n; j++) dolu.add(i + j);
      }
    }
  }
  for (let i = 0; i < ps.length; i++) {
    if (!uygun(i)) continue;
    const k = katla(ps[i].ham);
    if (k.length < 5 || DOLGU.has(k)) continue;
    const es = sozluk.find(([p]) => p.length === 1 && p[0].length >= 5 && benzer(k.slice(0, p[0].length + 1), p[0], 0.84));
    if (es) { bulunan.set(i, es[1]); dolu.add(i); }
  }
  for (const i of [...bulunan.keys()])
    if (zayifMi(ps[i].ham) && [i - 1, i + 1].some(j => bulunan.has(j) && !zayifMi(ps[j].ham))) bulunan.delete(i);
  return bulunan;
}

/* Tanınmayan mal adı kaybolmasın: kg'nin yanındaki boş sözler cins sayılır. */
function bilinmeyenCins(ps, cinsYeri, dolu) {
  const bos = i => { const p = ps[i];
    return !dolu.has(i) && !p.sayi && !DOLGU.has(p.k) && p.ham.length > 2 && !rakamMi(p.ham); };
  const agirlik = i => {
    if (i < 0 || i >= ps.length) return false;
    const k = ps[i].sayi ? soz(ps, i + 1, dolu) : ps[i].k;
    return KILO.has(k) || TON.has(k);
  };
  const yeni = new Set();
  let i = 0;
  while (i < ps.length) {
    if (!bos(i)) { i++; continue; }
    let j = i;
    while (j + 1 < ps.length && j - i < 2 && bos(j + 1)) j++;
    let komsu = false;
    for (let x = i - 2; x < j + 3; x++) komsu = komsu || cinsYeri.has(x);
    if (!komsu && (agirlik(i - 1) || agirlik(j + 1))) {
      const ad = baslik(ps.slice(i, j + 1).map(p => p.ham).join(" "));
      cinsYeri.set(i, ad);
      for (let x = i; x <= j; x++) dolu.add(x);
      yeni.add(ad);
    }
    i = j + 1;
  }
  return yeni;
}

const soz = (ps, i, dolu) => i >= 0 && i < ps.length && !dolu.has(i) && !ps[i].sayi ? ps[i].k : "";

const SATIS_SOZ = kume("satis sattim sattik satildi satiyorum satiyoruz sattigim sattigimiz verdim verdik verildi veriyorum veriyoruz verdigim verdigimiz");
const ALIS_SOZ = kume("alis alim aldim aldik alindi aliyorum aliyoruz aldigim");
for (const k of "gir girin yaz yazin yaziver hesapla say olsun verildi verdik veriyorum veriyoruz verdigim verdigimiz ver verin kaydet ekle al ise icin sonra satis sattim sattik satildi satiyorum satiyoruz sattigim sattigimiz alis alim aldim aldik alindi aliyorum aliyoruz aldigim".split(" ")) DOLGU.add(k);

const HEPSI = kume("hepsi hepsini ikisi ikisini ucu ucunu tamami tamamini");
for (const k of [...HEPSI, ..."sanayiden sanayide bugun dun geldi getirdi anlastik bakalim bunu misin mu eder tane".split(" ")]) DOLGU.add(k);

function olaylar(ps, cinsYeri, dolu) {
  const o = [];
  let toplamBekliyor = false, hepsi = false, onek = "", i = 0;
  while (i < ps.length) {
    const p = ps[i];
    if (cinsYeri.has(i)) o.push(["cins", cinsYeri.get(i), katla(p.ham).slice(0, 4)]);
    if (!p.sayi) {
      if (!dolu.has(i)) {
        const k = p.k;
        if (HEPSI.has(k)) hepsi = true;
        if (TOPLAM.has(k)) toplamBekliyor = true;
        else if (KILOSU.has(k)) onek = "kg";
        else if (TONU.has(k)) onek = "ton";
        else if (FIYAT.has(k)) onek = onek || "fiyat";
        else if (k === "kilo" && FIYAT.has(soz(ps, i + 1, dolu))) onek = "kg";
        else if (SATIS_SOZ.has(k)) o.push(["tur", "satis"]);
        else if (ALIS_SOZ.has(k)) o.push(["tur", "alis"]);
      }
      i++; continue;
    }
    // "bir de 20 kilo sarı": buradaki "bir" sayı değil
    if (p.deger === 1 && !p.ek && !p.ayrac && ["de", "da"].includes(soz(ps, i + 1, dolu))) { i += 2; continue; }
    const deger = p.deger;
    let ek = p.ek, j = i + 1, birim = "";
    const sonraki = p.ayrac ? "" : soz(ps, i + 1, dolu);
    if (KILO.has(sonraki) || TON.has(sonraki) || GRAM.has(sonraki)) {
      birim = TON.has(sonraki) ? "ton" : GRAM.has(sonraki) ? "g" : "kg"; j++;
    } else if (PARA.has(sonraki)) {
      birim = "tl"; ek = ps[i + 1].k; j++;
    } else if (sonraki.startsWith("kurus")) {
      const kurus = deger / 100, son = o[o.length - 1];
      if (son && (son[0] === "fiyat" || son[0] === "toplam")) son[1] = yuvarla(son[1] + kurus);
      else o.push(["fiyat", kurus]);
      i += 2; continue;
    }
    // "hepsi 15 liradan": toplam değil, her satırın birim fiyatı
    if (hepsi && !["kg","ton","g"].includes(birim) && (/(den|dan|ten|tan)$/.test(ek) || AYRILMA.includes(sonraki))) {
      o.push(["hepsine", deger]);
      toplamBekliyor = hepsi = false; onek = "";
      i = AYRILMA.includes(sonraki) ? j + 1 : j;
      continue;
    }
    if (onek) {
      o.push(["fiyat", onek === "ton" ? yuvarla(deger / 1000) : deger]); onek = "";
    } else if (toplamBekliyor && !["kg","ton","g"].includes(birim)) {
      o.push(["toplam", deger]); toplamBekliyor = false;
    } else if (["kg","ton","g"].includes(birim)) {
      let kg = yuvarla(deger * {kg: 1, ton: 1000, g: 0.001}[birim]);
      const tekrar = ps[j - 1];
      if (birim === "ton" && soz(ps, j, dolu) === "bucuk") { kg += 500; j++; }
      else if (j < ps.length && ps[j].sayi && ps[j].deger === 0.5 && birim === "ton" && !tekrar.ayrac) { kg += 500; j++; }
      const onceki = o[o.length - 1];
      if (birim === "kg" && onceki && onceki[0] === "kg" && onceki.length === 3 && onceki[2] === i && kg < 1000) {
        onceki[1] = yuvarla(onceki[1] + kg); onceki.length = 2;
      } else if (birim === "ton") o.push(["kg", kg, soz(ps, j, dolu) === "ve" ? j + 1 : j]);
      else o.push(["kg", kg]);
    } else if (birim === "tl") {
      const sonra = soz(ps, j, dolu);
      if ((sonra === "kg" || sonra === "kilo") && !(j + 1 < ps.length && ps[j + 1].sayi)) j++;
      o.push(["fiyat", deger]);
    } else if ((ek === "lik" || ek === "luk") && j < ps.length) o.push(["belirsiz", deger]);
    else if (["den","dan","ten","tan","e","a","ye","ya"].includes(ek)) o.push(["fiyat", deger]);
    else if (AYRILMA.includes(sonraki)) { o.push(["fiyat", deger]); j++; }
    else o.push(["belirsiz", deger]);
    i = j;
  }
  return o;
}

function grupla(liste) {
  const kalemler = [];
  let k = {bos: []}, sonTur = "";
  const yeni = () => { kalemler.push(k); k = {bos: []}; };
  const sayiAdedi = () => k.bos.length + ["kg","fiyat","toplam"].filter(a => a in k).length;
  for (const [tur, v, s] of liste) {
    if (tur === "hepsine") {
      for (const x of [...kalemler, k])
        if (!("toplam" in x) && ("kg" in x || "cins" in x) && !("fiyat" in x)) x.fiyat = v;
      continue;
    }
    if (tur === "tur") {                    // fiil, kendinden öncekileri kapsar
      sonTur = v;
      for (const x of [...kalemler, k]) if (!("tur" in x)) x.tur = v;
      continue;
    }
    // fiilden sonra yeni mal ya da kilo: yeni satır
    if ((tur === "cins" || tur === "kg") && "tur" in k && "kg" in k && "cins" in k) yeni();
    if (tur === "belirsiz") { if (sayiAdedi() >= 2) yeni(); k.bos.push(v); continue; }
    if (tur === "cins") { if (k.cins === v) continue; if ("cins" in k) yeni(); k.soz = s; }
    else if (tur in k) yeni();
    k[tur] = v;
  }
  yeni();
  const sonuc = kalemler.filter(x => x.bos.length || Object.keys(x).some(a => !["bos","tur","soz"].includes(a)));
  for (const x of sonuc) if (!("tur" in x)) x.tur = sonTur;
  return sonuc;
}

/* "100 kilo bakır, 20 kilo sarı … bakırı 500'den, sarıyı 300'den":
   sonradan söylenen fiyat aynı cinsin yarım satırına geçer. */
function birlestir(gruplar) {
  const sonuc = [];
  for (const g of gruplar) {
    const alan = Object.keys(g).filter(a => !["bos","cins","tur","soz"].includes(a)).join();
    if ("cins" in g) {
      let es = sonuc.filter(x => x.cins === g.cins && !x.bos.length && !("toplam" in x));
      // "demir" ile "profil" aynı cins; söylenen söz tutan öncelikli
      const ayni = es.filter(x => x.soz === g.soz);
      if (ayni.length) es = ayni;
      if ((alan === "fiyat" && !g.bos.length) || (!alan && g.bos.length === 1)) {
        const hedef = es.filter(x => "kg" in x && !("fiyat" in x));
        if (hedef.length) { hedef.forEach(x => x.fiyat = alan ? g.fiyat : g.bos[0]); continue; }
      }
    }
    sonuc.push(g);
  }
  return sonuc;
}

function tamamla(h) {
  const k = {satici: "", cins: h.cins || "", kg: h.kg ?? null, fiyat: h.fiyat ?? null, tur: h.tur || "", yeni: false, uyarilar: []};
  const bos = [...h.bos], toplam = h.toplam ?? null;
  if (k.kg === null && bos.length) {
    k.uyarilar.push(bos.length > 1 || k.fiyat !== null || toplam !== null
      ? "Kilo birimi söylenmedi; kg tahmin edildi." : "Tek sayı var; kg sayıldı, fiyatsa düzeltin.");
    k.kg = bos.shift();
  }
  if (k.fiyat === null && toplam === null && bos.length) k.fiyat = bos.shift();
  if (k.fiyat === null && toplam !== null && k.kg) {
    k.fiyat = yuvarla(toplam / k.kg, 2);
    k.uyarilar.push("Fiyat, toplam tutardan hesaplandı.");
  }
  if (bos.length) k.uyarilar.push("Kullanılmayan sayı: " + bos.join(", "));
  return k;
}

function ayristir(cumle, saticilar = [], cinsler = VARSAYILAN_CINSLER) {
  const ps = parcala(cumle);
  if (!ps.length) return [];
  const cinsSozleri = new Set(Object.entries(cinsler).flatMap(([ad, es]) => [ad, ...es])
    .filter(x => !x.includes(" ")).map(katla));
  let [satici, dolu, uyari] = saticiBul(ps, saticilar, cinsSozleri);
  const cinsYeri = cinsBul(ps, cinsler, dolu);
  let yeni = false;
  if (!satici) {
    const [ad, siralar] = yeniAd(ps, dolu);
    satici = ad; siralar.forEach(i => dolu.add(i)); yeni = !!ad;
  }
  const yeniCinsler = bilinmeyenCins(ps, cinsYeri, dolu);
  let kalemler = birlestir(grupla(olaylar(ps, cinsYeri, dolu))).map(tamamla);
  if (!kalemler.length) {
    if (!satici) return [];
    kalemler = [tamamla({bos: []})];
  }
  for (const k of kalemler) {
    k.satici = satici; k.yeni = yeni; k.yeniCins = yeniCinsler.has(k.cins); k.uyarilar.unshift(...uyari);
    const eksik = [["satıcı", !k.satici], ["cins", !k.cins], ["kg", !k.kg], ["fiyat", !k.fiyat]]
      .filter(x => x[1]).map(x => x[0]);
    if (eksik.length) k.uyarilar.push("Eksik: " + eksik.join(", "));
  }
  return kalemler;
}

/* --- yazım ve çıktı --- */
const yaz = (n, ondalikHane = 2) => new Intl.NumberFormat("tr-TR", {maximumFractionDigits: ondalikHane}).format(n);
function oku(metin) {
  let s = String(metin ?? "").trim().replace(/₺|\s/g, "").toLowerCase().replace(/tl|kg/g, "");
  if (!/^[\d.,]+$/.test(s)) return null;
  const d = rakamOku(s);
  return d >= 0 && d <= 1e8 ? d : null;
}
const tutarKurus = a => Math.round(a.gram * a.fiyat / 1000);
const kgYaz = g => yaz(g / 1000, 3);
const tlYaz = k => yaz(k / 100, 2);
function toplam(alimlar) {
  const cinsler = new Map();
  let gram = 0, kurus = 0;
  for (const a of alimlar) {
    const [g, t] = cinsler.get(a.cins) || [0, 0];
    cinsler.set(a.cins, [g + a.gram, t + tutarKurus(a)]);
    gram += a.gram; kurus += tutarKurus(a);
  }
  return {gram, kurus, cinsler};
}
/* "Veli'ye" → kişi ve satış; ayrıştırıcı adı "Veli'den" biçiminde tanır.
   Dönen tür yalnız fiil söylenmemişse kullanılır. */
const YONELME = /(\p{L}+)['’]\s?(?:y?[ea])(?![\p{L}\d])/gu;
// "TL'den", "kilo'ya" kişi değil
const AD_DEGIL = kume("tl lira kg kilo kilogram ton gram kurus");
const adMi = w => !AD_DEGIL.has(katla(w)) && !parcala(w).some(p => p.sayi);
function islemCoz(cumle) {
  let tur = "";
  const temiz = String(cumle).normalize("NFC").replace(YONELME, (m, ad) => {
    if (!adMi(ad)) return m;
    tur = "satis";
    return ad + "'den";
  });
  if (!tur && [...temiz.matchAll(/(\p{L}+)['’]\s?[dt][ea]n(?![\p{L}])/gu)].some(m => adMi(m[1]))) tur = "alis";
  return {tur, temiz};
}

/* "Ahmet'ten … aldım, Veli'ye … sattım": fiilden sonra yeni bir kişi
   geliyorsa ayrı bölüm. */
function bolumler(cumle) {
  const sonuc = [[]], sozler = String(cumle).normalize("NFC").split(/\s+/);
  let fiil = false;
  for (const [i, w] of sozler.entries()) {
    const k = katla(w).replace(/[^a-z]/g, "");
    const ad = w.match(/^(\p{L}+)['’]\s?(?:[dt][ea]n|y?[ea])(?![\p{L}\d])/u);
    if (fiil && ad && adMi(ad[1]) && sozler.slice(i + 1).some(x => /(kilo|kg|ton)/i.test(x))) { sonuc.push([]); fiil = false; }
    sonuc[sonuc.length - 1].push(w);
    if (SATIS_SOZ.has(k) || ALIS_SOZ.has(k)) fiil = true;
  }
  return sonuc.map(x => x.join(" "));
}

/* Ekranın kullandığı tek giriş: her satırın kendi kişisi ve türü var. */
/* konuşma dolgusu: tek başına "e," "ee" "ıı" cümleyi bölüp cinsi kaybettirmesin */
const DOLGU_SESI = /(^|[\s,;.])(?:e{1,4}|ı{2,4}|hı+m*|eh+)(?=[\s,;.]|$)[,;.]?/giu;
function coz(cumle, saticilar, cinsler) {
  cumle = String(cumle).replace(DOLGU_SESI, "$1");
  const hepsi = [];
  let kisi = "", yeniKisi = false;
  for (const bolum of bolumler(cumle)) {
    const {tur, temiz} = islemCoz(bolum);
    for (const k of ayristir(temiz, saticilar, cinsler)) {
      k.tur = k.tur || tur || "alis";
      if (k.satici) { kisi = k.satici; yeniKisi = k.yeni; }
      else if (kisi) {
        k.satici = kisi; k.yeni = yeniKisi;
        eksikYaz(k);
      }
      // kişi değiştikten sonra söylenen "demir 10": önceki satırın fiyatı
      const tekSayi = k.uyarilar.some(u => u.startsWith("Tek sayı"));
      const fiyat = tekSayi ? k.kg : k.kg === null ? k.fiyat : null;
      const yarim = k.cins && fiyat !== null
        ? hepsi.filter(x => x.cins === k.cins && x.fiyat === null && x.kg !== null) : [];
      if (yarim.length) yarim.forEach(x => { x.fiyat = fiyat; eksikYaz(x); });
      else hepsi.push(k);
    }
  }
  return hepsi;
}

/* fiyat sonradan geldiyse "Eksik" uyarısını yenile */
function eksikYaz(k) {
  const eksik = [["satıcı", !k.satici], ["cins", !k.cins], ["kg", !k.kg], ["fiyat", !k.fiyat]]
    .filter(x => x[1]).map(x => x[0]);
  k.uyarilar = k.uyarilar.filter(u => !u.startsWith("Eksik:"));
  if (eksik.length) k.uyarilar.push("Eksik: " + eksik.join(", "));
}

const TUR_AD = {alis: "Alım", satis: "Satış"};
const turu = a => a.tur === "satis" ? "satis" : "alis";   // eski kayıtlar alıştır
function whatsappMetni(alimlar, tarih, isletme = "") {
  const adlar = new Set(alimlar.map(a => a.satici));
  const tek = adlar.size === 1 ? alimlar[0].satici : "";
  const turler = ["alis", "satis"].filter(t => alimlar.some(a => turu(a) === t));
  const ad = turler.length === 1 ? TUR_AD[turler[0]] : "İşlem";
  const ust = [isletme, `${ad} ${tek ? "Fişi" : "Listesi"}`].filter(Boolean).join(" — ");
  const gun = tarih.split("-").reverse().join(".");
  const satirlar = [`*${ust}*`, gun + (tek ? ` · ${tek}` : "")];
  for (const tur of turler) {
    const liste = alimlar.filter(a => turu(a) === tur), t = toplam(liste);
    satirlar.push("");
    if (turler.length > 1) satirlar.push(`_${TUR_AD[tur]}_`);
    satirlar.push(...liste.map(a => `${tek ? "" : a.satici + ": "}${a.cins} ${kgYaz(a.gram)} kg × ${tlYaz(a.fiyat)} = ${tlYaz(tutarKurus(a))} TL`),
      `*Toplam: ${kgYaz(t.gram)} kg · ${tlYaz(t.kurus)} TL*`);
  }
  return satirlar.join("\n");
}
function whatsappNo(tel) {
  let r = String(tel || "").replace(/\D/g, "");
  if (r.startsWith("0090")) r = r.slice(2);
  if (r.length === 11 && r.startsWith("0")) r = "90" + r.slice(1);
  else if (r.length === 10 && !r.startsWith("0")) r = "90" + r;
  return r.length === 12 && r.startsWith("90") ? r : "";
}

return {katla, baslik, parcala, ayristir, VARSAYILAN_CINSLER, yaz, oku, tutarKurus, kgYaz, tlYaz,
        toplam, whatsappMetni, whatsappNo, islemCoz, coz, turu};
})();
if (typeof module !== "undefined") module.exports = Cekirdek;
