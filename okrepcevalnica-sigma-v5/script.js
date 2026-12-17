// script.js – samo dodatki (animacije in status). Stran deluje tudi brez njega.

// Sporoči CSS-u, da je JavaScript naložen (potem se vključijo animacije pri drsenju)
document.documentElement.classList.add("js");

// Ali uporabnik v napravi želi manj gibanja?
let manjGibanja = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Barva besedila trenutne teme (canvas jo uporablja za pike)
let barvaTeksta = "#f2f2f0";
let barvaAkcent = "#d71921";

// Prebere trenutni barvi iz CSS (platno ne zna samo brati spremenljivk)
function posodobiBarve() {
  const st = getComputedStyle(document.documentElement);
  barvaTeksta = st.getPropertyValue("--bela").trim();
  barvaAkcent = st.getPropertyValue("--rdeca").trim();
}


// 1) STATUS: ali je restavracija zdaj odprta (čas v Sloveniji)
const statusEl = document.getElementById("status");
const statusTekst = document.getElementById("status-tekst");

if (statusEl && statusTekst) {
  const zdaj = new Date(new Date().toLocaleString("en-US", { timeZone: "Europe/Ljubljana" }));
  const dan = zdaj.getDay();   // 0 = nedelja, 1 = ponedeljek ...
  const ura = zdaj.getHours();
  const odprto = dan !== 1 && ura >= 12 && ura < 22;

  if (odprto) {
    statusTekst.textContent = "Odprto zdaj · do 22.00";
  } else {
    statusEl.classList.add("zaprto");
    if (dan === 1) {
      statusTekst.textContent = "Danes zaprto · odpremo jutri ob 12.00";
    } else if (ura < 12) {
      statusTekst.textContent = "Zaprto · odpremo danes ob 12.00";
    } else if (dan === 0) {
      statusTekst.textContent = "Zaprto · odpremo v torek ob 12.00";
    } else {
      statusTekst.textContent = "Zaprto · odpremo jutri ob 12.00";
    }
  }
}


// 2) PRIKAZ PRI DRSENJU: elementi z razredom .reveal se prikažejo, ko pridejo v vidno polje
const elementi = document.querySelectorAll(".reveal");

if (!manjGibanja && "IntersectionObserver" in window) {
  const opazovalec = new IntersectionObserver(function (zapisi) {
    zapisi.forEach(function (zapis) {
      if (zapis.isIntersecting) {
        zapis.target.classList.add("vidno");
        opazovalec.unobserve(zapis.target);
      }
    });
  }, { threshold: 0.12 });

  elementi.forEach(function (el, i) {
    el.style.transitionDelay = (i % 3) * 0.12 + "s";   // vsak stolpec malo za prejšnjim
    el.addEventListener("transitionend", function () {
      el.style.transitionDelay = "0s";                 // da hover pozneje ni zakasnjen
    }, { once: true });
    opazovalec.observe(el);
  });
} else {
  elementi.forEach(function (el) { el.classList.add("vidno"); });
}


// 3) SIJ NA KARTICAH: rdeč sij sledi miški (ali prstu)
document.querySelectorAll(".kartica, .chef").forEach(function (kartica) {
  kartica.addEventListener("pointermove", function (e) {
    const okvir = kartica.getBoundingClientRect();
    kartica.style.setProperty("--mx", (e.clientX - okvir.left) + "px");
    kartica.style.setProperty("--my", (e.clientY - okvir.top) + "px");
  });
});


// 4) PIKE V UVODU: pike se povečajo ob miški, po zaslonu pa potuje rdeč "skener"
const uvod = document.getElementById("uvod");
const platno = document.getElementById("pike");

