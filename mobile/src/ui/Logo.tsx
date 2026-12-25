import React from 'react';
import { Image } from 'react-native';

// The Tappio mark: two fanned cards on orange, the front one with a friendly blob.
export function Logo({ size = 40 }: { size?: number }){
  return <Image source={require('../../assets/splash-icon.png')} style={{width: size, height: size}} />;
}
