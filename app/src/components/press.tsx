import { useState, type ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';

const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);

type Props = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  /** Layout of the touch target itself, e.g. flex: 1. */
  outerStyle?: StyleProp<ViewStyle>;
  children: ReactNode;
};

export function Press({ style, outerStyle, children, ...props }: Props) {
  const [pressed, setPressed] = useState(false);
  const reduced = useReducedMotion();
  return (
    <Pressable
      accessibilityRole="button"
      pressRetentionOffset={16}
      {...props}
      style={outerStyle}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
    >
      <Animated.View
        style={[
          style,
          {
            opacity: pressed && reduced ? 0.7 : 1,
            transform: [{ scale: pressed && !reduced ? 0.97 : 1 }],
            transitionProperty: ['transform', 'opacity'],
            transitionDuration: 120,
            transitionTimingFunction: EASE_OUT,
          },
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}