if (uvod && platno) {
  const c = platno.getContext("2d");
  const RAZMAK = 24;                 // enak razmik kot pike v CSS ozadju
  let sirina = 0, visina = 0;
  let miska = { x: -999, y: -999 };
  let vidno = true;

  function nastaviVelikost() {
    const dpr = window.devicePixelRatio || 1;   // ostra slika na telefonih
    sirina = uvod.offsetWidth;
    visina = uvod.offsetHeight;
    platno.width = sirina * dpr;
    platno.height = visina * dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  nastaviVelikost();
  window.addEventListener("resize", nastaviVelikost);
  window.addEventListener("load", nastaviVelikost);

  uvod.addEventListener("pointermove", function (e) {
    const okvir = uvod.getBoundingClientRect();
    miska.x = e.clientX - okvir.left;
    miska.y = e.clientY - okvir.top;
  });
  uvod.addEventListener("pointerleave", function () {
    miska.x = -999;
    miska.y = -999;
  });

  // Ne rišemo, ko uvoda ne vidimo (prihrani baterijo)
  new IntersectionObserver(function (z) { vidno = z[0].isIntersecting; }).observe(uvod);

  function narisi(cas) {
    requestAnimationFrame(narisi);
    if (!vidno || manjGibanja) return;
    c.clearRect(0, 0, sirina, visina);

    const skener = (cas / 12) % (sirina + 300) - 150;   // vodoravni položaj skenerja

    for (let x = RAZMAK / 2; x < sirina; x += RAZMAK) {
      const dSkener = Math.abs(x - skener);
      for (let y = RAZMAK / 2; y < visina; y += RAZMAK) {
        const dMiska = Math.hypot(x - miska.x, y - miska.y);
        let polmer = 0;
        let barva = barvaAkcent;

        if (dSkener < 48) {
          polmer = (1 - dSkener / 48) * 3;
        }
        if (dMiska < 130) {
          const r = (1 - dMiska / 130) * 6;
          if (r > polmer) {
            polmer = r;
            barva = dMiska < 35 ? barvaAkcent : barvaTeksta;
          }
        }
        if (polmer > 0.4) {
          c.fillStyle = barva;
          c.beginPath();
          c.arc(x, y, polmer, 0, Math.PI * 2);
          c.fill();
        }
      }
    }
  }
  requestAnimationFrame(narisi);
}



// ===== ZABAVA =====

// 5) STROJ ZA ODLOČANJE: premeša črke in izbere naključno jed
const strojGumb = document.getElementById("stroj-gumb");
const strojZaslon = document.getElementById("stroj-zaslon");

if (strojGumb && strojZaslon) {
  const kartice = Array.from(document.querySelectorAll(".kartica"));
  const znaki = "•·○●abcdefghijklmnoprstuvz";
  let zadnja = -1;

  strojGumb.addEventListener("click", function () {
    // Izberemo naključno jed, ki ni enaka prejšnji
    let i;
    do { i = Math.floor(Math.random() * kartice.length); } while (i === zadnja);
    zadnja = i;

    const kartica = kartice[i];
    const ime = kartica.querySelector("h3").textContent;
    const cena = kartica.querySelector(".cena").textContent;
    const besedilo = ime + " · " + cena;

    strojGumb.disabled = true;
    kartice.forEach(function (k) { k.classList.remove("izbrana"); });

    function konec() {
      strojZaslon.textContent = besedilo;
      kartica.classList.add("vidno", "izbrana");
      kartica.scrollIntoView({ behavior: manjGibanja ? "auto" : "smooth", block: "center" });
      strojGumb.disabled = false;
      strojGumb.textContent = "Še enkrat";
      setTimeout(function () { kartica.classList.remove("izbrana"); }, 4000);
    }

    if (manjGibanja) {
      konec();
      return;
    }

    // Črke se "premešajo" in se ena za drugo ustavijo na pravem mestu
    let ustavljene = 0;
    const casovnik = setInterval(function () {
      let izpis = "";
      for (let k = 0; k < besedilo.length; k++) {
        if (k < ustavljene || besedilo[k] === " ") {
          izpis += besedilo[k];
        } else {
          izpis += znaki[Math.floor(Math.random() * znaki.length)];
        }
      }
      strojZaslon.textContent = izpis;
      ustavljene += 0.7;
      if (ustavljene >= besedilo.length) {
        clearInterval(casovnik);
        konec();
      }
    }, 35);
  });
}


// 6) SKRIVNOST: klikni rdečo piko v naslovu. Peti klik sproži dež iz pik.
const naslovPika = document.querySelector("h1 .pika");
let delci = [];
let efektPlatno = null;
let efektC = null;
let kliki = 0;

function toast(besedilo) {
  const star = document.querySelector(".toast");
  if (star) star.remove();
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = besedilo;
  document.body.appendChild(t);
  setTimeout(function () { t.classList.add("vidno"); }, 10);
  setTimeout(function () {
    t.classList.remove("vidno");
    setTimeout(function () { t.remove(); }, 400);
  }, 2200);
}

function zacniEfekt() {
  if (efektPlatno) return;
  const dpr = window.devicePixelRatio || 1;
  efektPlatno = document.createElement("canvas");
  efektPlatno.className = "efekt";
  efektPlatno.width = window.innerWidth * dpr;
  efektPlatno.height = window.innerHeight * dpr;
  efektC = efektPlatno.getContext("2d");
  efektC.setTransform(dpr, 0, 0, dpr, 0, 0);
  document.body.appendChild(efektPlatno);
  requestAnimationFrame(animirajDelce);
}

function animirajDelce() {
  efektC.clearRect(0, 0, window.innerWidth, window.innerHeight);
  delci = delci.filter(function (d) { return d.zivljenje > 0 && d.y < window.innerHeight + 20; });

  delci.forEach(function (d) {
    d.vy += d.teza;           // težnost vleče pike navzdol
    d.x += d.vx;
    d.y += d.vy;
    d.zivljenje--;
    efektC.globalAlpha = Math.min(1, d.zivljenje / 30);
    efektC.fillStyle = d.barva;
    efektC.beginPath();
    efektC.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    efektC.fill();
  });

  if (delci.length > 0) {
    requestAnimationFrame(animirajDelce);
  } else {
    efektPlatno.remove();
    efektPlatno = null;
  }
}

function izbruh(x, y) {
  zacniEfekt();
  for (let i = 0; i < 60; i++) {
    const kot = Math.random() * Math.PI * 2;
    const hitrost = 2 + Math.random() * 7;
    delci.push({
      x: x, y: y,
      vx: Math.cos(kot) * hitrost,
      vy: Math.sin(kot) * hitrost - 3,
      teza: 0.28,
      r: 2 + Math.random() * 4,
      barva: Math.random() < 0.7 ? barvaAkcent : barvaTeksta,
      zivljenje: 90 + Math.random() * 60
    });
  }
}

function dez() {
  zacniEfekt();
  for (let i = 0; i < 160; i++) {
    delci.push({
      x: Math.random() * window.innerWidth,
      y: -Math.random() * 500,
      vx: 0,
      vy: 2 + Math.random() * 3,
      teza: 0.02,
      r: 2 + Math.random() * 3,
      barva: Math.random() < 0.6 ? barvaAkcent : barvaTeksta,
      zivljenje: 400
    });
  }
}

if (naslovPika) {
  const sporocila = ["Dober tek!", "Še ena?", "Pika!", "Skoraj …"];
  naslovPika.addEventListener("click", function () {
    kliki++;
    if (kliki === 5) {
      kliki = 0;
      toast("Dež iz pik!");
      if (!manjGibanja) dez();
    } else {
      toast(sporocila[(kliki - 1) % sporocila.length]);
      if (!manjGibanja) {
        const okvir = naslovPika.getBoundingClientRect();
        izbruh(okvir.left + okvir.width / 2, okvir.top + okvir.height / 2);
      }
    }
  });
}


// 7) Ko zapustiš zavihek, se naslov strani spremeni
const naslovStrani = document.title;
document.addEventListener("visibilitychange", function () {
  document.title = document.hidden ? "Vrni se, hrana se hladi ●" : naslovStrani;
});



// ===== ZABAVA 2 =====

// 8) SVETLA / TEMNA TEMA: gumb v glavi spremeni barve (spremenljivke v CSS)
const temaGumb = document.getElementById("tema");

function nastaviTemo(tema) {
  document.documentElement.setAttribute("data-tema", tema);
  posodobiBarve();
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", tema === "svetla" ? "#f2f2f0" : "#0a0a0a");
  try { localStorage.setItem("tema", tema); } catch (napaka) { /* shranjevanje ni na voljo */ }
}

if (temaGumb) {
  let shranjena = null;
  try { shranjena = localStorage.getItem("tema"); } catch (napaka) { /* ni pomembno */ }
  if (shranjena === "svetla") nastaviTemo("svetla");

  temaGumb.addEventListener("click", function () {
    const svetla = document.documentElement.getAttribute("data-tema") === "svetla";
    nastaviTemo(svetla ? "temna" : "svetla");
  });
}


// 9) NAROČILO IN RAČUN: košarica, podatki in zgodovina se shranijo v brskalnik
// (stran nima strežnika, zato je "račun" shranjen samo na tej napravi)
function preberi(kljuc, privzeto) {
  try { const v = localStorage.getItem(kljuc); return v ? JSON.parse(v) : privzeto; } catch (n) { return privzeto; }
}
function shrani(kljuc, vrednost) {
  try { localStorage.setItem(kljuc, JSON.stringify(vrednost)); } catch (n) { /* ni na voljo */ }
}
function evro(x) {
  return x.toFixed(2).replace(".", ",") + " €";
}
function oblikujCas(iso) {
  const d = new Date(iso);
  return isNaN(d) ? "" : d.toLocaleString("sl-SI", { day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
}
const MAX = 20;
const cenik = {};   // ime jedi -> trenutna cena (iz kartic v HTML-ju)
document.querySelectorAll(".kartica").forEach(function (k) {
  cenik[k.querySelector("h3").textContent] = parseFloat(k.querySelector(".cena").textContent.replace(",", "."));
});

const narocilo = [];   // { ime, cena, kolicina }
const shr = preberi("narocilo", []);
(Array.isArray(shr) ? shr : []).forEach(function (j) {
  if (j && cenik[j.ime] !== undefined && Number.isInteger(j.kolicina) && j.kolicina > 0) {
    narocilo.push({ ime: j.ime, cena: cenik[j.ime], kolicina: Math.min(j.kolicina, MAX) });
  }
});
let profil = preberi("racun", {}) || {};
profil = { ime: String(profil.ime || "").slice(0, 60), telefon: String(profil.telefon || "").slice(0, 20), naslov: String(profil.naslov || "").slice(0, 100), opomba: String(profil.opomba || "").slice(0, 200) };
let zgodovina = preberi("zgodovina", []);
zgodovina = Array.isArray(zgodovina) ? zgodovina.filter(function (z) { return z && Array.isArray(z.jedi); }) : [];

const kos = document.createElement("div");
kos.className = "kosarica";
kos.hidden = true;
kos.innerHTML =
  '<div class="kosarica-panel" role="dialog" aria-label="Naročilo in račun" tabindex="-1" hidden>' +
    '<div class="zavihki">' +
      '<button type="button" class="zavihek" id="zav-narocilo" aria-selected="true">Naročilo</button>' +
      '<button type="button" class="zavihek" id="zav-racun" aria-selected="false">Moj račun</button>' +
    '</div>' +
    '<div class="pogled-narocilo">' +
      '<div class="korak-seznam">' +
        '<ul class="kosarica-seznam"></ul>' +
        '<p class="prazno">Naročilo je prazno. Jedi dodaš z gumbom + pri specialitetah.</p>' +
        '<p class="kosarica-skupaj"><span>Skupaj</span><strong class="kosarica-vsota"></strong></p>' +
        '<div class="kosarica-gumbi">' +
          '<button type="button" class="gumb kosarica-naprej">Naprej</button>' +
          '<button type="button" class="gumb prazen kosarica-pocisti">Počisti</button>' +
        '</div>' +
      '</div>' +
      '<form class="korak-podatki" hidden>' +
        '<label class="polje">Ime<input name="ime" required maxlength="60" autocomplete="name"></label>' +
        '<label class="polje">Telefon<input name="telefon" type="tel" required minlength="6" maxlength="20" autocomplete="tel"></label>' +
        '<label class="polje">Naslov dostave<input name="naslov" required maxlength="100" autocomplete="street-address"></label>' +
        '<label class="polje">Opomba (alergije, želje)<textarea name="opomba" rows="2" maxlength="200"></textarea></label>' +
        '<label class="dostop-izbira"><input type="checkbox" name="zapomni" checked>Shrani moje podatke v račun</label>' +
        '<div class="kosarica-gumbi">' +
          '<button type="submit" class="gumb">Pošlji naročilo</button>' +
          '<button type="button" class="gumb prazen korak-nazaj">Nazaj</button>' +
        '</div>' +
      '</form>' +
    '</div>' +
    '<div class="pogled-racun" hidden>' +
      '<h3 class="racun-naslov"></h3>' +
      '<form class="racun-forma">' +
        '<label class="polje">Ime<input name="ime" required maxlength="60" autocomplete="name"></label>' +
        '<label class="polje">Telefon<input name="telefon" type="tel" required minlength="6" maxlength="20" autocomplete="tel"></label>' +
        '<label class="polje">Naslov dostave<input name="naslov" required maxlength="100" autocomplete="street-address"></label>' +
        '<label class="polje">Opomba (alergije, želje)<textarea name="opomba" rows="2" maxlength="200"></textarea></label>' +
        '<button type="submit" class="gumb">Shrani podatke</button>' +
      '</form>' +
      '<h3>Prejšnja naročila</h3>' +
      '<div class="zgodovina"></div>' +
      '<button type="button" class="gumb prazen racun-izbrisi">Izbriši račun</button>' +
    '</div>' +
    '<p class="opomba">Demo za šolski projekt: naročilo se nikamor ne pošlje. Račun je shranjen samo v tem brskalniku.</p>' +
  '</div>' +
  '<button type="button" class="kosarica-gumb" aria-expanded="false">' +
    '<span class="pika"></span><span class="kosarica-stevilo"></span><span class="kosarica-cena"></span>' +
  '</button>';
document.body.appendChild(kos);

const oznanilo = document.createElement("div");   // bralnik zaslona prebere spremembe naročila
oznanilo.className = "samo-bralnik";
oznanilo.setAttribute("aria-live", "polite");
document.body.appendChild(oznanilo);

const q = function (s) { return kos.querySelector(s); };
const kosPanel = q(".kosarica-panel"), kosSeznam = q(".kosarica-seznam"), kosGumb = q(".kosarica-gumb");
const zavN = q("#zav-narocilo"), zavR = q("#zav-racun");
const pogN = q(".pogled-narocilo"), pogR = q(".pogled-racun");
const korakS = q(".korak-seznam"), forma = q(".korak-podatki"), racunForma = q(".racun-forma");
const zgodEl = q(".zgodovina");

function imaRacun() { return zgodovina.length > 0 || profil.ime !== ""; }

function pokaziZavihek(ime, odpriSt) {
  const n = ime === "narocilo";
  zavN.setAttribute("aria-selected", String(n));
  zavR.setAttribute("aria-selected", String(!n));
  pogN.hidden = !n;
  pogR.hidden = n;
  if (!n) osveziRacun(odpriSt);
}
function pokaziKorak(k) {
  korakS.hidden = k !== "seznam";
  forma.hidden = k !== "podatki";
}
function zapriKosarico() {
  kosPanel.hidden = true;
  kosGumb.setAttribute("aria-expanded", "false");
}

function osveziNarocilo(obvesti) {
  kosSeznam.innerHTML = "";
  let stevilo = 0, vsota = 0;

  narocilo.forEach(function (jed, i) {
    stevilo += jed.kolicina;
    vsota += jed.kolicina * jed.cena;

    const li = document.createElement("li");
    const ime = document.createElement("span");
    ime.textContent = jed.ime;
    const kolicina = document.createElement("span");
    kolicina.className = "kolicina";
    const minus = document.createElement("button");
    minus.type = "button";
    minus.textContent = "−";
    minus.setAttribute("aria-label", "Odstrani eno: " + jed.ime);
    const st = document.createElement("span");
    st.textContent = jed.kolicina;
    const plus = document.createElement("button");
    plus.type = "button";
    plus.textContent = "+";
    plus.setAttribute("aria-label", "Dodaj še eno: " + jed.ime);

    minus.addEventListener("click", function () {
      jed.kolicina--;
      if (jed.kolicina <= 0) narocilo.splice(i, 1);
      osveziNarocilo(true);
    });
    plus.addEventListener("click", function () {
      if (jed.kolicina < MAX) jed.kolicina++;
      osveziNarocilo(true);
    });
    kolicina.append(minus, st, plus);
    li.append(ime, kolicina);
    kosSeznam.appendChild(li);
  });

  shrani("narocilo", narocilo);
  kos.hidden = stevilo === 0 && !imaRacun();
  if (kos.hidden) zapriKosarico();
  kosSeznam.hidden = stevilo === 0;
  q(".prazno").hidden = stevilo > 0;
  q(".kosarica-skupaj").hidden = stevilo === 0;
  q(".kosarica-naprej").disabled = stevilo === 0;
  q(".kosarica-pocisti").hidden = stevilo === 0;
  q(".kosarica-stevilo").textContent = stevilo > 0 ? stevilo : "Račun";
  q(".kosarica-cena").textContent = stevilo > 0 ? "· " + evro(vsota) : "";
  q(".kosarica-vsota").textContent = evro(vsota);
  kosGumb.setAttribute("aria-label", stevilo > 0 ? "Odpri naročilo, " + stevilo + (stevilo === 1 ? " jed, " : " jedi, ") + evro(vsota) : "Odpri račun");
  if (obvesti) {
    oznanilo.textContent = "";
    setTimeout(function () {
      oznanilo.textContent = stevilo > 0 ? "V naročilu: " + stevilo + (stevilo === 1 ? " jed, " : " jedi, ") + "skupaj " + evro(vsota) : "Naročilo je prazno";
    }, 50);
  }
}

function osveziRacun(odpriSt) {
  q(".racun-naslov").textContent = profil.ime ? "Živjo, " + profil.ime : "Moj račun";
  racunForma.elements.ime.value = profil.ime;
  racunForma.elements.telefon.value = profil.telefon;
  racunForma.elements.naslov.value = profil.naslov;
  racunForma.elements.opomba.value = profil.opomba;
  zgodEl.innerHTML = "";
  q(".racun-izbrisi").hidden = !imaRacun();

  if (zgodovina.length === 0) {
    const p = document.createElement("p");
    p.className = "prazno";
    p.textContent = "Še ni naročil. Prvo se bo pokazalo tukaj.";
    zgodEl.appendChild(p);
    return;
  }
  zgodovina.forEach(function (z) {
    const d = document.createElement("details");
    d.className = "zapis";
    d.open = z.st === odpriSt;
    const s = document.createElement("summary");
    s.textContent = "Št. " + z.st + " · " + oblikujCas(z.cas) + " · " + evro(Number(z.skupaj) || 0);
    d.appendChild(s);
    z.jedi.forEach(function (j) {
      const p = document.createElement("p");
      p.textContent = j.kolicina + " × " + j.ime;
      d.appendChild(p);
    });
    if (z.telefon) {
      const p = document.createElement("p");
      p.textContent = "Telefon: " + z.telefon;
      d.appendChild(p);
    }
    if (z.naslov) {
      const p = document.createElement("p");
      p.textContent = "Dostava: " + z.naslov;
      d.appendChild(p);
    }
    if (z.opomba) {
      const p = document.createElement("p");
      p.textContent = "Opomba: " + z.opomba;
      d.appendChild(p);
    }
    const znova = document.createElement("button");
    znova.type = "button";
    znova.className = "gumb prazen";
    znova.textContent = "Naroči znova";
    znova.addEventListener("click", function () {
      let manjka = false;
      z.jedi.forEach(function (j) {
        if (cenik[j.ime] === undefined) { manjka = true; return; }
        const k = Math.max(1, Math.min(Number(j.kolicina) || 1, MAX));
        const ob = narocilo.find(function (x) { return x.ime === j.ime; });
        if (ob) ob.kolicina = Math.min(ob.kolicina + k, MAX);
        else narocilo.push({ ime: j.ime, cena: cenik[j.ime], kolicina: k });
      });
      osveziNarocilo(true);
      pokaziZavihek("narocilo");
      pokaziKorak("seznam");
      if (manjka) toast("Nekaterih jedi ni več na jedilniku.");
    });
    d.appendChild(znova);
    zgodEl.appendChild(d);
  });
}

// Gumb + dodamo vsaki kartici (jed in ceno prebere kar iz HTML-ja)
document.querySelectorAll(".kartica").forEach(function (kartica) {
  const besedilo = kartica.querySelector(".kartica-besedilo");
  const cenaEl = kartica.querySelector(".cena");
  const ime = kartica.querySelector("h3").textContent;

  const vrstica = document.createElement("div");
  vrstica.className = "vrstica";
  besedilo.insertBefore(vrstica, cenaEl);
  vrstica.appendChild(cenaEl);

  const gumb = document.createElement("button");
  gumb.type = "button";
  gumb.className = "dodaj";
  gumb.textContent = "+";
  gumb.setAttribute("aria-label", "Dodaj v naročilo: " + ime);
  vrstica.appendChild(gumb);

  gumb.addEventListener("click", function () {
    const ob = narocilo.find(function (j) { return j.ime === ime; });
    if (ob) ob.kolicina = Math.min(ob.kolicina + 1, MAX);
    else narocilo.push({ ime: ime, cena: cenik[ime], kolicina: 1 });
    osveziNarocilo(true);
    kosGumb.classList.remove("poskok");
    void kosGumb.offsetWidth;          // ponastavi animacijo, da se sproži znova
    kosGumb.classList.add("poskok");
  });
});

kosGumb.addEventListener("click", function () {
  if (!kosPanel.hidden) { zapriKosarico(); return; }
  document.dispatchEvent(new CustomEvent("zapri-plosce", { detail: "kosarica" }));
  kosPanel.hidden = false;
  kosGumb.setAttribute("aria-expanded", "true");
  pokaziZavihek(narocilo.length === 0 && imaRacun() ? "racun" : "narocilo");
  pokaziKorak("seznam");
  kosPanel.focus();
});
document.addEventListener("zapri-plosce", function (e) { if (e.detail !== "kosarica") zapriKosarico(); });
document.addEventListener("click", function (e) {
  // composedPath: klik na + ali − znotraj plošče ne zapre, čeprav se seznam ob tem prerisa
  if (!kosPanel.hidden && !e.composedPath().includes(kos)) zapriKosarico();
});
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !kosPanel.hidden) { zapriKosarico(); kosGumb.focus(); }
});
zavN.addEventListener("click", function () { pokaziZavihek("narocilo"); });
zavR.addEventListener("click", function () { pokaziZavihek("racun"); });

