import React from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

export default function SelectedCircle({ x, y, width, height, color = 'green' }) {
  const diameter = 15;
  return (
    <View style={{ 
      position: 'absolute', 
      left: x + (width - diameter) / 2, 
      top: y + (height - diameter) / 2, 
      width: diameter, 
      height: diameter, 
      pointerEvents: 'none' 
    }}>
      <Svg width={diameter} height={diameter}>
        <Circle
          cx={diameter / 2}
          cy={diameter / 2}
          r={diameter / 2 - 2}
          stroke={color}
          strokeWidth={2}
          fill="none"
        />
      </Svg>
    </View>
  );
}