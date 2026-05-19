// screens/index.js — CV Değerlendirme Sistemi

import React, { useState, useEffect, useCallback } from "react";
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet,
  FlatList, ActivityIndicator, Alert, Platform, Modal, Linking,
  SafeAreaView, StatusBar, TextInput, KeyboardAvoidingView,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as Sharing         from "expo-sharing";
import * as FileSystem from "expo-file-system/legacy";
import AsyncStorage         from "@react-native-async-storage/async-storage";
import { Image } from "react-native";
import { API_URL } from "../config";
// ─────────────────────────────────────────────────────────────────────────────
// Tema
// ─────────────────────────────────────────────────────────────────────────────

const T = {
  primary:      "#2D8B72",
  primaryLight: "#E8F5F1",
  primaryDark:  "#1E6B56",
  accent:       "#4CAF8A",
  white:        "#FFFFFF",
  bg:           "#F7FAF9",
  card:         "#FFFFFF",
  border:       "#E0EDE9",
  text:         "#1A2E28",
  textSub:      "#6B8F84",
  textLight:    "#A0B8B2",
  danger:       "#E05252",
  warning:      "#F5A623",
  success:      "#2D8B72",
};

// ─────────────────────────────────────────────────────────────────────────────
// Sabitler
// ─────────────────────────────────────────────────────────────────────────────

const POZISYONLAR = [
  { id: "yazilim_gelistirici", label: "Yazılım Geliştirici", ing: "Software Developer", icon: "" },
  { id: "veri_bilimcisi",      label: "Veri Bilimcisi",      ing: "Data Scientist",     icon: "" },
  { id: "ui_tasarimci",        label: "UI Tasarımcı",        ing: "UI Designer",        icon: "" },
  { id: "urun_yoneticisi",     label: "Ürün Yöneticisi",     ing: "Product Manager",    icon: "" },
  { id: "devops",              label: "DevOps Mühendisi",    ing: "DevOps Engineer",    icon: "" },
];
const IKONLAR = {
  yazilim_gelistirici: require("../assets/yazilimgelistirici.png"),
  veri_bilimcisi:      require("../assets/veribilimcisi.png"),
  ui_tasarimci:        require("../assets/uitasarimci.png"),
  urun_yoneticisi:     require("../assets/urunyoneticisi.png"),
  devops:              require("../assets/devopsmuhendisi.png"),
};

const YETENEKLER = {
  yazilim_gelistirici: ["Python","React","SQL","Docker","Node.js","TypeScript","Git","AWS","REST API","Java"],
  veri_bilimcisi:      ["Python","Makine Öğrenmesi","SQL","TensorFlow","Pandas","İstatistik","R","Spark","NLP","Derin Öğrenme"],
  ui_tasarimci:        ["Figma","Adobe XD","CSS","Kullanıcı Araştırması","Prototipleme","Tipografi","Erişilebilirlik","Sketch","Animasyon","Tasarım Sistemleri"],
  urun_yoneticisi:     ["Agile","Yol Haritası","SQL","Analitik","İletişim","Paydaş Yönetimi","Jira","A/B Testi","Kullanıcı Hikayeleri","OKR"],
  devops:              ["Docker","Kubernetes","AWS","CI/CD","Terraform","Linux","İzleme","Git","Python","Güvenlik"],
};

async function yildizlilariYukle() {
  try {
    const yanit = await fetch(`${API_URL}/yildizli-listesi`);
    const veri = await yanit.json();
    return veri.adaylar || [];
  } catch (e) { return []; }
}