q(".kosarica-pocisti").addEventListener("click", function () {
  narocilo.length = 0;
  osveziNarocilo(true);
});
q(".kosarica-naprej").addEventListener("click", function () {
  forma.elements.ime.value = profil.ime;
  forma.elements.telefon.value = profil.telefon;
  forma.elements.naslov.value = profil.naslov;
  forma.elements.opomba.value = profil.opomba;
  pokaziKorak("podatki");
  (["ime", "telefon", "naslov", "opomba"].map(function (n) { return forma.elements[n]; }).find(function (el) { return !el.value; }) || forma.elements.ime).focus();
});
q(".korak-nazaj").addEventListener("click", function () { pokaziKorak("seznam"); });

// Pošlji naročilo: shrani se v zgodovino računa
forma.addEventListener("submit", function (e) {
  e.preventDefault();
  if (narocilo.length === 0) return;
  const ime = forma.elements.ime.value.trim();
  const telefon = forma.elements.telefon.value.trim();
  const naslov = forma.elements.naslov.value.trim();
  const st = zgodovina.reduce(function (m, z) { return Math.max(m, Number(z.st) || 0); }, 0) + 1;
  zgodovina.unshift({
    st: st,
    cas: new Date().toISOString(),
    jedi: narocilo.map(function (j) { return { ime: j.ime, cena: j.cena, kolicina: j.kolicina }; }),
    skupaj: narocilo.reduce(function (v, j) { return v + j.cena * j.kolicina; }, 0),
    ime: ime,
    telefon: telefon,
    naslov: naslov,
    opomba: forma.elements.opomba.value.trim()
  });
  zgodovina = zgodovina.slice(0, 20);
  shrani("zgodovina", zgodovina);
  if (forma.elements.zapomni.checked) {
    profil = { ime: ime, telefon: telefon, naslov: naslov, opomba: forma.elements.opomba.value.trim() };
    shrani("racun", profil);
  }
  forma.reset();
  narocilo.length = 0;
  osveziNarocilo(false);
  pokaziKorak("seznam");
  pokaziZavihek("racun", st);
  oznanilo.textContent = "Naročilo številka " + st + " je shranjeno v tvoj račun.";
  toast("Hvala! Dober tek ●");
  if (!manjGibanja) {
    izbruh(window.innerWidth * 0.3, window.innerHeight * 0.6);
    izbruh(window.innerWidth * 0.5, window.innerHeight * 0.5);
    izbruh(window.innerWidth * 0.7, window.innerHeight * 0.6);
  }
});

