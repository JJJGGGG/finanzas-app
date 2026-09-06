import { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";

type InitialLoadingBarProps = {
  state: string;
  percentage: number;
};

export default function InitialLoadingBar({ state, percentage }: InitialLoadingBarProps) {
  const validPercentage = Math.min(Math.max(percentage, 0), 100);
  
  const animatedWidth = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animatedWidth, {
      toValue: validPercentage,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [validPercentage]);

  const widthInterpolate = animatedWidth.interpolate({
    inputRange: [0, 100],
    outputRange: ["0%", "100%"],
  });

  return (
    <View style={styles.container}>
      <View style={styles.progressBarBackground}>
        <Animated.View style={[styles.progressBarActive, { width: widthInterpolate }]} />
      </View>

      <Text style={styles.stateText}>
        {state} ({validPercentage}%)
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    backgroundColor: "#ffffff",
  },
  progressBarBackground: {
    width: "80%",
    height: 12,
    backgroundColor: "#e0e0e0",
    borderRadius: 6,
    overflow: "hidden",
    marginBottom: 12,
  },
  progressBarActive: {
    height: "100%",
    backgroundColor: "#007AFF",
    borderRadius: 6,
  },
  stateText: {
    fontSize: 14,
    color: "#555555",
    fontWeight: "500",
    textAlign: "center",
  },
});