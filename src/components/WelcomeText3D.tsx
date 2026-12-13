import React, { useEffect, useRef } from "react";
import { Animated, Easing, View, Text, StyleSheet } from "react-native";

const LAYERS = 10; // more layers = thicker letters

export default function WelcomeText3D() {
  const spin = useRef(new Animated.Value(0)).current;
  const float = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // swing left and right
    const spinLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(spin, {
          toValue: 1,
          duration: 3500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(spin, {
          toValue: 0,
          duration: 3500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    // bob up and down
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(float, {
          toValue: 0,
          duration: 2000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    spinLoop.start();
    floatLoop.start();
    return () => {
      spinLoop.stop();
      floatLoop.stop();
    };
  }, []);

  const rotateY = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ["-35deg", "35deg"],
  });
  const translateY = float.interpolate({
    inputRange: [0, 1],
    outputRange: [-12, 12],
  });

  const label = "Welcome\nHome";

  // dark copies stacked behind the front text give it thickness
  const depth = [];
  for (let i = LAYERS; i >= 1; i--) {
    depth.push(
      <Text
        key={i}
        style={[styles.text, styles.layer, { top: i, left: i, color: i % 2 ? "#7a4a12" : "#5c3608" }]}
      >
        {label}
      </Text>
    );
  }

  return (
    <View style={styles.fill} pointerEvents="none">
      <Animated.View style={{ transform: [{ perspective: 800 }, { translateY }, { rotateY }] }}>
        {depth}
        <Text style={[styles.text, { color: "#ffd166" }]}>{label}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    fontSize: 52,
    fontWeight: "900",
    textAlign: "center",
  },
  layer: {
    position: "absolute",
  },
});