racunForma.addEventListener("submit", function (e) {
  e.preventDefault();
  profil = { ime: racunForma.elements.ime.value.trim(), telefon: racunForma.elements.telefon.value.trim(), naslov: racunForma.elements.naslov.value.trim(), opomba: racunForma.elements.opomba.value.trim() };
  shrani("racun", profil);
  osveziRacun();
  osveziNarocilo(false);
  toast("Podatki shranjeni");
});
q(".racun-izbrisi").addEventListener("click", function () {
  if (!window.confirm("Izbrišem tvoje podatke in vsa prejšnja naročila iz tega brskalnika?")) return;
  profil = { ime: "", telefon: "", naslov: "", opomba: "" };
  zgodovina = [];
  try { localStorage.removeItem("racun"); localStorage.removeItem("zgodovina"); } catch (n) { /* ni pomembno */ }
  osveziRacun();
  osveziNarocilo(false);
  toast("Račun izbrisan");
});
osveziNarocilo(false);


// 11) DOSTOPNOST: gumb levo spodaj, nastavitve se shranijo v brskalnik
const NAST0 = { barva: "privzeto", kontrast: false, velikost: "1", pisava: false, razmik: false, gibanje: false, povezave: false };
const BARVE = ["privzeto", "modra", "rumena", "crnobela"];
const VELIKOSTI = ["1", "1.2", "1.4"];
const PREKLOPI = ["kontrast", "pisava", "razmik", "gibanje", "povezave"];
let nast = Object.assign({}, NAST0);
const shranjena = preberi("dostopnost", null);
if (shranjena && typeof shranjena === "object") {
  if (BARVE.includes(shranjena.barva)) nast.barva = shranjena.barva;
  if (VELIKOSTI.includes(shranjena.velikost)) nast.velikost = shranjena.velikost;
  PREKLOPI.forEach(function (k) { nast[k] = shranjena[k] === true; });
} else if (manjGibanja) {
  nast.gibanje = true;   // naprava že prosi za manj gibanja
}

