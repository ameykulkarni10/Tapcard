import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { Inter_800ExtraBold } from '@expo-google-fonts/inter/800ExtraBold';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DrawerHost } from '../ui/Drawer';
import { ToastHost } from '../ui/kit';
import { useColors } from '../ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Root(){
  const [loaded] = useFonts({Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Inter_800ExtraBold});
  const c = useColors();
  useEffect(() => { if(loaded) SplashScreen.hideAsync().catch(() => {}); }, [loaded]);
  if(!loaded) return null;
  return <GestureHandlerRootView style={{flex: 1, backgroundColor: c.bg}}>
    <SafeAreaProvider>
      <ToastHost>
        <DrawerHost>
          <StatusBar style={c.isDark ? 'light' : 'dark'} />
          <Stack screenOptions={{headerShown: false, animation: 'fade_from_bottom', contentStyle: {backgroundColor: c.bg}}}>
            <Stack.Screen name="badges" options={{animation: 'slide_from_bottom'}} />
            <Stack.Screen name="lead/[id]" options={{animation: 'slide_from_right'}} />
          </Stack>
        </DrawerHost>
      </ToastHost>
    </SafeAreaProvider>
  </GestureHandlerRootView>;
}