async function yildizliEkle(aday) {
  try {
    const yanit = await fetch(`${API_URL}/yildizli-ekle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(aday),
    });
    return await yanit.json();
  } catch (e) { return null; }
}

async function yildizliSil(firebaseId) {
  try {
    await fetch(`${API_URL}/yildizli-sil/${firebaseId}`, { method: "DELETE" });
  } catch (e) {}
}

// ─────────────────────────────────────────────────────────────────────────────
// Yardımcılar
// ─────────────────────────────────────────────────────────────────────────────

const RENK    = (s) => s >= 75 ? T.success : s >= 50 ? T.warning : T.danger;
const ETIKET  = (s) => s >= 75 ? "Güçlü Aday" : s >= 50 ? "Orta Uyum" : "Düşük Uyum";
const SIRA_IC = (i) => i !== undefined && i !== null ? `${i+1}.` : "";

// ─────────────────────────────────────────────────────────────────────────────
// PDF Aç
// ─────────────────────────────────────────────────────────────────────────────

async function pdfAc(uri, isim) {
  try {
    const paylasilabilir = await Sharing.isAvailableAsync();
    if (paylasilabilir) {
      const hedef = FileSystem.cacheDirectory + isim;
      await FileSystem.copyAsync({ from: uri, to: hedef });
      await Sharing.shareAsync(hedef, { mimeType: "application/pdf", dialogTitle: isim, UTI: "com.adobe.pdf" });
    } else {
      await Linking.openURL(uri);
    }
  } catch (e) {
    Alert.alert("Hata", "PDF açılamadı: " + e.message);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Bileşen: Kart
// ─────────────────────────────────────────────────────────────────────────────

function Kart({ children, style }) {
  return <View style={[s.kart, style]}>{children}</View>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Bileşen: Skor Dairesi
// ─────────────────────────────────────────────────────────────────────────────

function SkorDaire({ skor, boyut = 56 }) {
  const renk = RENK(skor);
  return (
    <View style={[s.skorDaire, { width: boyut, height: boyut, borderRadius: boyut/2, borderColor: renk }]}>
      <Text style={[s.skorSayi, { color: renk, fontSize: boyut * 0.28 }]}>{skor}</Text>
      <Text style={[s.skorAlt, { color: renk }]}>/100</Text>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Bileşen: CV Satırı
// ─────────────────────────────────────────────────────────────────────────────

function CvSatiri({ item, index, yildizli, onYildiz, onDetay, onPdfAc, onMulakat, onPipeline }) {
  const skor = item.skor ?? item.score;
  return (
    <Kart style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <TouchableOpacity style={{ flex: 1 }} onPress={onDetay} activeOpacity={0.8}>
          <View style={s.satirUst}>
            <Text style={s.satirSira}>{SIRA_IC(index)}</Text>
            {item.pozisyon && POZISYONLAR.find(p => p.label === item.pozisyon) && (
              <Image
                source={IKONLAR[POZISYONLAR.find(p => p.label === item.pozisyon)?.id]}
                style={{ width: 32, height: 32, resizeMode: "contain", marginRight: 6 }}
              />
            )}
            <View style={{ flex: 1, marginLeft: 10 }}>
              <TouchableOpacity onPress={onPdfAc} activeOpacity={0.7}>
                <Text style={s.satirIsim} numberOfLines={1}>{item.isim || item.name}</Text>
                <Text style={s.satirPdfIpucu}>Dosyayi goruntule</Text>
              </TouchableOpacity>
            </View>
            <SkorDaire skor={skor} boyut={52} />
          </View>
          <View style={[s.etiketBant, { backgroundColor: `${RENK(skor)}18` }]}>
            <View style={[s.etiketNokta, { backgroundColor: RENK(skor) }]} />
            <Text style={[s.etiketYazi, { color: RENK(skor) }]}>{ETIKET(skor)}</Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity onPress={onYildiz} style={s.yildizBtn} activeOpacity={0.7}>
          <Text style={{ fontSize: 20 }}>{yildizli ? "⭐" : "☆"}</Text>
        </TouchableOpacity>
      </View>

      {onMulakat && (
        <TouchableOpacity style={s.mulakatBtn} onPress={onMulakat} activeOpacity={0.85}>
          <Text style={s.mulakatBtnYazi}>🎯  Mülakat Başlat</Text>
        </TouchableOpacity>
      )}
      {onPipeline && (   // ← buraya ekle
  <TouchableOpacity
    style={[s.mulakatBtn, { marginTop: 6, backgroundColor: "#4A90D920", borderColor: "#4A90D940" }]}
    onPress={onPipeline}
    activeOpacity={0.85}
  >
    <Text style={[s.mulakatBtnYazi, { color: "#4A90D9" }]}>◉  Pipeline'a Ekle</Text>
  </TouchableOpacity>
)}
    </Kart>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Bileşen: Detay Paneli
// ─────────────────────────────────────────────────────────────────────────────

function DetayPaneli({ item }) {
  const skor = item.skor ?? item.score;
  return (
    <View style={[s.detayPanel, { borderLeftColor: RENK(skor) }]}>
      <Text style={s.detayAcik}>{item.guclu_yonler || item.explanation || ""}</Text>
      <View style={s.yetenekSatir}>
        <View style={{ flex: 1 }}>
          <Text style={s.yetenekBaslik}>✓ Eşleşen</Text>
          {(item.eslesen_yetenekler || item.matched_skills || []).map((y) => (
            <View key={y} style={s.yetenekSatirItem}>
              <View style={[s.yetenekNokta, { backgroundColor: T.success }]} />
              <Text style={[s.yetenekYazi, { color: T.text }]}>{y}</Text>
            </View>
          ))}
        </View>
        <View style={[s.yetenekAyrac]} />
        <View style={{ flex: 1 }}>
          <Text style={[s.yetenekBaslik, { color: T.danger }]}>✗ Eksik</Text>
          {(item.eksik_yetenekler || item.missing_skills || []).map((y) => (
            <View key={y} style={s.yetenekSatirItem}>
              <View style={[s.yetenekNokta, { backgroundColor: T.danger }]} />
              <Text style={[s.yetenekYazi, { color: T.textSub }]}>{y}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Ekran: Header
// ─────────────────────────────────────────────────────────────────────────────

function EkranHeader({ baslik, altyazi }) {
  return (
    <View style={s.ekranHeader}>
      <Text style={s.ekranBaslik}>{baslik}</Text>
      {altyazi ? <Text style={s.ekranAltyazi}>{altyazi}</Text> : null}
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Ekran 1 — Pozisyon Seçimi
// ─────────────────────────────────────────────────────────────────────────────

export function PozisyonEkrani({ navigation }) {
  const [secili,  setSecili]  = useState(null);
  const [ilanlar, setIlanlar] = useState([]);
  const [mod,     setMod]     = useState("ilan"); // "ilan" | "pozisyon"

  useEffect(() => {
    fetch(`${API_URL}/ilan-listesi`)
      .then(r => r.json())
      .then(v => setIlanlar((v.ilanlar || []).filter(i => i.durum === "acik")))
      .catch(() => {});
  }, []);

  const ilanSec = (ilan) => {
    setSecili({ tip: "ilan", ilan });
  };

  const pozisyonSec = (id) => {
    setSecili({ tip: "pozisyon", id });
  };

  const devamEt = () => {
    if (!secili) return;
    if (secili.tip === "ilan") {
      // İlanın pozisyonunu ve AI yeteneklerini aktar
      const pozId = POZISYONLAR.find(p =>
        p.label.toLowerCase().includes(secili.ilan.pozisyon?.toLowerCase()) ||
        secili.ilan.pozisyon?.toLowerCase().includes(p.label.toLowerCase())
      )?.id || "yazilim_gelistirici";
      navigation.navigate("Yetenekler", {
        pozisyon: pozId,
        ilanYetenekler: secili.ilan.yetenekler || [],
        ilanBaslik: secili.ilan.baslik,
      });
    } else {
      navigation.navigate("Yetenekler", { pozisyon: secili.id });
    }
  };

  return (
    <SafeAreaView style={s.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />
      <ScrollView style={s.container} contentContainerStyle={s.icerik} showsVerticalScrollIndicator={false}>
        <EkranHeader baslik="Değerlendirme" altyazi="İlan seçin veya pozisyon belirleyin" />

        {/* Mod Seçici */}
        <View style={s.filtreBar}>
          {[["ilan", "📋 İlana Göre"], ["pozisyon", "🎯 Pozisyona Göre"]].map(([k, l]) => (
            <TouchableOpacity
              key={k}
              style={[s.filtreBtn, mod === k && s.filtreBtnAktif, { flex: 1 }]}
              onPress={() => { setMod(k); setSecili(null); }}
            >
              <Text style={[s.filtreYazi, mod === k && s.filtreYaziAktif]}>{l}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* İlan Modu */}
        {mod === "ilan" && (
          <>
            {ilanlar.length === 0 ? (
              <View style={s.bosKutu}>
                <Text style={{ fontSize: 40, marginBottom: 12 }}>📋</Text>
                <Text style={s.bosBaslik}>Açık ilan yok</Text>
                <Text style={s.bosAltyazi}>İlanlar sekmesinden yeni ilan oluşturun</Text>
              </View>
            ) : (
              ilanlar.map((ilan) => (
                <TouchableOpacity key={ilan.id} activeOpacity={0.8} onPress={() => ilanSec(ilan)}>
                  <View style={[s.pozKart, secili?.ilan?.id === ilan.id && s.pozKartAktif]}>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.pozLabel, secili?.ilan?.id === ilan.id && s.pozLabelAktif]}>
                        {ilan.baslik}
                      </Text>
                      <Text style={s.pozIng}>{ilan.pozisyon}</Text>
                      {ilan.son_tarih ? (
                        <Text style={{ fontSize: 11, color: T.textLight, marginTop: 2 }}>
                          Son: {ilan.son_tarih}
                        </Text>
                      ) : null}
                    </View>
                    {secili?.ilan?.id === ilan.id && (
                      <View style={s.checkKutu}><Text style={s.checkIkon}>✓</Text></View>
                    )}
                  </View>
                </TouchableOpacity>
              ))
            )}
          </>
        )}

        {/* Pozisyon Modu */}
        {mod === "pozisyon" && POZISYONLAR.map((p) => (
          <TouchableOpacity key={p.id} activeOpacity={0.8} onPress={() => pozisyonSec(p.id)}>
            <View style={[s.pozKart, secili?.id === p.id && s.pozKartAktif]}>
              <View style={[s.pozIkonKutu, secili?.id === p.id && s.pozIkonKutuAktif]}>
                <Image source={IKONLAR[p.id]} style={{ width: 36, height: 36, resizeMode: "contain" }} />
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={[s.pozLabel, secili?.id === p.id && s.pozLabelAktif]}>{p.label}</Text>
                <Text style={s.pozIng}>{p.ing}</Text>
              </View>
              {secili?.id === p.id && (
                <View style={s.checkKutu}><Text style={s.checkIkon}>✓</Text></View>
              )}
            </View>
          </TouchableOpacity>
        ))}

        <TouchableOpacity
          style={[s.btnPrimary, !secili && s.btnDevre]}
          disabled={!secili}
          activeOpacity={0.85}
          onPress={devamEt}
        >
          <Text style={s.btnYazi}>Devam Et</Text>
          <Text style={s.btnOk}>→</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Ekran 2 — Kriter Seçimi
// ─────────────────────────────────────────────────────────────────────────────

export function YetenekEkrani({ navigation, route }) {
  const { pozisyon, ilanYetenekler = [], ilanBaslik } = route.params;
  const [yetenekler, setYetenekler] = useState(ilanYetenekler); // otomatik dolu
  const pozObj  = POZISYONLAR.find((p) => p.id === pozisyon);
  const yetList = YETENEKLER[pozisyon] || [];
  const toggle  = (y) => setYetenekler((p) => p.includes(y) ? p.filter((x) => x !== y) : [...p, y]);

  return (
    <SafeAreaView style={s.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />
      <ScrollView style={s.container} contentContainerStyle={s.icerik} showsVerticalScrollIndicator={false}>
        <EkranHeader baslik="Değerlendirme Kriterleri" altyazi={`${pozObj?.label} için gerekli yetenekleri seçin`} />

        <View style={s.chipKutu}>
          {yetList.map((y) => (
            <TouchableOpacity key={y} activeOpacity={0.8} onPress={() => toggle(y)} style={[s.chip, yetenekler.includes(y) && s.chipAktif]}>
              <Text style={[s.chipYazi, yetenekler.includes(y) && s.chipYaziAktif]}>{y}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {yetenekler.length > 0 && (
          <Kart style={s.secilenKart}>
            <Text style={s.secilenBaslik}>Seçilenler ({yetenekler.length})</Text>
            <Text style={s.secilenYazi}>{yetenekler.join("  ·  ")}</Text>
          </Kart>
        )}

        <View style={s.butonSatir}>
          <TouchableOpacity style={s.btnIkincil} onPress={() => navigation.goBack()} activeOpacity={0.8}>
            <Text style={s.btnIkincilYazi}>← Geri</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.btnPrimary, { flex: 2, marginTop: 0 }, yetenekler.length === 0 && s.btnDevre]}
            disabled={yetenekler.length === 0}
            activeOpacity={0.85}
            onPress={() => navigation.navigate("CVYukle", { pozisyon, yetenekler, ilanBaslik })}
          >
            <Text style={s.btnYazi}>{yetenekler.length > 0 ? `${yetenekler.length} Kriter Seçildi` : "Kriter Seçin"}</Text>
            {yetenekler.length > 0 && <Text style={s.btnOk}>→</Text>}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Ekran 3 — PDF Yükleme
// ─────────────────────────────────────────────────────────────────────────────

export function YuklemeEkrani({ navigation, route }) {
  const { pozisyon, yetenekler , ilanBaslik} = route.params;
  const [cvler,   setCvler]   = useState([]);
  const [yukleme, setYukleme] = useState(false);

  const pdfSec = async () => {
    try {
      const sonuc = await DocumentPicker.getDocumentAsync({ type: "application/pdf", multiple: true, copyToCacheDirectory: true });
      if (!sonuc.canceled) {
        const yeni = sonuc.assets.filter((a) => !cvler.some((c) => c.isim === a.name)).map((a) => ({ isim: a.name, uri: a.uri, boyut: a.size }));
        setCvler((prev) => [...prev, ...yeni]);
      }
    } catch { Alert.alert("Hata", "Dosya seçilirken bir sorun oluştu."); }
  };

  const degerlendir = async () => {
  setYukleme(true);
  try {
    const pozisyonIng = POZISYONLAR.find((p) => p.id === pozisyon)?.ing || pozisyon;
    const form = new FormData();
    cvler.forEach((cv) => form.append("files", {
      uri: Platform.OS === "ios" ? cv.uri.replace("file://", "") : cv.uri,
      type: "application/pdf",
      name: cv.isim,
    }));

    let yanit;
    let deneme = 0;
    while (deneme < 3) {
      try {
        yanit = await fetch(
          `${API_URL}/evaluate-pdfs?position=${encodeURIComponent(pozisyonIng)}&skills=${encodeURIComponent(yetenekler.join(","))}`,
          { method: "POST", body: form, headers: { "Content-Type": "multipart/form-data" } }
        );
        break;
      } catch (e) {
        deneme++;
        if (deneme === 3) throw e;
        await new Promise(r => setTimeout(r, 1000));
      }
    }

    const veri = await yanit.json();
    if (!yanit.ok) throw new Error(veri.detail || "Sunucu hatası");
    const donusturulmus = veri.results.map((r) => ({
      isim: r.name, skor: r.score,
      eslesen_yetenekler: r.matched_skills,
      eksik_yetenekler: r.missing_skills,
      guclu_yonler: r.explanation,
      oneri: r.explanation,
    }));
    navigation.navigate("Sonuclar", { pozisyon, yetenekler, sonuclar: donusturulmus, cvler , ilanBaslik });
  } catch (err) {
    Alert.alert("Bağlantı Hatası", err.message || JSON.stringify(err));
  } finally {
    setYukleme(false); 
  }
};

  return (
    <SafeAreaView style={s.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />
      <ScrollView style={s.container} contentContainerStyle={s.icerik} showsVerticalScrollIndicator={false}>
        <EkranHeader baslik="CV Yükle" altyazi="PDF formatındaki CV dosyalarını seçin" />

        <TouchableOpacity style={s.yukleAlani} onPress={pdfSec} activeOpacity={0.8}>
          <View style={s.yukleIkonKutu}>
            <Image source={require("../assets/dosyaikon.png")} style={{ width: 52, height: 52, resizeMode: "contain" }} />
          </View>
          <Text style={s.yukleBaslik}>PDF Dosyası Seç</Text>
          <Text style={s.yukleAltyazi}>Birden fazla dosya seçilebilir</Text>
        </TouchableOpacity>

        {cvler.length > 0 && (
          <View style={{ marginBottom: 8 }}>
            <Text style={s.bolumBaslik}>Seçilen Dosyalar ({cvler.length})</Text>
            {cvler.map((cv, i) => (
              <Kart key={i} style={{ marginBottom: 8, flexDirection: "row", alignItems: "center" }}>
                <View style={s.dosyaIkonKutu}><Text style={{ fontSize: 20 }}>📄</Text></View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={s.dosyaIsim} numberOfLines={1}>{cv.isim}</Text>
                  <Text style={s.dosyaBoyut}>{cv.boyut ? `${(cv.boyut/1024).toFixed(1)} KB` : ""}</Text>
                </View>
                <TouchableOpacity onPress={() => setCvler((p) => p.filter((_, j) => j !== i))} style={s.silBtn}>
                  <Text style={s.silBtnYazi}>✕</Text>
                </TouchableOpacity>
              </Kart>
            ))}
          </View>
        )}

        {yukleme ? (
          <View style={s.yuklemeKutu}>
            <ActivityIndicator size="large" color={T.primary} />
            <Text style={s.yuklemeYazi}>CV'ler analiz ediliyor...</Text>
          </View>
        ) : (
          <View style={s.butonSatir}>
            <TouchableOpacity style={s.btnIkincil} onPress={() => navigation.goBack()} activeOpacity={0.8}>
              <Text style={s.btnIkincilYazi}>← Geri</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.btnPrimary, { flex: 2, marginTop: 0 }, cvler.length === 0 && s.btnDevre]}
              disabled={cvler.length === 0} activeOpacity={0.85} onPress={degerlendir}
            >
              <Text style={s.btnYazi}>{cvler.length > 0 ? `${cvler.length} CV Değerlendir` : "CV Yükleyin"}</Text>
              {cvler.length > 0 && <Text style={s.btnOk}>→</Text>}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Ekran 4 — Sonuçlar
// ─────────────────────────────────────────────────────────────────────────────

export function SonucEkrani({ navigation, route }) {
  const { pozisyon, yetenekler, sonuclar, cvler = [], ilanBaslik } = route.params;
  const pozObj = POZISYONLAR.find((p) => p.id === pozisyon);
  const pozisyonLabel = ilanBaslik || pozObj?.label || pozisyon;
  const [secili,    setSecili]    = useState(null);
  const [yildizSet, setYildizSet] = useState(new Set());

  useEffect(() => {
    yildizlilariYukle().then((liste) => setYildizSet(new Set(liste.map((c) => c.id))));
  }, []);

  const yildizToggle = useCallback(async (item) => {
  const isim = item.isim || item.name || "CV";
  const skor = item.skor ?? item.score ?? 0;
  const id   = `${isim}-${skor}`;
  const mevcutListe = await yildizlilariYukle();

  const mevcut = mevcutListe.find(c => c.id === id);
  if (mevcut) {
    await yildizliSil(mevcut.firebaseId);
    setYildizSet((prev) => { const s = new Set(prev); s.delete(id); return s; });
  } else {
    const yeniCv = {
      id, isim, skor,
      eslesen_yetenekler: item.eslesen_yetenekler || [],
      eksik_yetenekler:   item.eksik_yetenekler   || [],
      guclu_yonler:       item.guclu_yonler        || "",
      oneri:              item.oneri               || "",
      pozisyon:           pozisyonLabel,
      yetenekler:         yetenekler || [],
      tarih:              new Date().toLocaleDateString("tr-TR"),
    };
    await yildizliEkle(yeniCv);
    setYildizSet((prev) => new Set([...prev, id]));
    Alert.alert("Kaydedildi", `${isim} yıldızlılara eklendi.`);
  }
}, [yildizSet, pozisyonLabel]); // ← pozisyonLabel dependency'e eklendi

  const ortalam = sonuclar.length > 0 ? Math.round(sonuclar.reduce((a, b) => a + (b.skor ?? b.score), 0) / sonuclar.length) : 0;
  const guclu   = sonuclar.filter((r) => (r.skor ?? r.score) >= 75).length;

  const renderItem = ({ item, index }) => {
  const id      = `${item.isim}-${item.skor}`;
  const cvDosya = cvler.find((c) => c.isim === (item.isim || item.name));
  return (
    <View>
      <CvSatiri
        item={item}
        index={index}
        yildizli={yildizSet.has(id)}
        onYildiz={() => yildizToggle(item)}
        onDetay={() => setSecili(secili?.isim === item.isim ? null : item)}
        onPdfAc={cvDosya ? () => pdfAc(cvDosya.uri, cvDosya.isim) : null}
        onPipeline={async () => {
          console.log("Pipeline butona basıldı", id, item.isim);
          const liste = await pipelineYukle();
          const zatenVar = liste.find(a => a.id === id);
          if (zatenVar) {
            Alert.alert("Zaten Eklendi", "Bu aday pipeline'da zaten mevcut.");
            return;
          }
          const sonuc = await pipelineEkle({ ...item, id , pozisyon: pozisyonLabel || "Genel",});
          if (sonuc) Alert.alert("Eklendi", `${item.isim} pipeline'a eklendi.`);
          else Alert.alert("Hata", "Pipeline'a eklenemedi.");
        }}
      />
      {secili?.isim === item.isim && <DetayPaneli item={secili} />}
    </View>
  );
};

  return (
    <SafeAreaView style={s.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />
      <View style={s.container}>
        <View style={s.sonucHeader}>
          <View>
            <Text style={s.ekranBaslik}>Sonuçlar</Text>
            <Text style={s.ekranAltyazi}>{pozisyonLabel} · {sonuclar.length} aday</Text>
          </View>
          <View style={s.ozetKutular}>
            <View style={s.ozetKutu}>
              <Text style={s.ozetSayi}>{ortalam}</Text>
              <Text style={s.ozetEtiket}>Ort. Puan</Text>
            </View>
            <View style={[s.ozetKutu, { borderLeftWidth: 1, borderLeftColor: T.border }]}>
              <Text style={[s.ozetSayi, { color: T.success }]}>{guclu}</Text>
              <Text style={s.ozetEtiket}>Güçlü Aday</Text>
            </View>
          </View>
        </View>
        <FlatList
          data={sonuclar}
          keyExtractor={(item, i) => `${item.isim || item.name}-${i}`}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
        />
        <View style={s.sonucAlt}>
          <TouchableOpacity style={s.btnPrimary} onPress={() => navigation.navigate("Pozisyon")} activeOpacity={0.85}>
            <Text style={s.btnYazi}>↺ Yeniden Başla</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Ekran 5 — Yıldızlılar
// ─────────────────────────────────────────────────────────────────────────────

export function YildizliEkran({ navigation }) {
  const [liste,    setListe]    = useState(null);
  const [secili,   setSecili]   = useState(null);
  const [filtre,   setFiltre]   = useState("tumu");
  const [silModal, setSilModal] = useState(null);

  const yukle = useCallback(async () => {
    setListe(await yildizlilariYukle());
  }, []);

  useEffect(() => {
  yukle();
  const unsub = navigation.addListener("focus", yukle);
  return unsub;
}, [yukle]);

const kaldir = async (cv) => {
  await yildizliSil(cv.firebaseId);
  setListe(prev => prev.filter(c => c.firebaseId !== cv.firebaseId));
  if (secili?.firebaseId === cv.firebaseId) setSecili(null);
  setSilModal(null);
};

const tumunuTemizle = async () => {
  const liste = await yildizlilariYukle();
  await Promise.all(liste.map(cv => yildizliSil(cv.firebaseId)));
  setListe([]);
  setSecili(null);
  setSilModal(null);
};

  const mulakatBaslat = (cv) => {
    navigation.navigate("Mulakat", {
      aday:      cv,
      pozisyon:  cv.pozisyon || "Genel",
      yetenekler: cv.eslesen_yetenekler || [],
    });
  };

  if (liste === null) return (
    <SafeAreaView style={[s.safeArea, { justifyContent: "center", alignItems: "center" }]}>
      <ActivityIndicator color={T.primary} size="large" />
    </SafeAreaView>
  );

  const gruplar = {};
  liste.forEach((cv) => {
    const k = cv.pozisyon || "Diğer";
    if (!gruplar[k]) gruplar[k] = { cvler: [] };
    gruplar[k].cvler.push(cv);
  });

  return (
    <SafeAreaView style={s.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />
      <Modal transparent visible={!!silModal} animationType="fade">
        <View style={s.modalArka}>
          <View style={s.silModal}>
            <Text style={s.silModalBaslik}>Emin misin?</Text>
<Text style={s.silModalYazi}>
  {silModal === "hepsi" 
    ? "Tüm yıldızlı adaylar silinecek." 
    : `${silModal?.isim || "Bu aday"} yıldızlardan kaldırılacak.`}
</Text>
<View style={{ flexDirection: "row", gap: 10, marginTop: 18 }}>
  <TouchableOpacity style={s.silEvet} onPress={() => silModal === "hepsi" ? tumunuTemizle() : kaldir(silModal)}>
    <Text style={{ color: T.white, fontWeight: "700" }}>Evet, Sil</Text>
  </TouchableOpacity>
  <TouchableOpacity style={s.silIptal} onPress={() => setSilModal(null)}>
    <Text style={{ color: T.textSub }}>İptal</Text>
  </TouchableOpacity>
</View>
          </View>
        </View>
      </Modal>

      <ScrollView style={s.container} contentContainerStyle={s.icerik} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
          <Text style={s.ekranBaslik}>Yıldızlılar</Text>
          {liste.length > 0 && (
            <TouchableOpacity onPress={() => setSilModal("hepsi")}>
              <Text style={{ color: T.danger, fontSize: 13 }}>Tümünü Sil</Text>
            </TouchableOpacity>
          )}
        </View>

        {liste.length > 0 && (
          <View style={s.filtreBar}>
            {[["tumu", "Tümü"], ["gruplu", "Pozisyona Göre"]].map(([k, l]) => (
              <TouchableOpacity key={k} style={[s.filtreBtn, filtre === k && s.filtreBtnAktif]} onPress={() => setFiltre(k)}>
                <Text style={[s.filtreYazi, filtre === k && s.filtreYaziAktif]}>{l}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {liste.length === 0 && (
          <View style={s.bosKutu}>
            <Text style={{ fontSize: 52, marginBottom: 14 }}>⭐</Text>
            <Text style={s.bosBaslik}>Henüz yıldızlı aday yok</Text>
            <Text style={s.bosAltyazi}>Sonuç ekranında ☆ butonuna basarak adayları kaydedin</Text>
          </View>
        )}

        {filtre === "tumu" && liste.map((cv) => (
  <View key={cv.id}>
    <CvSatiri
      item={cv} index={undefined} yildizli={true}
      onYildiz={() => setSilModal(cv)}
      onDetay={() => setSecili(secili?.id === cv.id ? null : cv)}
      onPdfAc={null}
      onMulakat={() => mulakatBaslat(cv)}
      onPipeline={async () => {
        const liste = await pipelineYukle();
        const zatenVar = liste.find(a => a.id === cv.id);
        if (zatenVar) {
          Alert.alert("Zaten Eklendi", "Bu aday pipeline'da zaten mevcut.");
          return;
        }
        const sonuc = await pipelineEkle(cv);
        if (sonuc) Alert.alert("Eklendi", `${cv.isim} pipeline'a eklendi.`);
        else Alert.alert("Hata", "Pipeline'a eklenemedi.");
      }}
    />
    {secili?.id === cv.id && <DetayPaneli item={secili} />}
  </View>
))}

{filtre === "gruplu" && Object.entries(gruplar).map(([poz, { cvler: gCvler }]) => (
  <View key={poz} style={{ marginBottom: 20 }}>
    <View style={s.grupBaslik}>
      <Text style={s.grupYazi}>{poz}</Text>
      <View style={s.grupSayac}><Text style={s.grupSayacYazi}>{gCvler.length}</Text></View>
    </View>
    {gCvler.map((cv) => (
      <View key={cv.id}>
        <CvSatiri
          item={cv} index={undefined} yildizli={true}
          onYildiz={() => setSilModal(cv)}
          onDetay={() => setSecili(secili?.id === cv.id ? null : cv)}
          onPdfAc={null}
          onMulakat={() => mulakatBaslat(cv)}
          onPipeline={async () => {
            const liste = await pipelineYukle();
            const zatenVar = liste.find(a => a.id === cv.id);
            if (zatenVar) {
              Alert.alert("Zaten Eklendi", "Bu aday pipeline'da zaten mevcut.");
              return;
            }
            const sonuc = await pipelineEkle(cv);
            if (sonuc) Alert.alert("Eklendi", `${cv.isim} pipeline'a eklendi.`);
            else Alert.alert("Hata", "Pipeline'a eklenemedi.");
          }}
        />
        {secili?.id === cv.id && <DetayPaneli item={secili} />}
      </View>
    ))}
  </View>
))}
      </ScrollView>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Ekran 6 — Mülakat
// ─────────────────────────────────────────────────────────────────────────────

export function MulakatEkrani({ route, navigation }) {
  const { aday, pozisyon, yetenekler } = route.params;

  const [sorular,      setSorular]      = useState([]);
  const [dogruCevaplar,setDogruCevaplar]= useState([]);
  const [cevaplar,     setCevaplar]     = useState({});
  const [yukleme,      setYukleme]      = useState(true);
  const [hata,         setHata]         = useState(null);
  const [puanlama,     setPuanlama]     = useState(null); // { puanlar, geri_bildirimler, toplam_puan, genel_yorum }
  const [puanYukleme,  setPuanYukleme]  = useState(false);

  useEffect(() => { sorularGetir(); }, []);

  const sorularGetir = async () => {
    try {
      setYukleme(true);
      setHata(null);
      const yanit = await fetch(`${API_URL}/mulakat-sorulari`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pozisyon, yetenekler, aday_isim: aday.isim || "Aday" }),
      });
      const veri = await yanit.json();
      if (!yanit.ok) throw new Error(veri.detail || "Sorular alınamadı.");
      setSorular(veri.sorular || []);
      setDogruCevaplar(veri.cevaplar || []);
    } catch (err) {
      setHata(err.message);
    } finally {
      setYukleme(false);
    }
  };

  const cevapGuncelle = (index, metin) => {
    setCevaplar((prev) => ({ ...prev, [index]: metin }));
  };

  const tamamla = () => {
    const bosSayisi = sorular.filter((_, i) => !cevaplar[i]?.trim()).length;
    if (bosSayisi > 0) {
      Alert.alert("Eksik Cevap", `${bosSayisi} soru cevaplanmadı. Devam etmek istiyor musun?`, [
        { text: "Hayır", style: "cancel" },
        { text: "Evet, Tamamla", onPress: () => degerlendir() },
      ]);
    } else {
      degerlendir();
    }
  };

  const degerlendir = async () => {
    setPuanYukleme(true);
    try {
      const aday_cevaplari = sorular.map((_, i) => cevaplar[i]?.trim() || "");
      const yanit = await fetch(`${API_URL}/mulakat-degerlendir`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pozisyon,
          sorular,
          dogru_cevaplar: dogruCevaplar,
          aday_cevaplari,
        }),
      });
      const veri = await yanit.json();
      if (!yanit.ok) throw new Error(veri.detail || "Değerlendirme hatası.");
      setPuanlama(veri);
    } catch (err) {
      Alert.alert("Hata", err.message);
    } finally {
      setPuanYukleme(false);
    }
  };

  const adayIsim       = aday.isim || "Aday";
  const cevaplananSayi = sorular.filter((_, i) => cevaplar[i]?.trim()).length;

  // ── Yükleme ──
  if (yukleme) return (
    <SafeAreaView style={[s.safeArea, { justifyContent: "center", alignItems: "center" }]}>
      <ActivityIndicator size="large" color={T.primary} />
      <Text style={[s.yuklemeYazi, { marginTop: 16 }]}>Mülakat soruları hazırlanıyor...</Text>
      <Text style={[s.ekranAltyazi, { marginTop: 8, textAlign: "center", paddingHorizontal: 40 }]}>
        {adayIsim} için {pozisyon} pozisyonuna özel sorular oluşturuluyor
      </Text>
    </SafeAreaView>
  );

  // ── Hata ──
  if (hata) return (
    <SafeAreaView style={[s.safeArea, { justifyContent: "center", alignItems: "center", padding: 30 }]}>
      <Text style={{ fontSize: 48, marginBottom: 16 }}>⚠️</Text>
      <Text style={[s.ekranBaslik, { textAlign: "center", marginBottom: 8 }]}>Bir hata oluştu</Text>
      <Text style={[s.ekranAltyazi, { textAlign: "center", marginBottom: 24 }]}>{hata}</Text>
      <TouchableOpacity style={s.btnPrimary} onPress={sorularGetir}>
        <Text style={s.btnYazi}>Tekrar Dene</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );

  // ── Puanlama Yükleniyor ──
  if (puanYukleme) return (
    <SafeAreaView style={[s.safeArea, { justifyContent: "center", alignItems: "center" }]}>
      <ActivityIndicator size="large" color={T.primary} />
      <Text style={[s.yuklemeYazi, { marginTop: 16 }]}>Cevaplar değerlendiriliyor...</Text>
      <Text style={[s.ekranAltyazi, { marginTop: 8, textAlign: "center", paddingHorizontal: 40 }]}>
        Groq AI cevaplarınızı analiz ediyor
      </Text>
    </SafeAreaView>
  );

  // ── Sonuç Ekranı ──
  if (puanlama) {
    const toplamPuan = puanlama.toplam_puan ?? puanlama.puanlar?.reduce((a, b) => a + b, 0) ?? 0;
    const pRenk = RENK(toplamPuan);
    return (
      <SafeAreaView style={s.safeArea}>
        <ScrollView style={s.container} contentContainerStyle={s.icerik}>
          {/* Toplam Puan Kartı */}
          <Kart style={[s.adayKart, { alignItems: "center", paddingVertical: 28 }]}>
            <Text style={{ fontSize: 40, marginBottom: 8 }}>🎯</Text>
            <Text style={[s.ekranBaslik, { textAlign: "center" }]}>Mülakat Sonucu</Text>
            <Text style={[s.ekranAltyazi, { textAlign: "center", marginBottom: 16 }]}>{adayIsim} · {pozisyon}</Text>
            <View style={[s.skorDaire, { width: 90, height: 90, borderRadius: 45, borderColor: pRenk, borderWidth: 4 }]}>
              <Text style={{ fontSize: 28, fontWeight: "800", color: pRenk }}>{toplamPuan}</Text>
              <Text style={{ fontSize: 11, color: pRenk, fontWeight: "600" }}>/100</Text>
            </View>
            {puanlama.genel_yorum ? (
              <Text style={[s.ekranAltyazi, { textAlign: "center", marginTop: 16, paddingHorizontal: 10 }]}>
                {puanlama.genel_yorum}
              </Text>
            ) : null}
          </Kart>

          {/* Soru bazlı detaylar */}
          {sorular.map((soru, i) => {
            const puan   = puanlama.puanlar?.[i] ?? 0;
            const geri   = puanlama.geri_bildirimler?.[i] ?? "";
            const sRenk  = puan >= 15 ? T.success : puan >= 10 ? T.warning : T.danger;
            return (
              <Kart key={i} style={{ marginBottom: 14 }}>
                {/* Soru başlığı + puan */}
                <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 10 }}>
                  <View style={[s.soruNoKutu, { backgroundColor: sRenk, borderColor: sRenk }]}>
                    <Text style={[s.soruNo, { color: T.white }]}>{i + 1}</Text>
                  </View>
                  <Text style={[s.soruMetin, { flex: 1 }]}>{soru}</Text>
                  <View style={[s.puanKutu, { borderColor: sRenk }]}>
                    <Text style={[s.puanYazi, { color: sRenk }]}>{puan}/20</Text>
                  </View>
                </View>

                {/* Adayın cevabı */}
                <View style={s.cevapGoster}>
                  <Text style={s.cevapBaslik}>👤 Adayın Cevabı</Text>
                  <Text style={s.cevapMetin}>
                    {cevaplar[i]?.trim() || <Text style={{ color: T.textLight, fontStyle: "italic" }}>Cevaplanmadı</Text>}
                  </Text>
                </View>

                {/* Doğru cevap */}
                <View style={[s.cevapGoster, { backgroundColor: `${T.success}12`, marginTop: 8 }]}>
                  <Text style={[s.cevapBaslik, { color: T.success }]}>✅ İdeal Cevap</Text>
                  <Text style={s.cevapMetin}>{dogruCevaplar[i] || "-"}</Text>
                </View>

                {/* Geri bildirim */}
                {geri ? (
                  <View style={[s.cevapGoster, { backgroundColor: `${sRenk}12`, marginTop: 8 }]}>
                    <Text style={[s.cevapBaslik, { color: sRenk }]}>💬 Geri Bildirim</Text>
                    <Text style={s.cevapMetin}>{geri}</Text>
                  </View>
                ) : null}
              </Kart>
            );
          })}

          <TouchableOpacity style={[s.btnPrimary, { marginTop: 8 }]} onPress={() => navigation.goBack()}>
            <Text style={s.btnYazi}>← Geri Dön</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ── Mülakat Formu ──
  return (
    <SafeAreaView style={s.safeArea}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView style={s.container} contentContainerStyle={s.icerik} keyboardShouldPersistTaps="handled">
          {/* Aday Bilgisi */}
          <Kart style={s.adayKart}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View style={s.adayAvatar}>
                <Text style={{ fontSize: 22 }}>👤</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.adayIsim}>{adayIsim}</Text>
                <Text style={s.adayPozisyon}>{pozisyon}</Text>
              </View>
              <View style={s.ozetKutu}>
                <Text style={s.ozetSayi}>{cevaplananSayi}/{sorular.length}</Text>
                <Text style={s.ozetEtiket}>Cevap</Text>
              </View>
            </View>
          </Kart>

          {/* Sorular */}
          {sorular.map((soru, i) => (
            <Kart key={i} style={{ marginBottom: 14 }}>
              <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10, marginBottom: 10 }}>
                <View style={[s.soruNoKutu, cevaplar[i]?.trim() && s.soruNoCevaplandi]}>
                  <Text style={[s.soruNo, cevaplar[i]?.trim() && { color: T.white }]}>{i + 1}</Text>
                </View>
                <Text style={[s.soruMetin, { flex: 1 }]}>{soru}</Text>
              </View>
              <TextInput
                style={s.cevapInput}
                placeholder="Cevabınızı buraya yazın..."
                placeholderTextColor={T.textLight}
                multiline numberOfLines={4}
                value={cevaplar[i] || ""}
                onChangeText={(t) => cevapGuncelle(i, t)}
                textAlignVertical="top"
              />
            </Kart>
          ))}

          <TouchableOpacity style={[s.btnPrimary, { marginTop: 8 }]} onPress={tamamla} activeOpacity={0.85}>
            <Text style={s.btnYazi}>Mülakatı Tamamla ve Değerlendir</Text>
            <Text style={s.btnOk}>✓</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Ekran 7 — İlan Listesi
// ─────────────────────────────────────────────────────────────────────────────

export function IlanListesiEkrani({ navigation }) {
  const [ilanlar, setIlanlar] = useState([]);
  const [yukleme, setYukleme] = useState(true);
  const [acikIlanId, setAcikIlanId] = useState(null);

  const yukle = useCallback(async () => {
    try {
      setYukleme(true);
      const yanit = await fetch(`${API_URL}/ilan-listesi`);
      const veri = await yanit.json();
      setIlanlar(veri.ilanlar || []);
    } catch (err) {
    } finally {
      setYukleme(false);
    }
  }, []);

  useEffect(() => { yukle(); }, []);
  useEffect(() => {
    const unsub = navigation.addListener("focus", yukle);
    return unsub;
  }, [navigation, yukle]);

  const ilanSil = (id) => {
    Alert.alert("İlan Sil", "Bu ilanı silmek istediğine emin misin?", [
      { text: "İptal", style: "cancel" },
      {
        text: "Evet, Sil", onPress: async () => {
          try {
            await fetch(`${API_URL}/ilan-sil/${id}`, { method: "DELETE" });
            yukle();
          } catch (err) {
            Alert.alert("Hata", "İlan silinemedi.");
          }
        }
      },
    ]);
  };

  const durumDegistir = async (id, yeniDurum) => {
    try {
      await fetch(`${API_URL}/ilan-guncelle/${id}?durum=${yeniDurum}`, { method: "PUT" });
      yukle();
    } catch (err) {}
  };

  if (yukleme) return (
    <SafeAreaView style={[s.safeArea, { justifyContent: "center", alignItems: "center" }]}>
      <ActivityIndicator color={T.primary} size="large" />
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={s.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />
      <ScrollView style={s.container} contentContainerStyle={s.icerik} showsVerticalScrollIndicator={false}>

        {/* Başlık */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <Text style={s.ekranBaslik}>İş İlanları</Text>
          <TouchableOpacity onPress={yukle} style={{ padding: 6 }}>
            <Text style={{ color: T.primary, fontSize: 13 }}>↻ Yenile</Text>
          </TouchableOpacity>
        </View>
        <Text style={[s.ekranAltyazi, { marginBottom: 16 }]}>İlanlarınızı yönetin ve yeni ilan oluşturun</Text>

        <TouchableOpacity
          style={[s.btnPrimary, { marginTop: 0, marginBottom: 20 }]}
          onPress={() => navigation.navigate("IlanOlustur")}
          activeOpacity={0.85}
        >
          <Text style={s.btnYazi}>+ Yeni İlan Oluştur</Text>
        </TouchableOpacity>

        {ilanlar.length === 0 && (
          <View style={s.bosKutu}>
            <Text style={{ fontSize: 52, marginBottom: 14 }}>📋</Text>
            <Text style={s.bosBaslik}>Henüz ilan yok</Text>
            <Text style={s.bosAltyazi}>Yeni bir iş ilanı oluşturarak başlayın</Text>
          </View>
        )}

        {ilanlar.map((ilan) => (
          <Kart key={ilan.id} style={{ marginBottom: 14 }}>
            {/* İlan Başlığı + Durum */}
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
              <Text style={{ fontSize: 16, fontWeight: "800", color: T.text, flex: 1 }} numberOfLines={1}>
                {ilan.baslik}
              </Text>
              <View style={[s.ilanDurumBadge, { backgroundColor: ilan.durum === "acik" ? `${T.success}20` : `${T.danger}20` }]}>
                <Text style={{ fontSize: 11, fontWeight: "700", color: ilan.durum === "acik" ? T.success : T.danger }}>
                  {ilan.durum === "acik" ? "● Açık" : "● Kapalı"}
                </Text>
              </View>
            </View>

            {/* Pozisyon */}
            <Text style={{ fontSize: 13, color: T.primary, fontWeight: "600", marginBottom: 8 }}>
              {ilan.pozisyon}
            </Text>

            {/* Yetenekler Toggle */}
            {(ilan.yetenekler || []).length > 0 && (
              <>
                <TouchableOpacity
                  onPress={() => setAcikIlanId(acikIlanId === ilan.id ? null : ilan.id)}
                  style={{ flexDirection: "row", alignItems: "center", marginBottom: 6 }}
                  activeOpacity={0.7}
                >
                  <Text style={{ fontSize: 12, fontWeight: "700", color: T.primary }}>
                    Aranan Yetenekler ({ilan.yetenekler.length})
                  </Text>
                  <Text style={{ fontSize: 12, color: T.primary, marginLeft: 6 }}>
                    {acikIlanId === ilan.id ? "▲" : "▼"}
                  </Text>
                </TouchableOpacity>
                {acikIlanId === ilan.id && (
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
                    {ilan.yetenekler.map((y, i) => (
                      <View key={i} style={[s.chip, s.chipAktif]}>
                        <Text style={[s.chipYazi, s.chipYaziAktif]}>{y}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </>
            )}

            {/* Aksiyonlar */}
            <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
              <TouchableOpacity
                style={[s.ilanAksBtn, { flex: 1, backgroundColor: ilan.durum === "acik" ? `${T.warning}20` : `${T.success}20` }]}
                onPress={() => durumDegistir(ilan.id, ilan.durum === "acik" ? "kapali" : "acik")}
              >
                <Text style={{ fontSize: 12, fontWeight: "700", color: ilan.durum === "acik" ? T.warning : T.success }}>
                  {ilan.durum === "acik" ? "Kapat" : "Aç"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.ilanAksBtn, { flex: 1, backgroundColor: `${T.danger}15` }]}
                onPress={() => ilanSil(ilan.id)}
              >
                <Text style={{ fontSize: 12, fontWeight: "700", color: T.danger }}>Sil</Text>
              </TouchableOpacity>
            </View>
          </Kart>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Ekran 8 — İlan Oluştur
// ─────────────────────────────────────────────────────────────────────────────

export function IlanOlusturEkrani({ navigation }) {
  const [baslik,    setBaslik]    = useState("");
  const [aciklama,  setAciklama]  = useState("");
  const [pozisyon,  setPozisyon]  = useState("");
  const [sonTarih,  setSonTarih]  = useState("");
  const [yukleme,   setYukleme]   = useState(false);
  const [aiYukleme, setAiYukleme] = useState(false);
  const [cikarilan, setCikarilan] = useState(null); // { yetenekler, pozisyon_onerisi }

  const olustur = async () => {
  if (!baslik.trim() || !aciklama.trim()) {
    Alert.alert("Eksik", "Başlık ve açıklama zorunludur.");
    return;
  }
  if (!cikarilan) {
    Alert.alert("Eksik", "Devam etmeden önce 'AI ile Yetenek Çıkar' butonuna basın.");
    return;
  }
  setYukleme(true);
  try {
    console.log("Gönderilen yetenekler:", cikarilan?.yetenekler);
    const yanit = await fetch(`${API_URL}/ilan-olustur`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        baslik: baslik.trim(),
        aciklama: aciklama.trim(),
        pozisyon: pozisyon.trim() || (cikarilan?.pozisyon_onerisi || "Genel"),
        son_tarih: sonTarih.trim(),
        yetenekler: cikarilan?.yetenekler || [],
      }),
    });
    if (!yanit.ok) throw new Error("İlan oluşturulamadı.");
    Alert.alert("Başarılı", "İlan oluşturuldu.", [
      { text: "Tamam", onPress: () => navigation.goBack() }
    ]);
  } catch (err) {
    Alert.alert("Hata", err.message);
  } finally {
    setYukleme(false);
  }
};

  const yetenekCikar = async () => {
    if (!aciklama.trim()) {
      Alert.alert("Eksik", "Önce ilan açıklamasını yazın.");
      return;
    }
    setAiYukleme(true);
    setCikarilan(null);
    try {
      const yanit = await fetch(`${API_URL}/ilan-yetenekler`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ilan_metni: aciklama.trim() }),
      });
      const veri = await yanit.json();
      if (!yanit.ok) throw new Error(veri.detail || "Yetenek çıkarılamadı.");
      setCikarilan(veri);
      if (veri.pozisyon_onerisi && !pozisyon.trim()) {
        setPozisyon(veri.pozisyon_onerisi);
      }
    } catch (err) {
      Alert.alert("Hata", err.message);
    } finally {
      setAiYukleme(false);
    }
  };

  return (
    <SafeAreaView style={s.safeArea}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView style={s.container} contentContainerStyle={s.icerik} keyboardShouldPersistTaps="handled">
          <EkranHeader baslik="Yeni İlan" altyazi="İş ilanı oluşturun, AI yetenek analizi yapın" />

          {/* Başlık */}
          <Text style={s.inputLabel}>İlan Başlığı *</Text>
          <TextInput
            style={s.ilanInput}
            placeholder="Örn: Senior Yazılım Geliştirici"
            placeholderTextColor={T.textLight}
            value={baslik}
            onChangeText={setBaslik}
          />

          {/* Açıklama */}
          <Text style={s.inputLabel}>İlan Açıklaması *</Text>
          <TextInput
            style={[s.ilanInput, { minHeight: 140 }]}
            placeholder="Pozisyonun gereksinimlerini, aranan özellikleri ve iş tanımını detaylıca yazın..."
            placeholderTextColor={T.textLight}
            multiline
            numberOfLines={6}
            value={aciklama}
            onChangeText={setAciklama}
            textAlignVertical="top"
          />

          {/* AI Yetenek Çıkarma Butonu */}
          <TouchableOpacity
            style={[s.mulakatBtn, { marginTop: 8, marginBottom: 16 }]}
            onPress={yetenekCikar}
            disabled={aiYukleme}
            activeOpacity={0.85}
          >
            {aiYukleme ? (
              <ActivityIndicator size="small" color={T.primary} />
            ) : (
              <Text style={s.mulakatBtnYazi}>🤖  AI ile Yetenek Çıkar</Text>
            )}
          </TouchableOpacity>

          {/* AI Sonuçları */}
          {cikarilan && (
            <Kart style={{ marginBottom: 16, backgroundColor: T.primaryLight, borderColor: `${T.primary}40` }}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: T.primary, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>
                AI Yetenek Analizi
              </Text>
              {cikarilan.pozisyon_onerisi ? (
                <Text style={{ fontSize: 13, color: T.text, marginBottom: 8 }}>
                  Önerilen pozisyon: <Text style={{ fontWeight: "800", color: T.primary }}>{cikarilan.pozisyon_onerisi}</Text>
                </Text>
              ) : null}
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {(cikarilan.yetenekler || []).map((y, i) => (
                  <View key={i} style={[s.chip, s.chipAktif, { marginBottom: 0 }]}>
                    <Text style={[s.chipYazi, s.chipYaziAktif]}>{y}</Text>
                  </View>
                ))}
              </View>
            </Kart>
          )}

          {/* Pozisyon */}
          <Text style={s.inputLabel}>Pozisyon</Text>
          <TextInput
            style={s.ilanInput}
            placeholder="AI otomatik önerir veya kendiniz yazın"
            placeholderTextColor={T.textLight}
            value={pozisyon}
            onChangeText={setPozisyon}
          />

          {/* Son Tarih */}
          <Text style={s.inputLabel}>Son Başvuru Tarihi</Text>
          <TextInput
            style={s.ilanInput}
            placeholder="Örn: 30.06.2026"
            placeholderTextColor={T.textLight}
            value={sonTarih}
            onChangeText={setSonTarih}
          />

          {/* Oluştur Butonu */}
          {yukleme ? (
            <View style={s.yuklemeKutu}>
              <ActivityIndicator size="large" color={T.primary} />
              <Text style={s.yuklemeYazi}>İlan oluşturuluyor...</Text>
            </View>
          ) : (
            <TouchableOpacity style={[s.btnPrimary, { marginTop: 20 }]} onPress={olustur} activeOpacity={0.85}>
              <Text style={s.btnYazi}>İlan Oluştur</Text>
              <Text style={s.btnOk}>✓</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
// ─────────────────────────────────────────────────────────────────────────────
// Ekran 9 — Pipeline
// ─────────────────────────────────────────────────────────────────────────────

const ASAMALAR = ["Tarama", "Mülakat", "Teklif", "İşe Alındı", "Reddedildi"];
const ASAMA_RENK = {
  "Tarama":     "#4A90D9",
  "Mülakat":    "#F5A623",
  "Teklif":     "#7B68EE",
  "İşe Alındı": "#2D8B72",
  "Reddedildi": "#E05252",
};

const PIPELINE_KEY = "@pipeline_adaylar";

async function pipelineYukle() {
  try {
    const yanit = await fetch(`${API_URL}/pipeline-listesi`);
    const veri = await yanit.json();
    return veri.adaylar || [];
  } catch (e) { return []; }
}

async function pipelineEkle(aday) {
  try {
    const yanit = await fetch(`${API_URL}/pipeline-ekle`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...aday, asama: "Tarama", cvSkor: aday.skor, mulakatSkor: null }),
    });
    return await yanit.json();
  } catch (e) { return null; }
}

async function pipelineGuncelle(firebaseId, asama, mulakatSkor = null) {
  try {
    let url = `${API_URL}/pipeline-guncelle/${firebaseId}?asama=${encodeURIComponent(asama)}`;
    if (mulakatSkor !== null) url += `&mulakat_skor=${mulakatSkor}`;
    await fetch(url, { method: "PUT" });
  } catch (e) {}
}

async function pipelineSil(firebaseId) {
  try {
    await fetch(`${API_URL}/pipeline-sil/${firebaseId}`, { method: "DELETE" });
  } catch (e) {}
}

export function PipelineEkrani({ navigation }) {
  const [adaylar,  setAdaylar]  = useState([]);
  const [aktifAsama, setAktifAsama] = useState("Tarama");

  const yukle = useCallback(async () => {
    setAdaylar(await pipelineYukle());
  }, []);

  useEffect(() => {
    yukle();
    const unsub = navigation.addListener("focus", yukle);
    return unsub;
  }, [navigation, yukle]);

  const asamaDegistir = async (aday) => {
  Alert.alert("Aşama Değiştir", "Yeni aşamayı seçin:", [
    ...ASAMALAR.filter(a => a !== aday.asama).map(asama => ({
      text: asama,
      onPress: async () => {
        await pipelineGuncelle(aday.firebaseId, asama);
        yukle();
      }
    })),
    { text: "İptal", style: "cancel" }
  ]);
};

 const adaySil = async (firebaseId) => {
  Alert.alert("Adayı Kaldır", "Bu adayı pipeline'dan kaldırmak istiyor musun?", [
    { text: "İptal", style: "cancel" },
    {
      text: "Kaldır", style: "destructive", onPress: async () => {
        await pipelineSil(firebaseId);
        yukle();
      }
    }
  ]);
};

  const filtreliAdaylar = adaylar.filter(a => a.asama === aktifAsama);

  return (
    <SafeAreaView style={s.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />
      <View style={s.container}>
        {/* Başlık */}
        <View style={{ padding: 20, paddingBottom: 0 }}>
          <Text style={s.ekranBaslik}>Aday Pipeline</Text>
          <Text style={s.ekranAltyazi}>{adaylar.length} aday takip ediliyor</Text>
        </View>

        {/* Aşama Sekmeleri */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {ASAMALAR.map(asama => {
              const sayi = adaylar.filter(a => a.asama === asama).length;
              const aktif = aktifAsama === asama;
              const renk = ASAMA_RENK[asama];
              return (
                <TouchableOpacity
                  key={asama}
                  onPress={() => setAktifAsama(asama)}
                  style={{
                    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
                    backgroundColor: aktif ? renk : `${renk}20`,
                    borderWidth: 1.5, borderColor: renk,
                    flexDirection: "row", alignItems: "center", gap: 6,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: "700", color: aktif ? T.white : renk }}>{asama}</Text>
                  {sayi > 0 && (
                    <View style={{ backgroundColor: aktif ? "rgba(255,255,255,0.3)" : renk, borderRadius: 10, paddingHorizontal: 6, paddingVertical: 1 }}>
                      <Text style={{ fontSize: 11, fontWeight: "800", color: T.white }}>{sayi}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        {/* Aday Listesi */}
        <FlatList
          data={filtreliAdaylar}
          keyExtractor={item => item.id}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={s.bosKutu}>
              <Text style={{ fontSize: 40, marginBottom: 12 }}>👤</Text>
              <Text style={s.bosBaslik}>Bu aşamada aday yok</Text>
              <Text style={s.bosAltyazi}>Yıldızlı adayları buraya ekleyebilirsiniz</Text>
            </View>
          }
          renderItem={({ item }) => {
            const renk = ASAMA_RENK[item.asama] || T.primary;
            return (
              <Kart style={{ marginBottom: 12 }}>
                <TouchableOpacity onPress={() => navigation.navigate("AdayDetay", { aday: item })} activeOpacity={0.8}>
                  <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 10 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.satirIsim}>{item.isim}</Text>
                      <Text style={{ fontSize: 12, color: T.primary, fontWeight: "600", marginTop: 2 }}>{item.pozisyon}</Text>
                    </View>
                    <View style={{ alignItems: "center", gap: 4 }}>
                      <SkorDaire skor={item.cvSkor || 0} boyut={44} />
                      {item.mulakatSkor != null && (
                        <Text style={{ fontSize: 10, color: T.textSub }}>Mülakat: {item.mulakatSkor}</Text>
                      )}
                    </View>
                  </View>

                  <View style={[s.etiketBant, { backgroundColor: `${renk}18` }]}>
                    <View style={[s.etiketNokta, { backgroundColor: renk }]} />
                    <Text style={[s.etiketYazi, { color: renk }]}>{item.asama}</Text>
                  </View>
                </TouchableOpacity>

                {/* Aşama Değiştir */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    {ASAMALAR.filter(a => a !== item.asama).map(asama => (
  <TouchableOpacity
    key={asama}
    onPress={() => pipelineGuncelle(item.firebaseId, asama).then(yukle)}
    style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: `${ASAMA_RENK[asama]}20`, borderWidth: 1, borderColor: ASAMA_RENK[asama] }}
  >
    <Text style={{ fontSize: 11, fontWeight: "700", color: ASAMA_RENK[asama] }}>→ {asama}</Text>
  </TouchableOpacity>
))}
<TouchableOpacity
  onPress={() => adaySil(item.firebaseId)}
  style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8, backgroundColor: `${T.danger}15` }}
>
  <Text style={{ fontSize: 11, fontWeight: "700", color: T.danger }}>Kaldır</Text>
</TouchableOpacity>
                  </View>
                </ScrollView>
              </Kart>
            );
          }}
        />
      </View>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Ekran 10 — Aday Detay
// ─────────────────────────────────────────────────────────────────────────────

export function AdayDetayEkrani({ route, navigation }) {
  const { aday } = route.params;
  const renk = ASAMA_RENK[aday.asama] || T.primary;

  return (
    <SafeAreaView style={s.safeArea}>
      <ScrollView style={s.container} contentContainerStyle={s.icerik} showsVerticalScrollIndicator={false}>
        {/* Başlık Kartı */}
        <Kart style={{ marginBottom: 16, backgroundColor: T.primaryLight, borderColor: `${T.primary}40` }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={s.adayAvatar}>
              <Text style={{ fontSize: 22 }}>👤</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.adayIsim}>{aday.isim}</Text>
              <Text style={s.adayPozisyon}>{aday.pozisyon}</Text>
              <Text style={{ fontSize: 11, color: T.textLight, marginTop: 2 }}>Eklenme: {aday.tarih}</Text>
            </View>
          </View>
          <View style={[s.etiketBant, { backgroundColor: `${renk}18`, marginTop: 12 }]}>
            <View style={[s.etiketNokta, { backgroundColor: renk }]} />
            <Text style={[s.etiketYazi, { color: renk }]}>{aday.asama}</Text>
          </View>
        </Kart>

        {/* Skorlar */}
        <View style={{ flexDirection: "row", gap: 12, marginBottom: 16 }}>
          <Kart style={{ flex: 1, alignItems: "center", paddingVertical: 20 }}>
            <SkorDaire skor={aday.cvSkor || 0} boyut={60} />
            <Text style={{ fontSize: 12, color: T.textSub, marginTop: 8, fontWeight: "600" }}>CV Skoru</Text>
          </Kart>
          <Kart style={{ flex: 1, alignItems: "center", paddingVertical: 20 }}>
            <SkorDaire skor={aday.mulakatSkor || 0} boyut={60} />
            <Text style={{ fontSize: 12, color: T.textSub, marginTop: 8, fontWeight: "600" }}>Mülakat Skoru</Text>
          </Kart>
        </View>

        {/* Eşleşen Yetenekler */}
        {(aday.eslesen_yetenekler || []).length > 0 && (
          <Kart style={{ marginBottom: 16 }}>
            <Text style={s.secilenBaslik}>✓ Eşleşen Yetenekler</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
              {aday.eslesen_yetenekler.map((y, i) => (
                <View key={i} style={[s.chip, s.chipAktif]}>
                  <Text style={[s.chipYazi, s.chipYaziAktif]}>{y}</Text>
                </View>
              ))}
            </View>
          </Kart>
        )}

        {/* Eksik Yetenekler */}
        {(aday.eksik_yetenekler || []).length > 0 && (
          <Kart style={{ marginBottom: 16 }}>
            <Text style={[s.secilenBaslik, { color: T.danger }]}>✗ Eksik Yetenekler</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
              {aday.eksik_yetenekler.map((y, i) => (
                <View key={i} style={[s.chip, { borderColor: T.danger }]}>
                  <Text style={[s.chipYazi, { color: T.danger }]}>{y}</Text>
                </View>
              ))}
            </View>
          </Kart>
        )}

        {/* Genel Yorum */}
        {aday.guclu_yonler ? (
          <Kart style={{ marginBottom: 16 }}>
            <Text style={s.secilenBaslik}>📝 Değerlendirme</Text>
            <Text style={{ fontSize: 13, color: T.textSub, lineHeight: 20, marginTop: 8 }}>{aday.guclu_yonler}</Text>
          </Kart>
        ) : null}

        {/* Mülakat Butonu */}
        <TouchableOpacity
          style={[s.btnPrimary, { marginTop: 8 }]}
          onPress={() => navigation.navigate("Mulakat", {
            aday, pozisyon: aday.pozisyon, yetenekler: aday.eslesen_yetenekler || []
          })}
          activeOpacity={0.85}
        >
          <Text style={s.btnYazi}>🎯 Mülakat Başlat</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Ekran 11 — İstatistik Dashboard
// ─────────────────────────────────────────────────────────────────────────────

export function IstatistikEkrani({ navigation }) {
  const [pipeline,    setPipeline]    = useState([]);
  const [yildizlilar, setYildizlilar] = useState([]);
  const [yukleme,     setYukleme]     = useState(true);

  const yukle = useCallback(async () => {
    setYukleme(true);
    try {
      const [p, y] = await Promise.all([pipelineYukle(), yildizlilariYukle()]);
      setPipeline(p);
      setYildizlilar(y);
    } finally {
      setYukleme(false);
    }
  }, []);

  useEffect(() => { yukle(); }, []);

  useEffect(() => {
    const unsub = navigation.addListener("focus", yukle);
    return unsub;
  }, [navigation, yukle]);

  if (yukleme) return (
    <SafeAreaView style={[s.safeArea, { justifyContent: "center", alignItems: "center" }]}>
      <ActivityIndicator color={T.primary} size="large" />
    </SafeAreaView>
  );
  // Hesaplamalar
  const toplamAday     = yildizlilar.length;
  const pipelineAday   = pipeline.length;
  const ortCvSkor      = toplamAday > 0
    ? Math.round(yildizlilar.reduce((a, b) => a + (b.skor || 0), 0) / toplamAday) : 0;
  const mulakatYapilan = pipeline.filter(a => a.mulakatSkor != null).length;
  const ortMulakatSkor = mulakatYapilan > 0
    ? Math.round(pipeline.filter(a => a.mulakatSkor != null).reduce((a, b) => a + b.mulakatSkor, 0) / mulakatYapilan) : 0;
  const isAlindi       = pipeline.filter(a => a.asama === "İşe Alındı").length;
  const donusumOrani   = pipelineAday > 0 ? Math.round((isAlindi / pipelineAday) * 100) : 0;

  // Pozisyon dağılımı
  const pozDagilim = {};
  yildizlilar.forEach(a => {
    const poz = a.pozisyon || "Diğer";
    if (!pozDagilim[poz]) pozDagilim[poz] = { sayi: 0, toplamSkor: 0 };
    pozDagilim[poz].sayi++;
    pozDagilim[poz].toplamSkor += a.skor || 0;
  });

  // Pipeline aşama dağılımı
  const asamaDagilim = {};
  ASAMALAR.forEach(a => { asamaDagilim[a] = pipeline.filter(p => p.asama === a).length; });

  const maxBar = Math.max(...Object.values(asamaDagilim), 1);

  return (
    <SafeAreaView style={s.safeArea}>
      <ScrollView style={s.container} contentContainerStyle={s.icerik} showsVerticalScrollIndicator={false}>
       <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
  <Text style={s.ekranBaslik}>İstatistikler</Text>
  <TouchableOpacity onPress={yukle} style={{ padding: 6 }}>
    <Text style={{ color: T.primary, fontSize: 13 }}>↻ Yenile</Text>
  </TouchableOpacity>
</View>
<Text style={[s.ekranAltyazi, { marginBottom: 20 }]}>İşe alım sürecinizin genel görünümü</Text>

        {/* Özet Kartlar */}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 20 }}>
          {[
            { label: "Yıldızlı Aday",   deger: toplamAday,     renk: T.primary,  icon: "⭐" },
            { label: "Pipeline'da",      deger: pipelineAday,   renk: "#4A90D9",  icon: "◉" },
            { label: "Ort. CV Skoru",    deger: ortCvSkor,      renk: T.warning,  icon: "📄" },
            { label: "İşe Alındı",       deger: isAlindi,       renk: T.success,  icon: "✅" },
            { label: "Mülakat Yapılan",  deger: mulakatYapilan, renk: "#7B68EE",  icon: "🎯" },
            { label: "Dönüşüm Oranı",   deger: `%${donusumOrani}`, renk: T.danger, icon: "📊" },
          ].map((item, i) => (
            <View key={i} style={{
              width: "47%", backgroundColor: T.white, borderRadius: 16, padding: 16,
              borderWidth: 1, borderColor: T.border, alignItems: "center",
              shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
            }}>
              <Text style={{ fontSize: 28, marginBottom: 6 }}>{item.icon}</Text>
              <Text style={{ fontSize: 26, fontWeight: "800", color: item.renk }}>{item.deger}</Text>
              <Text style={{ fontSize: 11, color: T.textSub, marginTop: 4, textAlign: "center" }}>{item.label}</Text>
            </View>
          ))}
        </View>

        {/* Pipeline Aşama Bar Chart */}
        <Kart style={{ marginBottom: 16 }}>
          <Text style={[s.secilenBaslik, { marginBottom: 16 }]}>Pipeline Aşama Dağılımı</Text>
          {ASAMALAR.map(asama => {
            const sayi = asamaDagilim[asama] || 0;
            const genislik = maxBar > 0 ? (sayi / maxBar) * 100 : 0;
            const renk = ASAMA_RENK[asama];
            return (
              <View key={asama} style={{ marginBottom: 12 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 4 }}>
                  <Text style={{ fontSize: 12, fontWeight: "600", color: T.text }}>{asama}</Text>
                  <Text style={{ fontSize: 12, fontWeight: "800", color: renk }}>{sayi} kişi</Text>
                </View>
                <View style={{ height: 10, backgroundColor: `${renk}20`, borderRadius: 5 }}>
                  <View style={{ height: 10, width: `${genislik}%`, backgroundColor: renk, borderRadius: 5 }} />
                </View>
              </View>
            );
          })}
        </Kart>

        {/* Pozisyon Bazında Dağılım */}
        {Object.keys(pozDagilim).length > 0 && (
          <Kart style={{ marginBottom: 16 }}>
            <Text style={[s.secilenBaslik, { marginBottom: 16 }]}>Pozisyon Bazında Adaylar</Text>
            {Object.entries(pozDagilim).map(([poz, data]) => {
              const ort = Math.round(data.toplamSkor / data.sayi);
              const genislik = (data.sayi / toplamAday) * 100;
              return (
                <View key={poz} style={{ marginBottom: 14 }}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 4 }}>
                    <Text style={{ fontSize: 12, fontWeight: "600", color: T.text, flex: 1 }} numberOfLines={1}>{poz}</Text>
                    <Text style={{ fontSize: 12, color: T.textSub, marginLeft: 8 }}>
                      {data.sayi} aday · Ort. {ort}
                    </Text>
                  </View>
                  <View style={{ height: 10, backgroundColor: `${T.primary}20`, borderRadius: 5 }}>
                    <View style={{ height: 10, width: `${genislik}%`, backgroundColor: T.primary, borderRadius: 5 }} />
                  </View>
                </View>
              );
            })}
          </Kart>
        )}

        {/* Mülakat Skoru Özeti */}
        {mulakatYapilan > 0 && (
          <Kart style={{ marginBottom: 16 }}>
            <Text style={[s.secilenBaslik, { marginBottom: 12 }]}>Mülakat Özeti</Text>
            <View style={{ flexDirection: "row", justifyContent: "space-around" }}>
              <View style={{ alignItems: "center" }}>
                <Text style={{ fontSize: 32, fontWeight: "800", color: "#7B68EE" }}>{ortMulakatSkor}</Text>
                <Text style={{ fontSize: 11, color: T.textSub, marginTop: 4 }}>Ort. Mülakat Skoru</Text>
              </View>
              <View style={{ width: 1, backgroundColor: T.border }} />
              <View style={{ alignItems: "center" }}>
                <Text style={{ fontSize: 32, fontWeight: "800", color: T.primary }}>{mulakatYapilan}</Text>
                <Text style={{ fontSize: 11, color: T.textSub, marginTop: 4 }}>Tamamlanan Mülakat</Text>
              </View>
            </View>
          </Kart>
        )}

        {toplamAday === 0 && pipelineAday === 0 && (
          <View style={s.bosKutu}>
            <Text style={{ fontSize: 52, marginBottom: 14 }}>📊</Text>
            <Text style={s.bosBaslik}>Henüz veri yok</Text>
            <Text style={s.bosAltyazi}>CV değerlendirip adayları yıldızladıkça istatistikler burada görünecek</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Stiller
// ─────────────────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  safeArea:  { flex: 1, backgroundColor: T.bg },
  container: { flex: 1, backgroundColor: T.bg },
  icerik:    { padding: 20, paddingBottom: 40 },
   
  // İlan ekranları
  inputLabel:    { fontSize: 12, fontWeight: "700", color: T.text, marginBottom: 6, marginTop: 12, textTransform: "uppercase", letterSpacing: 0.5 },
  ilanInput:     { borderWidth: 1.5, borderColor: T.border, borderRadius: 12, padding: 14, fontSize: 14, color: T.text, backgroundColor: T.white, lineHeight: 20 },
  ilanDurumBadge:{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  ilanAksBtn:    { padding: 10, borderRadius: 10, alignItems: "center" },
  ekranHeader:  { marginBottom: 24 },
  ekranBaslik:  { fontSize: 26, fontWeight: "800", color: T.text, letterSpacing: -0.5 },
  ekranAltyazi: { fontSize: 13, color: T.textSub, marginTop: 4, lineHeight: 19 },

  kart: {
    backgroundColor: T.card, borderRadius: 16, padding: 16,
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
    borderWidth: 1, borderColor: T.border,
  },

  pozKart:          { flexDirection: "row", alignItems: "center", backgroundColor: T.card, borderRadius: 16, padding: 16, marginBottom: 10, borderWidth: 1.5, borderColor: T.border, shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 2 },
  pozKartAktif:     { borderColor: T.primary, backgroundColor: T.primaryLight },
  pozIkonKutu:      { width: 46, height: 46, borderRadius: 12, backgroundColor: T.bg, alignItems: "center", justifyContent: "center" },
  pozIkonKutuAktif: { backgroundColor: `${T.primary}20` },
  pozLabel:         { fontSize: 15, fontWeight: "700", color: T.text },
  pozLabelAktif:    { color: T.primary },
  pozIng:           { fontSize: 12, color: T.textSub, marginTop: 2 },
  checkKutu:        { width: 26, height: 26, borderRadius: 13, backgroundColor: T.primary, alignItems: "center", justifyContent: "center" },
  checkIkon:        { color: T.white, fontSize: 13, fontWeight: "800" },

  chipKutu:      { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 18 },
  chip:          { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: T.border, backgroundColor: T.card },
  chipAktif:     { borderColor: T.primary, backgroundColor: T.primaryLight },
  chipYazi:      { fontSize: 13, color: T.textSub, fontWeight: "500" },
  chipYaziAktif: { color: T.primary, fontWeight: "700" },

  secilenKart:   { marginBottom: 18 },
  secilenBaslik: { fontSize: 12, color: T.primary, fontWeight: "700", marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 },
  secilenYazi:   { fontSize: 13, color: T.text, lineHeight: 20 },

  yukleAlani:    { borderWidth: 2, borderStyle: "dashed", borderColor: `${T.primary}50`, borderRadius: 18, padding: 36, alignItems: "center", backgroundColor: T.primaryLight, marginBottom: 20 },
  yukleIkonKutu: { width: 72, height: 72, borderRadius: 36, backgroundColor: T.white, alignItems: "center", justifyContent: "center", marginBottom: 12, shadowColor: T.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 8, elevation: 4 },
  yukleBaslik:   { fontSize: 16, fontWeight: "700", color: T.primary, marginBottom: 4 },
  yukleAltyazi:  { fontSize: 12, color: T.textSub },
  bolumBaslik:   { fontSize: 13, fontWeight: "700", color: T.text, marginBottom: 10, textTransform: "uppercase", letterSpacing: 0.5 },
  dosyaIkonKutu: { width: 40, height: 40, borderRadius: 10, backgroundColor: T.primaryLight, alignItems: "center", justifyContent: "center" },
  dosyaIsim:     { fontSize: 13, fontWeight: "600", color: T.text },
  dosyaBoyut:    { fontSize: 11, color: T.textSub, marginTop: 2 },
  silBtn:        { padding: 8 },
  silBtnYazi:    { color: T.textLight, fontSize: 16 },
  yuklemeKutu:   { alignItems: "center", padding: 36 },
  yuklemeYazi:   { color: T.textSub, fontSize: 14, marginTop: 14 },

  satirUst:      { flexDirection: "row", alignItems: "center" },
  satirSira:     { fontSize: 18, minWidth: 28 },
  satirIsim:     { fontSize: 14, fontWeight: "700", color: T.text },
  satirPdfIpucu: { fontSize: 11, color: T.primary, marginTop: 2 },
  etiketBant:    { flexDirection: "row", alignItems: "center", marginTop: 12, padding: 8, borderRadius: 8, gap: 6 },
  etiketNokta:   { width: 7, height: 7, borderRadius: 4 },
  etiketYazi:    { fontSize: 12, fontWeight: "600" },
  yildizBtn:     { padding: 8, marginLeft: 8 },

  mulakatBtn:     { marginTop: 12, padding: 12, borderRadius: 10, backgroundColor: T.primaryLight, alignItems: "center", borderWidth: 1, borderColor: `${T.primary}40` },
  mulakatBtnYazi: { color: T.primary, fontWeight: "700", fontSize: 14 },

  skorDaire: { borderWidth: 2.5, alignItems: "center", justifyContent: "center" },
  skorSayi:  { fontWeight: "800", lineHeight: 22 },
  skorAlt:   { fontSize: 9, fontWeight: "600", marginTop: -2 },

  detayPanel:       { marginBottom: 10, padding: 16, backgroundColor: T.white, borderRadius: 14, borderLeftWidth: 4, shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 2 },
  detayAcik:        { fontSize: 13, color: T.textSub, lineHeight: 19, marginBottom: 14 },
  yetenekSatir:     { flexDirection: "row", gap: 12 },
  yetenekAyrac:     { width: 1, backgroundColor: T.border },
  yetenekBaslik:    { fontSize: 11, fontWeight: "700", color: T.success, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 },
  yetenekSatirItem: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 5 },
  yetenekNokta:     { width: 6, height: 6, borderRadius: 3 },
  yetenekYazi:      { fontSize: 12 },

  sonucHeader: { padding: 20, paddingBottom: 12, flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: T.white, borderBottomWidth: 1, borderBottomColor: T.border },
  ozetKutular: { flexDirection: "row", backgroundColor: T.bg, borderRadius: 12, overflow: "hidden", borderWidth: 1, borderColor: T.border },
  ozetKutu:    { paddingHorizontal: 14, paddingVertical: 8, alignItems: "center" },
  ozetSayi:    { fontSize: 20, fontWeight: "800", color: T.text },
  ozetEtiket:  { fontSize: 10, color: T.textSub, marginTop: 2 },
  sonucAlt:    { padding: 16, backgroundColor: T.white, borderTopWidth: 1, borderTopColor: T.border },

  butonSatir:     { flexDirection: "row", gap: 10, marginTop: 24, alignItems: "center" },
  btnPrimary:     { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, padding: 16, borderRadius: 14, backgroundColor: T.primary, marginTop: 24, shadowColor: T.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  btnDevre:       { backgroundColor: T.border, shadowOpacity: 0 },
  btnYazi:        { color: T.white, fontWeight: "800", fontSize: 15 },
  btnOk:          { color: T.white, fontSize: 18, fontWeight: "800" },
  btnIkincil:     { padding: 16, borderRadius: 14, backgroundColor: T.white, borderWidth: 1.5, borderColor: T.border, alignItems: "center", justifyContent: "center" },
  btnIkincilYazi: { color: T.textSub, fontWeight: "600", fontSize: 14 },

  filtreBar:       { flexDirection: "row", gap: 8, marginBottom: 18 },
  filtreBtn:       { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: T.border, backgroundColor: T.white },
  filtreBtnAktif:  { borderColor: T.primary, backgroundColor: T.primaryLight },
  filtreYazi:      { fontSize: 13, color: T.textSub, fontWeight: "500" },
  filtreYaziAktif: { color: T.primary, fontWeight: "700" },
  bosKutu:         { alignItems: "center", paddingVertical: 60 },
  bosBaslik:       { fontSize: 16, fontWeight: "700", color: T.textSub, marginBottom: 8 },
  bosAltyazi:      { fontSize: 13, color: T.textLight, textAlign: "center", lineHeight: 19, paddingHorizontal: 20 },
  grupBaslik:      { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  grupYazi:        { fontSize: 14, fontWeight: "700", color: T.text, flex: 1 },
  grupSayac:       { backgroundColor: T.primaryLight, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3 },
  grupSayacYazi:   { fontSize: 12, fontWeight: "700", color: T.primary },

  modalArka:      { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", alignItems: "center", padding: 30 },
  silModal:       { backgroundColor: T.white, borderRadius: 20, padding: 24, width: "100%" },
  silModalBaslik: { fontSize: 18, fontWeight: "800", color: T.text, marginBottom: 8 },
  silModalYazi:   { fontSize: 14, color: T.textSub, lineHeight: 20 },
  silEvet:        { flex: 1, padding: 14, backgroundColor: T.danger, borderRadius: 12, alignItems: "center" },
  silIptal:       { flex: 1, padding: 14, backgroundColor: T.bg, borderRadius: 12, alignItems: "center", borderWidth: 1, borderColor: T.border },

  // Mülakat Ekranı
  adayKart:     { marginBottom: 20, backgroundColor: T.primaryLight, borderColor: `${T.primary}40` },
  adayAvatar:   { width: 48, height: 48, borderRadius: 24, backgroundColor: T.white, alignItems: "center", justifyContent: "center", shadowColor: T.primary, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  adayIsim:     { fontSize: 16, fontWeight: "800", color: T.text },
  adayPozisyon: { fontSize: 12, color: T.primary, marginTop: 2, fontWeight: "600" },

  soruNoKutu:       { width: 28, height: 28, borderRadius: 14, backgroundColor: T.primaryLight, borderWidth: 1.5, borderColor: T.primary, alignItems: "center", justifyContent: "center", marginBottom: 10 },
  soruNoCevaplandi: { backgroundColor: T.primary, borderColor: T.primary },
  soruNo:           { fontSize: 13, fontWeight: "800", color: T.primary },
  soruMetin:        { fontSize: 14, fontWeight: "600", color: T.text, lineHeight: 21, marginBottom: 12 },

  cevapInput: { borderWidth: 1.5, borderColor: T.border, borderRadius: 12, padding: 12, fontSize: 14, color: T.text, minHeight: 100, backgroundColor: T.bg, lineHeight: 20 },

  cevapGoster: { marginTop: 12, padding: 12, backgroundColor: T.bg, borderRadius: 10 },
  cevapBaslik: { fontSize: 11, fontWeight: "700", color: T.primary, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 },
  cevapMetin:  { fontSize: 14, color: T.text, lineHeight: 20 },

  puanKutu:  { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  puanYazi:  { fontSize: 13, fontWeight: "800" },
});