function uporabiNast() {
  const h = document.documentElement;
  function at(ime, v) { if (v) h.setAttribute(ime, v); else h.removeAttribute(ime); }
  at("data-barva", nast.barva !== "privzeto" ? nast.barva : null);
  at("data-kontrast", nast.kontrast ? "visok" : null);
  at("data-pisava", nast.pisava ? "berljiva" : null);
  at("data-razmik", nast.razmik ? "velik" : null);
  at("data-gibanje", nast.gibanje ? "manj" : null);
  at("data-povezave", nast.povezave ? "podcrtano" : null);
  at("data-velikost", nast.velikost !== "1" ? nast.velikost : null);
  if (nast.velikost !== "1") h.style.setProperty("--t", nast.velikost); else h.style.removeProperty("--t");
  manjGibanja = nast.gibanje;
  posodobiBarve();
}

function izbira(tip, ime, vrednost, besedilo, pod, vzorec) {
  return '<label class="dostop-izbira"><input type="' + tip + '" name="' + ime + '"' + (vrednost ? ' value="' + vrednost + '"' : '') + '>' +
    (vzorec ? '<span class="vzorec" style="background:' + vzorec + '"></span>' : '') +
    '<span>' + besedilo + (pod ? ' <small>' + pod + '</small>' : '') + '</span></label>';
}

