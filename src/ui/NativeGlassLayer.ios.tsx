import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Host, RoundedRectangle } from '@expo/ui/swift-ui';
import { foregroundStyle, glassEffect, ignoreSafeArea, preferredColorScheme } from '@expo/ui/swift-ui/modifiers';

// iOS 26 liquid glass the way SwiftUI apps draw it: a shape with the system `glassEffect` on it, hosted behind the React Native content.
// The shape itself is clear: a SwiftUI shape is filled with the text colour unless told otherwise, and that fill showed under the glass as a second layer.
// It fills its parent, takes no touches and ignores the safe area so it is exactly the size of the box it sits in.
export function NativeGlassLayer({ radius, tint }: { radius: number; tint?: string }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Host style={{ flex: 1 }}>
        <RoundedRectangle
          cornerRadius={radius}
          modifiers={[
            foregroundStyle('#00000000'),
            ignoreSafeArea(),
            preferredColorScheme('dark'),
            glassEffect({ glass: { variant: 'regular', tint: tint as never }, shape: 'roundedRectangle', cornerRadius: radius }),
          ]}
        />
      </Host>
    </View>
  );
}
