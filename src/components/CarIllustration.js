import React from 'react';
import { Image } from 'react-native';

export default function CarIllustration() {
  return (
    <Image
      source={require('../../assets/car.png')}
      style={{
        width: '100%',
        height: 160,
        resizeMode: 'contain',
      }}
    />
  );
}