const dostop = document.createElement("div");
dostop.className = "dostop";
dostop.innerHTML =
  '<form class="dostop-panel" role="dialog" aria-label="Nastavitve dostopnosti" tabindex="-1" hidden>' +
    '<h3>Dostopnost</h3>' +
    '<fieldset><legend>Poudarna barva</legend>' +
      izbira("radio", "barva", "privzeto", "Rdeča", "privzeto", "#d71921") +
      izbira("radio", "barva", "modra", "Modra", "rdeče-zelena slepota", "#4aa3ff") +
      izbira("radio", "barva", "rumena", "Rumena", "rdeče-zelena slepota", "#ffd000") +
      izbira("radio", "barva", "crnobela", "Brez barve", "popolna barvna slepota", "#888") +
    '</fieldset>' +
    '<fieldset><legend>Kontrast in besedilo</legend>' +
      izbira("checkbox", "kontrast", "", "Visok kontrast") +
      '<p class="podnaslov" id="vel-naslov">Velikost besedila</p>' +
      '<div class="dostop-vrsta" role="radiogroup" aria-labelledby="vel-naslov">' +
        izbira("radio", "velikost", "1", "Normalno") + izbira("radio", "velikost", "1.2", "Večje") + izbira("radio", "velikost", "1.4", "Največje") +
      '</div>' +
      izbira("checkbox", "pisava", "", "Berljiva pisava") +
      izbira("checkbox", "razmik", "", "Večji razmik med črkami in vrsticami") +
    '</fieldset>' +
    '<fieldset><legend>Gibanje in povezave</legend>' +
      izbira("checkbox", "gibanje", "", "Manj gibanja in animacij") +
      izbira("checkbox", "povezave", "", "Podčrtaj vse povezave") +
      izbira("checkbox", "epilepsija", "", "Epilepsy mode", "šala: tema utripa. Ni za občutljive na utripanje. Ob osvežitvi se izklopi.") +
    '</fieldset>' +
    '<button type="button" class="gumb prazen dostop-reset">Ponastavi vse</button>' +
  '</form>' +
  '<button type="button" class="dostop-gumb" aria-expanded="false" aria-label="Nastavitve dostopnosti">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10.5"/><circle cx="12" cy="6.6" r="1.4"/><path d="M6.5 9.6l5.5 1.1 5.5-1.1M12 10.7V14M9.5 18l2.5-4 2.5 4"/></svg>' +
    '<span class="dostop-besedilo">Dostopnost</span>' +
  '</button>';
