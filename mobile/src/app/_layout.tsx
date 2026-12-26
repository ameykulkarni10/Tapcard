import React, { useEffect, useState } from 'react';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import { ArchivoBlack_400Regular } from '@expo-google-fonts/archivo-black/400Regular';
import { DMSerifDisplay_400Regular } from '@expo-google-fonts/dm-serif-display/400Regular';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DrawerHost } from '../ui/Drawer';
import { ToastHost } from '../ui/kit';
import { useColors } from '../ui/theme';
import { AnimatedSplash } from '../ui/Splash';
import { useApp } from '../lib/store';
import { hasProfile } from '../lib/core';
import { CardViewer, readHashCard } from '../ui/Viewer';

const SHARED = readHashCard();   // on the web: someone opened a card link

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Root(){
  const [loaded] = useFonts({Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold, ArchivoBlack_400Regular, DMSerifDisplay_400Regular});
  const c = useColors();
  const [intro, setIntro] = useState(true);
  useEffect(() => { if(loaded) SplashScreen.hideAsync().catch(() => {}); }, [loaded]);
  useEffect(() => {
    if(!loaded || SHARED) return;
    const s = useApp.getState();
    if(!s.prefs.onboarded && !hasProfile(s.cards[0]) && !s.contacts.length) setTimeout(() => router.replace('/welcome'), 0);
  }, [loaded]);
  if(!loaded) return null;
  if(SHARED) return <SafeAreaProvider><StatusBar style="auto" /><CardViewer p={SHARED} /></SafeAreaProvider>;
  // On a computer the web app shows as a phone-width column, like the app
  const wide = Platform.OS === 'web';
  return <GestureHandlerRootView style={{flex: 1, backgroundColor: wide ? (c.isDark ? '#050505' : '#e4e2dd') : c.bg}}>
   <View style={wide ? {flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center', backgroundColor: c.bg, overflow: 'hidden'} : {flex: 1}}>
    <SafeAreaProvider>
      <ToastHost>
        <DrawerHost>
          <StatusBar style={c.isDark ? 'light' : 'dark'} />
          <Stack screenOptions={{headerShown: false, animation: 'fade_from_bottom', contentStyle: {backgroundColor: c.bg}}}>
            <Stack.Screen name="badges" options={{animation: 'slide_from_bottom'}} />
            <Stack.Screen name="lead/[id]" options={{animation: 'slide_from_right'}} />
            <Stack.Screen name="welcome" options={{animation: 'fade'}} />
            <Stack.Screen name="meeting" options={{animation: 'slide_from_bottom'}} />
          </Stack>
          {intro && <AnimatedSplash onDone={() => setIntro(false)} />}
        </DrawerHost>
      </ToastHost>
    </SafeAreaProvider>
   </View>
  </GestureHandlerRootView>;
}
