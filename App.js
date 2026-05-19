// App.js — CV Değerlendirme Sistemi
import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Text } from "react-native";
import { API_URL } from "./config";

import { PozisyonEkrani, YetenekEkrani, YuklemeEkrani, SonucEkrani,
         YildizliEkran, MulakatEkrani, IlanListesiEkrani, IlanOlusturEkrani,
         PipelineEkrani, AdayDetayEkrani, IstatistikEkrani } from "./screens";

function IstatistikStack() {
  return (
    <Stack.Navigator screenOptions={stackOpts}>
      <Stack.Screen name="IstatistikSayfa" component={IstatistikEkrani} options={{ title: "İstatistikler" }} />
    </Stack.Navigator>
  );
}
const Stack = createStackNavigator();
const Tab   = createBottomTabNavigator();

const stackOpts = {
  headerStyle:      { backgroundColor: "#FFFFFF", elevation: 0, shadowOpacity: 0, borderBottomWidth: 1, borderBottomColor: "#E0EDE9" },
  headerTintColor:  "#2D8B72",
  headerTitleStyle: { fontWeight: "800", fontSize: 17, color: "#1A2E28" },
  cardStyle:        { backgroundColor: "#F7FAF9" },
};

function DegerlendirmeStack() {
  return (
    <Stack.Navigator screenOptions={stackOpts}>
      <Stack.Screen name="Pozisyon"   component={PozisyonEkrani} options={{ title: "Pozisyon Seç" }} />
      <Stack.Screen name="Yetenekler" component={YetenekEkrani}  options={{ title: "Kriterler" }} />
      <Stack.Screen name="CVYukle"    component={YuklemeEkrani}  options={{ title: "CV Yükle" }} />
      <Stack.Screen name="Sonuclar"   component={SonucEkrani}    options={{ title: "Sonuçlar" }} />
    </Stack.Navigator>
  );
}

function YildizliStack() {
  return (
    <Stack.Navigator screenOptions={stackOpts}>
      <Stack.Screen name="YildizliListe" component={YildizliEkran}   options={{ title: "Yıldızlı Adaylar" }} />
      <Stack.Screen name="Mulakat"       component={MulakatEkrani}   options={{ title: "Teknik Mülakat" }} />
      <Stack.Screen name="AdayDetay"     component={AdayDetayEkrani} options={{ title: "Aday Detayı" }} />
    </Stack.Navigator>
  );
}
function PipelineStack() {
  return (
    <Stack.Navigator screenOptions={stackOpts}>
      <Stack.Screen name="PipelineListe" component={PipelineEkrani}  options={{ title: "Aday Pipeline" }} />
      <Stack.Screen name="AdayDetay"     component={AdayDetayEkrani} options={{ title: "Aday Detayı" }} />
      <Stack.Screen name="Mulakat"       component={MulakatEkrani}   options={{ title: "Teknik Mülakat" }} />
    </Stack.Navigator>
  );
}

function IlanStack() {
  return (
    <Stack.Navigator screenOptions={stackOpts}>
      <Stack.Screen name="IlanListe"   component={IlanListesiEkrani} options={{ title: "İş İlanları" }} />
      <Stack.Screen name="IlanOlustur" component={IlanOlusturEkrani} options={{ title: "Yeni İlan" }} />
      <Stack.Screen name="Istatistik"  component={IstatistikEkrani} options={{ title: "İstatistikler" }} />
    </Stack.Navigator>
  );
}


export default function App() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarStyle: {
            backgroundColor: "#FFFFFF",
            borderTopColor: "#E0EDE9",
            borderTopWidth: 1,
            paddingBottom: 6,
            paddingTop: 6,
            height: 60,
          },
          tabBarActiveTintColor:   "#2D8B72",
          tabBarInactiveTintColor: "#A0B8B2",
          tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
          tabBarIcon: ({ color, focused }) => {
            const icons = { "Degerlendirme": "◈", "Yildizlilar": "◇", "Ilanlar": "▣", "Pipeline": "◉", "Istatistik": "◎" };
            return (
              <Text style={{ fontSize: focused ? 20 : 17, color }}>
                {icons[route.name]}
              </Text>
            );
          },
        })}
      >
        <Tab.Screen name="Ilanlar"       component={IlanStack}          options={{ title: "İlanlar" }} />
        <Tab.Screen name="Degerlendirme" component={DegerlendirmeStack} options={{ title: "Değerlendirme" }} />
        <Tab.Screen name="Yildizlilar"   component={YildizliStack}      options={{ title: "Yıldızlılar" }} />
        <Tab.Screen name="Pipeline" component={PipelineStack} options={{ title: "Pipeline" }} />
        <Tab.Screen name="Istatistik" component={IstatistikStack} options={{ title: "İstatistik" }} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}