document.body.appendChild(dostop);

const dPanel = dostop.querySelector(".dostop-panel");
const dGumb = dostop.querySelector(".dostop-gumb");

function uskladiObrazec() {
  dPanel.elements.barva.value = nast.barva;
  dPanel.elements.velikost.value = nast.velikost;
  PREKLOPI.forEach(function (k) { dPanel.elements[k].checked = nast[k]; });
}
function zapriDostop() {
  dPanel.hidden = true;
  dGumb.setAttribute("aria-expanded", "false");
}

dPanel.addEventListener("change", function () {
  nast.barva = dPanel.elements.barva.value;
  nast.velikost = dPanel.elements.velikost.value;
  PREKLOPI.forEach(function (k) { nast[k] = dPanel.elements[k].checked; });
  uporabiNast();
  shrani("dostopnost", nast);
});
dPanel.addEventListener("submit", function (e) { e.preventDefault(); });
dostop.querySelector(".dostop-reset").addEventListener("click", function () {
  nast = Object.assign({}, NAST0);
  zaustaviEpi();
  uskladiObrazec();
  uporabiNast();
  shrani("dostopnost", nast);
  toast("Nastavitve ponastavljene");
});
dGumb.addEventListener("click", function () {
  if (!dPanel.hidden) { zapriDostop(); return; }
  document.dispatchEvent(new CustomEvent("zapri-plosce", { detail: "dostop" }));
  dPanel.hidden = false;
  dGumb.setAttribute("aria-expanded", "true");
  dPanel.focus();
});
document.addEventListener("zapri-plosce", function (e) { if (e.detail !== "dostop") zapriDostop(); });
document.addEventListener("click", function (e) {
  if (!dPanel.hidden && !e.composedPath().includes(dostop)) zapriDostop();   // klik izven plošče jo zapre
});
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !dPanel.hidden) { zapriDostop(); dGumb.focus(); }
});

