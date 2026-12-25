// Launch animation: the mark pops in, ripples spread from the tap dot, the wordmark rises, then it fades into the app.
import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { Logo } from './Logo';
import { F, OR } from './theme';

export function AnimatedSplash({ onDone }: { onDone: () => void }){
  const pop = useRef(new Animated.Value(0)).current, rip = useRef(new Animated.Value(0)).current, word = useRef(new Animated.Value(0)).current, out = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.spring(pop, {toValue: 1, useNativeDriver: true, friction: 6, tension: 60}),
      Animated.parallel([
        Animated.timing(rip, {toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true}),
        Animated.timing(word, {toValue: 1, duration: 500, delay: 120, easing: Easing.out(Easing.cubic), useNativeDriver: true}),
      ]),
      Animated.delay(250),
      Animated.timing(out, {toValue: 0, duration: 320, useNativeDriver: true}),
    ]).start(onDone);
  }, []);
  const ring = (d: number) => ({opacity: rip.interpolate({inputRange: [0, .2, 1], outputRange: [0, .7 - d * .2, 0]}), transform: [{scale: rip.interpolate({inputRange: [0, 1], outputRange: [.6, 2.2 + d]})}]});
  return <Animated.View style={[StyleSheet.absoluteFill, s.wrap, {opacity: out}]} pointerEvents="none">
    <View style={s.center}>
      <Animated.View style={[s.ring, ring(0)]} /><Animated.View style={[s.ring, ring(.6)]} />
      <Animated.View style={{transform: [{scale: pop.interpolate({inputRange: [0, 1], outputRange: [.4, 1]})}], opacity: pop}}><Logo size={120} /></Animated.View>
    </View>
    <Animated.View style={{marginTop: 28, opacity: word, transform: [{translateY: word.interpolate({inputRange: [0, 1], outputRange: [16, 0]})}]}}>
      <Text style={s.wm}>tapp<Text style={{color: OR}}>io</Text></Text>
      <Text style={s.tag}>Your card, one tap away</Text>
    </Animated.View>
  </Animated.View>;
}

const s = StyleSheet.create({
  wrap: {backgroundColor: '#0c0c0d', alignItems: 'center', justifyContent: 'center', zIndex: 1000, elevation: 1000},
  center: {width: 120, height: 120, alignItems: 'center', justifyContent: 'center'},
  ring: {position: 'absolute', width: 120, height: 120, borderRadius: 60, borderWidth: 3, borderColor: OR},
  wm: {fontFamily: F.xb, fontSize: 44, letterSpacing: -2, color: '#f2f2f0', textAlign: 'center'},
  tag: {fontFamily: F.m, fontSize: 15, color: '#9a9a98', textAlign: 'center', marginTop: 4},
});
