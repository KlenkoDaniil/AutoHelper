import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import COLORS from '../constants/colors';

export default function Header() {
  return (
    <View style={styles.header}>
      <View style={styles.logo}>
        <Svg width="25" height="25" viewBox="0 0 24 24">
          <Path
            d="M4 13 L6 8 H18 L20 13 V18 H4 Z"
            stroke="#FFFFFF"
            strokeWidth="1.4"
            fill="none"
          />
          <Path
            d="M7 8 L8.5 5 H15.5 L17 8 M4 13 H20 M7 18 V20 M17 18 V20"
            stroke="#FFFFFF"
            strokeWidth="1.4"
            fill="none"
          />
        </Svg>
      </View>

      <Text style={styles.title}>АвтоПомощник</Text>

      <View style={{ flex: 1 }} />

      <Svg width="20" height="22" viewBox="0 0 24 24">
        <Path
          d="M12 2 L20 5 V11 C20 16 16.5 20 12 22 C7.5 20 4 16 4 11 V5 Z"
          stroke={COLORS.blue}
          strokeWidth="1.3"
          fill="none"
        />
        <Path
          d="M9 12 L11 14 L15 9"
          stroke={COLORS.blue}
          strokeWidth="1.3"
          fill="none"
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 58,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.blue,
  },
  logo: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
    marginLeft: 11,
  },
});