uskladiObrazec();
uporabiNast();

// Epilepsy mode (šala): disco. Tema in poudarna barva se menjata vsakih 170 ms (okoli 2,9 utripa na sekundo, tik pod mejo 3).
// Ne shrani se, izklopi se z osvežitvijo ali z nastavitvijo "Manj gibanja".
const epiPolje = dPanel.elements.epilepsija;
let epiCas = null, epiTema = "temna", epiI = 0;
const EPI_BARVE = [["255, 43, 214", "#ff2bd6"], ["0, 229, 255", "#00e5ff"], ["255, 230, 0", "#ffe600"], ["57, 255, 20", "#39ff14"]];
function epiKorak() {
  const h = document.documentElement;
  nastaviTemo(h.getAttribute("data-tema") === "svetla" ? "temna" : "svetla");
  const b = EPI_BARVE[epiI++ % EPI_BARVE.length];
  h.style.setProperty("--rdeca", b[1]);
  h.style.setProperty("--rdeca-rgb", b[0]);
  posodobiBarve();
}
function zaustaviEpi() {
  if (epiCas) {
    clearInterval(epiCas);
    epiCas = null;
    const h = document.documentElement;
    h.removeAttribute("data-epi");
    h.style.removeProperty("--rdeca");
    h.style.removeProperty("--rdeca-rgb");
    nastaviTemo(epiTema);
  }
  epiPolje.checked = false;
}
dPanel.addEventListener("change", function (e) {
  if (e.target === epiPolje) {
    if (epiPolje.checked && !manjGibanja) {
      epiTema = document.documentElement.getAttribute("data-tema") || "temna";
      document.documentElement.setAttribute("data-epi", "");
      epiCas = setInterval(epiKorak, 170);
    } else {
      zaustaviEpi();
    }
  }
  epiPolje.disabled = manjGibanja;
  if (manjGibanja) zaustaviEpi();
});
epiPolje.disabled = manjGibanja;


// 12) BURGER MENI: na telefonu se meni odpre z gumbom
const glava = document.getElementById("glava");
const burger = document.getElementById("burger");
if (glava && burger) {
  function nastaviMeni(odprt) {
    glava.classList.toggle("meni-odprt", odprt);
    burger.setAttribute("aria-expanded", String(odprt));
    burger.setAttribute("aria-label", odprt ? "Zapri meni" : "Odpri meni");
  }
  burger.addEventListener("click", function () {
    nastaviMeni(!glava.classList.contains("meni-odprt"));
  });
  glava.querySelectorAll(".meni a").forEach(function (a) {
    a.addEventListener("click", function () { nastaviMeni(false); });
  });
  document.addEventListener("click", function (e) {
    if (!glava.contains(e.target)) nastaviMeni(false);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && glava.classList.contains("meni-odprt")) { nastaviMeni(false); burger.focus(); }
  });
  window.matchMedia("(min-width: 901px)").addEventListener("change", function () { nastaviMeni(false); });
}


// 10) Favicon postane rdeč, ko zapustiš zavihek ("hrana se hladi")
const faviconEl = document.getElementById("favicon");
document.addEventListener("visibilitychange", function () {
  if (faviconEl) faviconEl.setAttribute("href", document.hidden ? "favicon-rdeca.svg" : "favicon.svg");
});
