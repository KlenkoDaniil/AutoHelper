import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import COLORS from '../constants/colors';

const tabs = ['Главная', 'Диагностика', 'История', 'Профиль'];

function TabIcon({ name, active }) {
  const color = active ? COLORS.blue : COLORS.inactive;

  return (
    <Svg width="23" height="23" viewBox="0 0 24 24" fill="none">
      {name === 'Главная' && (
        <Path
          d="M3 10.5 L12 3 L21 10.5 M5.5 9.5 V20 H18.5 V9.5 M9 20 V13 H15 V20"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {name === 'Диагностика' && (
        <>
          <Path
            d="M4 7 H20 V20 H4 Z"
            stroke={color}
            strokeWidth="1.8"
          />
          <Path
            d="M8 7 V4 H16 V7 M8 13 H16 M12 10 V16"
            stroke={color}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}

      {name === 'История' && (
        <>
          <Circle cx="12" cy="12" r="9" stroke={color} strokeWidth="1.8" />
          <Path
            d="M12 7 V12 L16 14"
            stroke={color}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}

      {name === 'Профиль' && (
        <>
          <Circle cx="12" cy="8" r="4" stroke={color} strokeWidth="1.8" />
          <Path
            d="M4 21 C4 16 7 14 12 14 C17 14 20 16 20 21"
            stroke={color}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}
    </Svg>
  );
}

export default function BottomTabBar({ activeTab, onTabPress }) {
  return (
    <View style={styles.bottomBar}>
      {tabs.map((name) => {
        const active = activeTab === name;

        return (
          <TouchableOpacity
            key={name}
            style={styles.tab}
            activeOpacity={0.7}
            onPress={() => onTabPress(name)}
          >
            <View style={[styles.iconContainer, active && styles.activeContainer]}>
              <TabIcon name={name} active={active} />
            </View>

            <Text style={[styles.label, active && styles.activeLabel]}>
              {name}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bottomBar: {
    height: 68,
    backgroundColor: COLORS.white,
    borderTopWidth: 2,
    borderTopColor: COLORS.blue,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    minWidth: 42,
    height: 29,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  activeContainer: {
    backgroundColor: '#EAF2FF',
  },
  label: {
    fontSize: 10,
    color: COLORS.inactive,
    marginTop: 3,
  },
  activeLabel: {
    color: COLORS.blue,
    fontWeight: '700',
  },
});
